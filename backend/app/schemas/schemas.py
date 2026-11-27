from datetime import datetime
from typing import List, Optional, Any, Dict
from pydantic import BaseModel, Field


# --- Subtitle Segment Schemas ---
class SubtitleSegmentBase(BaseModel):
    index: int = 1
    start_time: float
    end_time: float
    original_text: str = ""
    translated_text: Optional[str] = ""
    speaker: Optional[str] = "Speaker 1"
    is_edited: Optional[bool] = False


class SubtitleSegmentCreate(SubtitleSegmentBase):
    pass


class SubtitleSegmentUpdate(BaseModel):
    start_time: Optional[float] = None
    end_time: Optional[float] = None
    original_text: Optional[str] = None
    translated_text: Optional[str] = None
    speaker: Optional[str] = None
    is_edited: Optional[bool] = True


class SubtitleSegmentResponse(SubtitleSegmentBase):
    id: int
    project_id: int

    class Config:
        orm_mode = True


# --- Story Summary Schemas ---
class StorySummaryCreate(BaseModel):
    summary_type: str = "youtube_recap"  # short, medium, full, scene_by_scene, youtube_recap, emotional, documentary
    language: str = "km"
    tone: str = "cinematic"
    pacing: str = "engaging"
    title: Optional[str] = "Movie Story Recap"
    opening_hook: Optional[bool] = True
    ending_explanation: Optional[bool] = True
    character_preservation: Optional[bool] = True


class StorySummaryResponse(BaseModel):
    id: int
    project_id: int
    summary_type: str
    language: str
    tone: str
    pacing: str
    title: str
    hook: Optional[str] = None
    content: str
    ending_explanation: Optional[str] = None
    scene_breakdown: Optional[str] = None
    created_at: datetime

    class Config:
        orm_mode = True


# --- Voice Studio Schemas ---
class TTSGenerateRequest(BaseModel):
    source_type: str = "summary"  # summary, subtitles, custom
    text: Optional[str] = None
    summary_id: Optional[int] = None
    voice_name: str = "km-KH-PisethNeural"
    language: str = "km"
    speed: float = 1.0
    pitch: float = 0.0
    volume: float = 1.0


class VoiceTrackResponse(BaseModel):
    id: int
    project_id: int
    title: str
    audio_path: str
    voice_name: str
    language: str
    speed: float
    pitch: float
    source_type: str
    duration: float
    created_at: datetime

    class Config:
        orm_mode = True


# --- Voice Separation Schemas ---
class VoiceSeparationResponse(BaseModel):
    id: int
    project_id: int
    vocal_path: Optional[str] = None
    instrumental_path: Optional[str] = None
    status: str
    model_used: str
    created_at: datetime

    class Config:
        orm_mode = True


# --- Job Schemas ---
class JobResponse(BaseModel):
    id: str
    project_id: Optional[int] = None
    job_type: str
    status: str
    progress: int
    message: str
    result_data: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        orm_mode = True


# --- Project Schemas ---
class ProjectBase(BaseModel):
    name: str = "Untitled Project"
    description: Optional[str] = ""
    source_language: Optional[str] = "auto"
    target_language: Optional[str] = "km"


class ProjectCreate(ProjectBase):
    pass


class ProjectUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    source_language: Optional[str] = None
    target_language: Optional[str] = None
    status: Optional[str] = None


class ProjectResponse(ProjectBase):
    id: int
    video_filename: Optional[str] = None
    video_path: Optional[str] = None
    audio_path: Optional[str] = None
    thumbnail_path: Optional[str] = None
    duration: float = 0.0
    width: int = 0
    height: int = 0
    resolution: str = "1080p"
    fps: float = 0.0
    file_size: int = 0
    audio_codec: str = ""
    video_codec: str = ""
    status: str = "draft"
    created_at: datetime
    updated_at: datetime
    subtitles_count: Optional[int] = 0

    class Config:
        orm_mode = True


class ProjectDetailResponse(ProjectResponse):
    subtitles: List[SubtitleSegmentResponse] = []
    summaries: List[StorySummaryResponse] = []
    voice_tracks: List[VoiceTrackResponse] = []
    separation: Optional[VoiceSeparationResponse] = None

    class Config:
        orm_mode = True


# --- AI Translation Request ---
class SubtitleTranslateRequest(BaseModel):
    target_language: str = "km"
    style: str = "movie_recap"  # literal, natural, conversational, movie_recap, dramatic
    preserve_names: bool = True
    context_aware: bool = True


# --- Video Render Request ---
class VideoRenderRequest(BaseModel):
    burn_subtitles: bool = True
    resolution: str = "original"  # original, 720p, 1080p, 4k
    subtitle_language: str = "translated"  # original, translated, dual
    font_family: str = "Kantumruy Pro"
    font_size: int = 24
    font_color: str = "&H00FFFFFF"
    outline_color: str = "&H00000000"
    outline_width: int = 2
    background_box: bool = False
    background_color: str = "&H80000000"
    vertical_position: str = "bottom"  # bottom, top, middle
