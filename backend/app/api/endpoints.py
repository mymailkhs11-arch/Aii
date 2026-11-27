import os
import shutil
import uuid
import json
import asyncio
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, BackgroundTasks
from fastapi.responses import FileResponse, Response
from sqlalchemy.orm import Session
from dotenv import set_key, load_dotenv

from app.models.database import get_db, Project, SubtitleSegment, StorySummary, VoiceTrack, VoiceSeparation, Job
from app.schemas.schemas import (
    ProjectCreate, ProjectUpdate, ProjectResponse, ProjectDetailResponse,
    SubtitleSegmentCreate, SubtitleSegmentUpdate, SubtitleSegmentResponse,
    StorySummaryCreate, StorySummaryResponse,
    TTSGenerateRequest, VoiceTrackResponse,
    VoiceSeparationResponse,
    JobResponse,
    SubtitleTranslateRequest,
    VideoRenderRequest
)
from app.services.ffmpeg_service import ffmpeg_service
from app.services.stt_service import stt_service
from app.services.translation_service import translation_service, SUPPORTED_LANGUAGES
from app.services.summary_service import summary_service
from app.services.tts_service import tts_service, AVAILABLE_VOICES
from app.services.separation_service import voice_separation_service
from app.services.job_service import job_service
from app.utils.subtitle_utils import export_to_srt, export_to_vtt, export_to_ass, export_to_txt

router = APIRouter(prefix="/api")

BASE_DATA_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "data"))
UPLOAD_DIR = os.getenv("UPLOAD_DIR") or os.path.join(BASE_DATA_DIR, "uploads")
EXPORT_DIR = os.getenv("EXPORT_DIR") or os.path.join(BASE_DATA_DIR, "exports")
os.makedirs(UPLOAD_DIR, exist_ok=True)
os.makedirs(EXPORT_DIR, exist_ok=True)


# --- System & Settings ---
@router.get("/health")
def health_check():
    return {
        "status": "healthy",
        "ffmpeg": bool(ffmpeg_service.ffmpeg_path),
        "ai_status": translation_service.get_api_status()
    }


@router.get("/languages")
def get_languages():
    return SUPPORTED_LANGUAGES


@router.get("/settings")
def get_settings():
    load_dotenv(override=True)
    return {
        "gemini_api_key_configured": bool(os.getenv("GEMINI_API_KEY", "").strip()),
        "gemini_model": os.getenv("GEMINI_MODEL", "gemini-2.5-flash"),
        "openai_api_key_configured": bool(os.getenv("OPENAI_API_KEY", "").strip()),
        "openai_base_url": os.getenv("OPENAI_BASE_URL", "https://api.openai.com/v1"),
        "openai_model": os.getenv("OPENAI_MODEL", "gpt-4o-mini"),
        "local_whisper_engine": os.getenv("LOCAL_WHISPER_ENGINE", "none"),
        "ffmpeg_path": ffmpeg_service.ffmpeg_path
    }


@router.post("/settings")
def update_settings(payload: dict):
    env_file = ".env"
    if not os.path.exists(env_file):
        with open(env_file, "w") as f:
            f.write("# Environment Settings\n")

    if "gemini_api_key" in payload and payload["gemini_api_key"]:
        set_key(env_file, "GEMINI_API_KEY", payload["gemini_api_key"])
        os.environ["GEMINI_API_KEY"] = payload["gemini_api_key"]
        translation_service.gemini_api_key = payload["gemini_api_key"]
        summary_service.gemini_api_key = payload["gemini_api_key"]
        stt_service.gemini_api_key = payload["gemini_api_key"]

    if "gemini_model" in payload:
        set_key(env_file, "GEMINI_MODEL", payload["gemini_model"])
        os.environ["GEMINI_MODEL"] = payload["gemini_model"]
        translation_service.gemini_model = payload["gemini_model"]
        summary_service.gemini_model = payload["gemini_model"]
        stt_service.gemini_model = payload["gemini_model"]

    if "openai_api_key" in payload and payload["openai_api_key"]:
        set_key(env_file, "OPENAI_API_KEY", payload["openai_api_key"])
        os.environ["OPENAI_API_KEY"] = payload["openai_api_key"]
        translation_service.openai_api_key = payload["openai_api_key"]
        summary_service.openai_api_key = payload["openai_api_key"]
        stt_service.openai_api_key = payload["openai_api_key"]

    if "openai_base_url" in payload:
        set_key(env_file, "OPENAI_BASE_URL", payload["openai_base_url"])
        os.environ["OPENAI_BASE_URL"] = payload["openai_base_url"]
        translation_service.openai_base_url = payload["openai_base_url"]

    if "openai_model" in payload:
        set_key(env_file, "OPENAI_MODEL", payload["openai_model"])
        os.environ["OPENAI_MODEL"] = payload["openai_model"]
        translation_service.openai_model = payload["openai_model"]
        summary_service.openai_model = payload["openai_model"]

    if "local_whisper_engine" in payload:
        set_key(env_file, "LOCAL_WHISPER_ENGINE", payload["local_whisper_engine"])
        os.environ["LOCAL_WHISPER_ENGINE"] = payload["local_whisper_engine"]
        stt_service.local_whisper_engine = payload["local_whisper_engine"]

    return {"status": "success", "message": "Settings updated successfully"}


@router.post("/settings/test")
async def test_ai_connection(payload: dict):
    provider = payload.get("provider", "gemini")
    key = payload.get("key", "")
    
    if provider == "gemini":
        test_key = key or os.getenv("GEMINI_API_KEY", "")
        if not test_key:
            return {"success": False, "message": "Gemini API key is not configured."}
        try:
            import httpx
            url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key={test_key}"
            async with httpx.AsyncClient(timeout=10.0) as client:
                res = await client.post(url, json={"contents": [{"parts": [{"text": "Ping"}]}]})
                if res.status_code == 200:
                    return {"success": True, "message": "Gemini API connected successfully!"}
                else:
                    return {"success": False, "message": f"Gemini error: {res.text}"}
        except Exception as e:
            return {"success": False, "message": f"Connection failed: {str(e)}"}
            
    elif provider == "openai":
        test_key = key or os.getenv("OPENAI_API_KEY", "")
        base_url = payload.get("base_url") or os.getenv("OPENAI_BASE_URL", "https://api.openai.com/v1")
        if not test_key:
            return {"success": False, "message": "OpenAI API key is not configured."}
        try:
            import httpx
            async with httpx.AsyncClient(timeout=10.0) as client:
                res = await client.get(f"{base_url}/models", headers={"Authorization": f"Bearer {test_key}"})
                if res.status_code == 200:
                    return {"success": True, "message": "OpenAI API connected successfully!"}
                else:
                    return {"success": False, "message": f"OpenAI error: {res.text}"}
        except Exception as e:
            return {"success": False, "message": f"Connection failed: {str(e)}"}

    return {"success": False, "message": "Unknown provider"}


# --- Projects CRUD ---
@router.get("/projects", response_model=List[ProjectResponse])
def get_projects(db: Session = Depends(get_db)):
    projects = db.query(Project).order_by(Project.updated_at.desc()).all()
    # Enrich with subtitles count
    results = []
    for p in projects:
        p_dict = ProjectResponse.from_orm(p)
        p_dict.subtitles_count = len(p.subtitles)
        results.append(p_dict)
    return results


@router.post("/projects", response_model=ProjectResponse)
def create_project(payload: ProjectCreate, db: Session = Depends(get_db)):
    project = Project(
        name=payload.name,
        description=payload.description,
        source_language=payload.source_language,
        target_language=payload.target_language
    )
    db.add(project)
    db.commit()
    db.refresh(project)
    return project


@router.get("/projects/{project_id}", response_model=ProjectDetailResponse)
def get_project(project_id: int, db: Session = Depends(get_db)):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    res = ProjectDetailResponse.from_orm(project)
    res.subtitles_count = len(project.subtitles)
    return res


@router.put("/projects/{project_id}", response_model=ProjectResponse)
def update_project(project_id: int, payload: ProjectUpdate, db: Session = Depends(get_db)):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
        
    for k, v in payload.dict(exclude_unset=True).items():
        setattr(project, k, v)
        
    db.commit()
    db.refresh(project)
    return project


@router.delete("/projects/{project_id}")
def delete_project(project_id: int, db: Session = Depends(get_db)):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
        
    # Delete uploaded and exported files
    try:
        if project.video_path and os.path.exists(project.video_path):
            os.remove(project.video_path)
        if project.audio_path and os.path.exists(project.audio_path):
            os.remove(project.audio_path)
        if project.thumbnail_path and os.path.exists(project.thumbnail_path):
            os.remove(project.thumbnail_path)
    except Exception:
        pass
        
    db.delete(project)
    db.commit()
    return {"status": "success", "message": "Project deleted successfully"}


@router.post("/projects/{project_id}/duplicate", response_model=ProjectResponse)
def duplicate_project(project_id: int, db: Session = Depends(get_db)):
    orig = db.query(Project).filter(Project.id == project_id).first()
    if not orig:
        raise HTTPException(status_code=404, detail="Original project not found")
        
    new_proj = Project(
        name=f"{orig.name} (Copy)",
        description=orig.description,
        video_filename=orig.video_filename,
        video_path=orig.video_path,
        audio_path=orig.audio_path,
        thumbnail_path=orig.thumbnail_path,
        duration=orig.duration,
        width=orig.width,
        height=orig.height,
        resolution=orig.resolution,
        fps=orig.fps,
        file_size=orig.file_size,
        audio_codec=orig.audio_codec,
        video_codec=orig.video_codec,
        status=orig.status,
        source_language=orig.source_language,
        target_language=orig.target_language
    )
    db.add(new_proj)
    db.commit()
    db.refresh(new_proj)

    # Copy subtitles
    for sub in orig.subtitles:
        new_sub = SubtitleSegment(
            project_id=new_proj.id,
            index=sub.index,
            start_time=sub.start_time,
            end_time=sub.end_time,
            original_text=sub.original_text,
            translated_text=sub.translated_text,
            speaker=sub.speaker,
            is_edited=sub.is_edited
        )
        db.add(new_sub)

    # Copy summaries
    for sm in orig.summaries:
        new_sm = StorySummary(
            project_id=new_proj.id,
            summary_type=sm.summary_type,
            language=sm.language,
            tone=sm.tone,
            pacing=sm.pacing,
            title=sm.title,
            hook=sm.hook,
            content=sm.content,
            ending_explanation=sm.ending_explanation,
            scene_breakdown=sm.scene_breakdown
        )
        db.add(new_sm)

    db.commit()
    return new_proj


# --- Video Upload & Metadata Inspector ---
@router.post("/projects/{project_id}/upload-video")
async def upload_video(
    project_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    ext = os.path.splitext(file.filename)[1].lower()
    allowed = [".mp4", ".mov", ".mkv", ".avi", ".webm"]
    if ext not in allowed:
        raise HTTPException(status_code=400, detail=f"Unsupported video format: {ext}. Allowed: {', '.join(allowed)}")

    clean_id = f"p{project_id}_{uuid.uuid4().hex[:8]}"
    saved_filename = f"{clean_id}{ext}"
    video_path = os.path.join(UPLOAD_DIR, saved_filename)

    with open(video_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    # Probe metadata via ffprobe
    meta = ffmpeg_service.probe_video(video_path)

    # Extract audio track
    audio_filename = f"{clean_id}_audio.wav"
    audio_path = os.path.join(UPLOAD_DIR, audio_filename)
    has_audio = ffmpeg_service.extract_audio(video_path, audio_path)

    # Extract thumbnail
    thumb_filename = f"{clean_id}_thumb.jpg"
    thumb_path = os.path.join(UPLOAD_DIR, thumb_filename)
    ffmpeg_service.generate_thumbnail(video_path, thumb_path, time_offset=min(2.0, meta["duration"] / 2))

    # Update project
    project.video_filename = file.filename
    project.video_path = f"/uploads/{saved_filename}"
    project.audio_path = f"/uploads/{audio_filename}" if has_audio else None
    project.thumbnail_path = f"/uploads/{thumb_filename}"
    project.duration = meta["duration"]
    project.width = meta["width"]
    project.height = meta["height"]
    project.resolution = meta["resolution"]
    project.fps = meta["fps"]
    project.file_size = meta["file_size"]
    project.video_codec = meta["video_codec"]
    project.audio_codec = meta["audio_codec"]
    project.status = "imported"
    
    db.commit()
    db.refresh(project)

    return {
        "status": "success",
        "project": ProjectResponse.from_orm(project),
        "metadata": meta
    }


# --- Waveform Peaks ---
@router.get("/projects/{project_id}/waveform")
def get_waveform(project_id: int, db: Session = Depends(get_db)):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project or not project.audio_path:
        return {"peaks": [0.1] * 200}
        
    local_audio_path = os.path.join(UPLOAD_DIR, os.path.basename(project.audio_path))
    peaks = ffmpeg_service.generate_waveform_peaks(local_audio_path, num_peaks=250)
    return {"peaks": peaks}


# --- Speech-to-Text Transcription Job ---
@router.post("/projects/{project_id}/transcribe")
def start_transcription(
    project_id: int,
    background_tasks: BackgroundTasks,
    language: str = Form("auto"),
    mode: str = Form("balanced"),
    db: Session = Depends(get_db)
):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    if not project.audio_path:
        raise HTTPException(status_code=400, detail="Project does not have an audio track. Please import a video first.")

    job = job_service.create_job(db, job_type="transcribe", project_id=project_id)
    project.status = "transcribing"
    project.source_language = language
    db.commit()

    local_audio_path = os.path.join(UPLOAD_DIR, os.path.basename(project.audio_path))

    async def run_transcription():
        def progress(p, msg):
            job_service.update_job(job.id, progress=p, status="running", message=msg)

        try:
            progress(5, "Starting audio transcription...")
            segments = await stt_service.transcribe_audio(local_audio_path, language=language, mode=mode, progress_callback=progress)
            
            # Save segments to DB
            from app.models.database import SessionLocal
            inner_db = SessionLocal()
            try:
                # Remove prior segments
                inner_db.query(SubtitleSegment).filter(SubtitleSegment.project_id == project_id).delete()
                for s in segments:
                    seg_db = SubtitleSegment(
                        project_id=project_id,
                        index=s["index"],
                        start_time=s["start_time"],
                        end_time=s["end_time"],
                        original_text=s["original_text"],
                        translated_text="",
                        speaker=s.get("speaker", "Speaker 1")
                    )
                    inner_db.add(seg_db)
                    
                p_obj = inner_db.query(Project).filter(Project.id == project_id).first()
                if p_obj:
                    p_obj.status = "transcribed"
                inner_db.commit()
            finally:
                inner_db.close()

            job_service.update_job(
                job.id, progress=100, status="completed",
                message=f"Transcription complete! Generated {len(segments)} segments.",
                result_data=json.dumps({"segments_count": len(segments)})
            )
        except Exception as e:
            job_service.update_job(job.id, progress=100, status="failed", message=f"Transcription error: {str(e)}")

    background_tasks.add_task(run_transcription)
    return {"status": "started", "job_id": job.id}


# --- Subtitle Translation Job ---
@router.post("/projects/{project_id}/translate")
def start_translation(
    project_id: int,
    payload: SubtitleTranslateRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db)
):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    subtitles = db.query(SubtitleSegment).filter(SubtitleSegment.project_id == project_id).order_by(SubtitleSegment.start_time).all()
    if not subtitles:
        raise HTTPException(status_code=400, detail="No subtitles to translate. Please transcribe or add subtitles first.")

    job = job_service.create_job(db, job_type="translate", project_id=project_id)
    project.target_language = payload.target_language
    project.status = "translating"
    db.commit()

    sub_dicts = [
        {"id": s.id, "original_text": s.original_text, "start_time": s.start_time, "end_time": s.end_time}
        for s in subtitles
    ]

    async def run_translation():
        def progress(p, msg):
            job_service.update_job(job.id, progress=p, status="running", message=msg)

        try:
            progress(15, f"Translating subtitles to {payload.target_language} with {payload.style} style...")
            translated = await translation_service.translate_segments(
                sub_dicts,
                target_language=payload.target_language,
                style=payload.style,
                preserve_names=payload.preserve_names
            )

            # Update DB
            from app.models.database import SessionLocal
            inner_db = SessionLocal()
            try:
                for t in translated:
                    sub_record = inner_db.query(SubtitleSegment).filter(SubtitleSegment.id == t["id"]).first()
                    if sub_record:
                        sub_record.translated_text = t.get("translated_text", "")
                        
                p_obj = inner_db.query(Project).filter(Project.id == project_id).first()
                if p_obj:
                    p_obj.status = "translated"
                inner_db.commit()
            finally:
                inner_db.close()

            job_service.update_job(
                job.id, progress=100, status="completed",
                message="Translation complete!",
                result_data=json.dumps({"translated_count": len(translated)})
            )
        except Exception as e:
            job_service.update_job(job.id, progress=100, status="failed", message=f"Translation error: {str(e)}")

    background_tasks.add_task(run_translation)
    return {"status": "started", "job_id": job.id}


# --- Story Summarizer & Movie Recap ---
@router.post("/projects/{project_id}/summarize")
async def generate_movie_summary(
    project_id: int,
    payload: StorySummaryCreate,
    db: Session = Depends(get_db)
):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    # Aggregate text from subtitles
    subtitles = db.query(SubtitleSegment).filter(SubtitleSegment.project_id == project_id).order_by(SubtitleSegment.start_time).all()
    if subtitles:
        transcript_text = "\n".join([f"[{s.start_time:.1f}s - {s.speaker}]: {s.original_text}" for s in subtitles])
    else:
        transcript_text = project.description or project.name

    result = await summary_service.generate_summary(
        transcript_text=transcript_text,
        summary_type=payload.summary_type,
        language=payload.language,
        tone=payload.tone,
        pacing=payload.pacing,
        title=payload.title or f"{project.name} Recap",
        opening_hook=payload.opening_hook,
        ending_explanation=payload.ending_explanation,
        character_preservation=payload.character_preservation
    )

    # Save summary record
    summary = StorySummary(
        project_id=project_id,
        summary_type=payload.summary_type,
        language=payload.language,
        tone=payload.tone,
        pacing=payload.pacing,
        title=result.get("title", "Movie Recap"),
        hook=result.get("hook", ""),
        content=result.get("content", ""),
        ending_explanation=result.get("ending_explanation", ""),
        scene_breakdown=json.dumps(result.get("scene_breakdown", [])) if isinstance(result.get("scene_breakdown"), list) else str(result.get("scene_breakdown", ""))
    )
    db.add(summary)
    db.commit()
    db.refresh(summary)

    return summary


@router.get("/projects/{project_id}/summaries", response_model=List[StorySummaryResponse])
def get_summaries(project_id: int, db: Session = Depends(get_db)):
    return db.query(StorySummary).filter(StorySummary.project_id == project_id).order_by(StorySummary.created_at.desc()).all()


@router.get("/projects/{project_id}/summaries/{summary_id}/export")
def export_summary_file(project_id: int, summary_id: int, format: str = "txt", db: Session = Depends(get_db)):
    summary = db.query(StorySummary).filter(StorySummary.id == summary_id, StorySummary.project_id == project_id).first()
    if not summary:
        raise HTTPException(status_code=404, detail="Summary not found")

    clean_title = "".join(c for c in summary.title if c.isalnum() or c in (' ', '_', '-')).strip() or "recap"

    if format.lower() == "docx":
        docx_path = os.path.join(EXPORT_DIR, f"{clean_title}.docx")
        summary_service.export_to_docx({
            "title": summary.title,
            "hook": summary.hook,
            "content": summary.content,
            "ending_explanation": summary.ending_explanation
        }, docx_path)
        return FileResponse(docx_path, filename=f"{clean_title}.docx")
    else:
        txt_content = f"{summary.title}\n\n"
        if summary.hook:
            txt_content += f"[OPENING HOOK]\n{summary.hook}\n\n"
        txt_content += f"[STORY RECAP / NARRATION SCRIPT]\n{summary.content}\n\n"
        if summary.ending_explanation:
            txt_content += f"[ENDING EXPLANATION & ANALYSIS]\n{summary.ending_explanation}\n"
            
        return Response(
            content=txt_content,
            media_type="text/plain; charset=utf-8",
            headers={"Content-Disposition": f'attachment; filename="{clean_title}.txt"'}
        )


# --- Subtitle Editor Endpoints ---
@router.get("/projects/{project_id}/subtitles", response_model=List[SubtitleSegmentResponse])
def get_subtitles(project_id: int, db: Session = Depends(get_db)):
    return db.query(SubtitleSegment).filter(SubtitleSegment.project_id == project_id).order_by(SubtitleSegment.start_time).all()


@router.post("/projects/{project_id}/subtitles", response_model=SubtitleSegmentResponse)
def add_subtitle(project_id: int, payload: SubtitleSegmentCreate, db: Session = Depends(get_db)):
    sub = SubtitleSegment(
        project_id=project_id,
        index=payload.index,
        start_time=payload.start_time,
        end_time=payload.end_time,
        original_text=payload.original_text,
        translated_text=payload.translated_text or "",
        speaker=payload.speaker or "Speaker 1",
        is_edited=True
    )
    db.add(sub)
    db.commit()
    db.refresh(sub)
    return sub


@router.put("/projects/{project_id}/subtitles/{sub_id}", response_model=SubtitleSegmentResponse)
def update_subtitle(project_id: int, sub_id: int, payload: SubtitleSegmentUpdate, db: Session = Depends(get_db)):
    sub = db.query(SubtitleSegment).filter(SubtitleSegment.id == sub_id, SubtitleSegment.project_id == project_id).first()
    if not sub:
        raise HTTPException(status_code=404, detail="Subtitle not found")
        
    for k, v in payload.dict(exclude_unset=True).items():
        setattr(sub, k, v)
    sub.is_edited = True
    
    db.commit()
    db.refresh(sub)
    return sub


@router.delete("/projects/{project_id}/subtitles/{sub_id}")
def delete_subtitle(project_id: int, sub_id: int, db: Session = Depends(get_db)):
    sub = db.query(SubtitleSegment).filter(SubtitleSegment.id == sub_id, SubtitleSegment.project_id == project_id).first()
    if not sub:
        raise HTTPException(status_code=404, detail="Subtitle not found")
    db.delete(sub)
    db.commit()
    return {"status": "success", "message": "Subtitle deleted"}


@router.post("/projects/{project_id}/subtitles/split")
def split_subtitle(project_id: int, payload: dict, db: Session = Depends(get_db)):
    sub_id = payload.get("sub_id")
    split_time = payload.get("split_time")
    sub = db.query(SubtitleSegment).filter(SubtitleSegment.id == sub_id, SubtitleSegment.project_id == project_id).first()
    if not sub or split_time <= sub.start_time or split_time >= sub.end_time:
        raise HTTPException(status_code=400, detail="Invalid split time or subtitle")

    orig_end = sub.end_time
    sub.end_time = round(split_time, 2)
    sub.is_edited = True

    # Split text roughly
    orig_words = sub.original_text.split()
    half = len(orig_words) // 2
    part1 = " ".join(orig_words[:half]) if orig_words else sub.original_text
    part2 = " ".join(orig_words[half:]) if orig_words else ""
    sub.original_text = part1

    new_sub = SubtitleSegment(
        project_id=project_id,
        index=sub.index + 1,
        start_time=round(split_time, 2),
        end_time=orig_end,
        original_text=part2,
        translated_text="",
        speaker=sub.speaker,
        is_edited=True
    )
    db.add(new_sub)
    db.commit()
    return {"status": "success", "message": "Subtitle split successfully"}


@router.post("/projects/{project_id}/subtitles/merge")
def merge_subtitles(project_id: int, payload: dict, db: Session = Depends(get_db)):
    sub_id_1 = payload.get("sub_id_1")
    sub_id_2 = payload.get("sub_id_2")

    sub1 = db.query(SubtitleSegment).filter(SubtitleSegment.id == sub_id_1, SubtitleSegment.project_id == project_id).first()
    sub2 = db.query(SubtitleSegment).filter(SubtitleSegment.id == sub_id_2, SubtitleSegment.project_id == project_id).first()

    if not sub1 or not sub2:
        raise HTTPException(status_code=404, detail="Subtitles not found")

    sub1.end_time = max(sub1.end_time, sub2.end_time)
    sub1.original_text = f"{sub1.original_text} {sub2.original_text}".strip()
    if sub1.translated_text or sub2.translated_text:
        sub1.translated_text = f"{sub1.translated_text or ''} {sub2.translated_text or ''}".strip()
    sub1.is_edited = True

    db.delete(sub2)
    db.commit()
    return {"status": "success", "message": "Subtitles merged successfully"}


@router.post("/projects/{project_id}/subtitles/offset")
def offset_subtitles(project_id: int, payload: dict, db: Session = Depends(get_db)):
    offset_ms = payload.get("offset_ms", 0)
    offset_sec = offset_ms / 1000.0

    subtitles = db.query(SubtitleSegment).filter(SubtitleSegment.project_id == project_id).all()
    for s in subtitles:
        s.start_time = max(0.0, round(s.start_time + offset_sec, 3))
        s.end_time = max(0.1, round(s.end_time + offset_sec, 3))
        s.is_edited = True

    db.commit()
    return {"status": "success", "message": f"Shifted all subtitles by {offset_ms}ms"}


# --- Subtitle Export (SRT / VTT / ASS / TXT) ---
@router.get("/projects/{project_id}/export-subtitles")
def export_subtitles(
    project_id: int,
    format: str = "srt",
    language_field: str = "translated",  # original or translated
    db: Session = Depends(get_db)
):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    subtitles = db.query(SubtitleSegment).filter(SubtitleSegment.project_id == project_id).order_by(SubtitleSegment.start_time).all()
    sub_dicts = [
        {"start_time": s.start_time, "end_time": s.end_time, "original_text": s.original_text, "translated_text": s.translated_text}
        for s in subtitles
    ]
    field = "translated_text" if language_field == "translated" else "original_text"

    fmt = format.lower()
    clean_name = "".join(c for c in project.name if c.isalnum() or c in (' ', '_', '-')).strip() or "subtitles"

    if fmt == "srt":
        content = export_to_srt(sub_dicts, field)
        media_type = "application/x-subrip"
        ext = "srt"
    elif fmt == "vtt":
        content = export_to_vtt(sub_dicts, field)
        media_type = "text/vtt"
        ext = "vtt"
    elif fmt == "ass":
        content = export_to_ass(sub_dicts, field, title=project.name)
        media_type = "text/plain"
        ext = "ass"
    else:
        content = export_to_txt(sub_dicts, field)
        media_type = "text/plain"
        ext = "txt"

    return Response(
        content=content,
        media_type=f"{media_type}; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="{clean_name}_{language_field}.{ext}"'}
    )


# --- AI Voice Studio (TTS) ---
@router.get("/voices")
def get_voices(language: Optional[str] = None):
    return tts_service.get_available_voices(language=language)


@router.post("/projects/{project_id}/tts", response_model=VoiceTrackResponse)
async def generate_tts(
    project_id: int,
    payload: TTSGenerateRequest,
    db: Session = Depends(get_db)
):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    text_to_speak = ""
    title = "Generated Voiceover"

    if payload.source_type == "summary":
        if payload.summary_id:
            summary = db.query(StorySummary).filter(StorySummary.id == payload.summary_id).first()
            if summary:
                text_to_speak = f"{summary.hook or ''}\n\n{summary.content}\n\n{summary.ending_explanation or ''}".strip()
                title = f"Voice: {summary.title}"
        if not text_to_speak:
            latest_summary = db.query(StorySummary).filter(StorySummary.project_id == project_id).order_by(StorySummary.created_at.desc()).first()
            if latest_summary:
                text_to_speak = latest_summary.content
                title = f"Voice: {latest_summary.title}"
    elif payload.source_type == "subtitles":
        subtitles = db.query(SubtitleSegment).filter(SubtitleSegment.project_id == project_id).order_by(SubtitleSegment.start_time).all()
        texts = [s.translated_text or s.original_text for s in subtitles if s.translated_text or s.original_text]
        text_to_speak = " ".join(texts)
        title = "Voice: Subtitles Narration"
    else:
        text_to_speak = payload.text or ""
        title = "Voice: Custom Script"

    if not text_to_speak.strip():
        raise HTTPException(status_code=400, detail="No text available to synthesize.")

    voice_id = f"voice_{uuid.uuid4().hex[:8]}.mp3"
    voice_path = os.path.join(EXPORT_DIR, voice_id)

    try:
        success = await tts_service.generate_speech(
            text=text_to_speak,
            output_path=voice_path,
            voice=payload.voice_name,
            rate=payload.speed,
            pitch=payload.pitch,
            volume=payload.volume
        )
    except Exception as e:
        print(f"[TTS Endpoint Exception]: {e}", flush=True)
        raise HTTPException(status_code=500, detail=f"TTS synthesis error: {str(e)}")

    if not success:
        raise HTTPException(status_code=500, detail="Text-to-Speech synthesis failed to produce audio file.")

    probe = ffmpeg_service.probe_video(voice_path)

    track = VoiceTrack(
        project_id=project_id,
        title=title,
        audio_path=f"/exports/{voice_id}",
        voice_name=payload.voice_name,
        language=payload.language,
        speed=payload.speed,
        pitch=payload.pitch,
        source_type=payload.source_type,
        duration=probe.get("duration", 0.0)
    )
    db.add(track)
    db.commit()
    db.refresh(track)
    return track


# --- Voice Separation (Vocals / Instrumental) ---
@router.post("/projects/{project_id}/separate-voice")
def separate_audio(
    project_id: int,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db)
):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project or not project.audio_path:
        raise HTTPException(status_code=400, detail="No audio track found for separation.")

    job = job_service.create_job(db, job_type="separate", project_id=project_id)
    
    # Create or retrieve separation record
    sep = db.query(VoiceSeparation).filter(VoiceSeparation.project_id == project_id).first()
    if not sep:
        sep = VoiceSeparation(project_id=project_id, status="processing")
        db.add(sep)
    else:
        sep.status = "processing"
    db.commit()

    local_audio = os.path.join(UPLOAD_DIR, os.path.basename(project.audio_path))
    sep_dir = os.path.join(EXPORT_DIR, f"sep_p{project_id}")

    def run_separation():
        def progress(p, msg):
            job_service.update_job(job.id, progress=p, status="running", message=msg)

        try:
            res = voice_separation_service.separate_audio(local_audio, sep_dir, progress_callback=progress)
            
            from app.models.database import SessionLocal
            inner_db = SessionLocal()
            try:
                sep_record = inner_db.query(VoiceSeparation).filter(VoiceSeparation.project_id == project_id).first()
                if sep_record:
                    vocal_file = os.path.basename(res["vocal_path"])
                    inst_file = os.path.basename(res["instrumental_path"])
                    sep_record.vocal_path = f"/exports/sep_p{project_id}/{vocal_file}"
                    sep_record.instrumental_path = f"/exports/sep_p{project_id}/{inst_file}"
                    sep_record.status = "completed"
                    sep_record.model_used = res.get("model", "FFmpeg DSP")
                    inner_db.commit()
            finally:
                inner_db.close()

            job_service.update_job(job.id, progress=100, status="completed", message="Voice separation complete!")
        except Exception as e:
            job_service.update_job(job.id, progress=100, status="failed", message=f"Separation failed: {str(e)}")

    background_tasks.add_task(run_separation)
    return {"status": "started", "job_id": job.id}


# --- Video Render with Burn-in Subtitles ---
@router.post("/projects/{project_id}/render")
def render_video_with_subtitles(
    project_id: int,
    payload: VideoRenderRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db)
):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project or not project.video_path:
        raise HTTPException(status_code=400, detail="Project does not have a video file to render.")

    subtitles = db.query(SubtitleSegment).filter(SubtitleSegment.project_id == project_id).order_by(SubtitleSegment.start_time).all()
    if not subtitles:
        raise HTTPException(status_code=400, detail="No subtitles to burn in.")

    job = job_service.create_job(db, job_type="render", project_id=project_id)

    local_video_path = os.path.join(UPLOAD_DIR, os.path.basename(project.video_path))
    
    # Generate temporary SRT file for burn-in
    field = "translated_text" if payload.subtitle_language == "translated" else "original_text"
    sub_dicts = [
        {"start_time": s.start_time, "end_time": s.end_time, "original_text": s.original_text, "translated_text": s.translated_text}
        for s in subtitles
    ]
    srt_content = export_to_srt(sub_dicts, field)
    temp_srt_path = os.path.join(EXPORT_DIR, f"temp_render_{job.id}.srt")
    with open(temp_srt_path, "w", encoding="utf-8") as f:
        f.write(srt_content)

    output_video_name = f"rendered_{uuid.uuid4().hex[:8]}.mp4"
    output_video_path = os.path.join(EXPORT_DIR, output_video_name)

    def run_render():
        job_service.update_job(job.id, progress=15, status="running", message="Encoding video with hardcoded subtitles...")
        success = ffmpeg_service.burn_subtitles_to_video(
            video_path=local_video_path,
            srt_path=temp_srt_path,
            output_video_path=output_video_path,
            style=payload.dict()
        )
        if os.path.exists(temp_srt_path):
            try:
                os.remove(temp_srt_path)
            except Exception:
                pass

        if success and os.path.exists(output_video_path):
            job_service.update_job(
                job.id, progress=100, status="completed",
                message="Video rendered successfully!",
                result_data=json.dumps({"download_url": f"/exports/{output_video_name}", "filename": output_video_name})
            )
        else:
            job_service.update_job(job.id, progress=100, status="failed", message="FFmpeg video encoding failed.")

    background_tasks.add_task(run_render)
    return {"status": "started", "job_id": job.id}


# --- Job Tracking ---
@router.get("/jobs/{job_id}", response_model=JobResponse)
def get_job_status(job_id: str, db: Session = Depends(get_db)):
    job = job_service.get_job(db, job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return job
