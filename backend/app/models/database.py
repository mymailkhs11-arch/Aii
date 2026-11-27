import os
from datetime import datetime
from sqlalchemy import create_engine, Column, Integer, String, Float, Boolean, Text, DateTime, ForeignKey
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, relationship

base_data_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "data"))
default_db_path = os.path.join(base_data_dir, "app.db").replace("\\", "/")
DATABASE_URL = os.getenv("DATABASE_URL") or f"sqlite:///{default_db_path}"

# Ensure data directory exists
os.makedirs(base_data_dir, exist_ok=True)

engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


class Project(Base):
    __tablename__ = "projects"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False, default="Untitled Project")
    description = Column(Text, nullable=True, default="")
    video_filename = Column(String(255), nullable=True)
    video_path = Column(String(500), nullable=True)
    audio_path = Column(String(500), nullable=True)
    thumbnail_path = Column(String(500), nullable=True)
    
    # Metadata
    duration = Column(Float, default=0.0)
    width = Column(Integer, default=0)
    height = Column(Integer, default=0)
    resolution = Column(String(50), default="1080p")
    fps = Column(Float, default=0.0)
    file_size = Column(Integer, default=0)
    audio_codec = Column(String(50), default="")
    video_codec = Column(String(50), default="")
    
    # Workflow Status
    status = Column(String(50), default="draft")  # draft, transcribing, transcribed, translating, translated, ready
    source_language = Column(String(20), default="auto")
    target_language = Column(String(20), default="km")  # Khmer default
    
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    subtitles = relationship("SubtitleSegment", back_populates="project", cascade="all, delete-orphan", order_by="SubtitleSegment.start_time")
    summaries = relationship("StorySummary", back_populates="project", cascade="all, delete-orphan")
    voice_tracks = relationship("VoiceTrack", back_populates="project", cascade="all, delete-orphan")
    separation = relationship("VoiceSeparation", back_populates="project", uselist=False, cascade="all, delete-orphan")
    jobs = relationship("Job", back_populates="project", cascade="all, delete-orphan")


class SubtitleSegment(Base):
    __tablename__ = "subtitle_segments"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False)
    index = Column(Integer, default=1)
    start_time = Column(Float, nullable=False, default=0.0)  # in seconds
    end_time = Column(Float, nullable=False, default=1.0)    # in seconds
    original_text = Column(Text, nullable=False, default="")
    translated_text = Column(Text, nullable=True, default="")
    speaker = Column(String(50), nullable=True, default="Speaker 1")
    is_edited = Column(Boolean, default=False)
    
    project = relationship("Project", back_populates="subtitles")


class StorySummary(Base):
    __tablename__ = "story_summaries"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False)
    summary_type = Column(String(50), default="youtube_recap")  # short, medium, full, scene_by_scene, youtube_recap, emotional, documentary
    language = Column(String(20), default="km")  # km, en, etc.
    tone = Column(String(50), default="cinematic")
    pacing = Column(String(50), default="engaging")
    title = Column(String(255), default="Movie Story Recap")
    hook = Column(Text, nullable=True)  # Opening hook for recap
    content = Column(Text, nullable=False)  # Full story recap / script
    ending_explanation = Column(Text, nullable=True)  # Ending analysis / message
    scene_breakdown = Column(Text, nullable=True)  # JSON formatted scene breakdown
    created_at = Column(DateTime, default=datetime.utcnow)
    
    project = relationship("Project", back_populates="summaries")


class VoiceTrack(Base):
    __tablename__ = "voice_tracks"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False)
    title = Column(String(255), default="Generated Voiceover")
    audio_path = Column(String(500), nullable=False)
    voice_name = Column(String(100), default="km-KH-PisethNeural")
    language = Column(String(20), default="km")
    speed = Column(Float, default=1.0)
    pitch = Column(Float, default=0.0)
    source_type = Column(String(50), default="summary")  # summary, subtitles, custom
    duration = Column(Float, default=0.0)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    project = relationship("Project", back_populates="voice_tracks")


class VoiceSeparation(Base):
    __tablename__ = "voice_separations"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False, unique=True)
    vocal_path = Column(String(500), nullable=True)
    instrumental_path = Column(String(500), nullable=True)
    status = Column(String(50), default="pending")  # pending, processing, completed, failed
    model_used = Column(String(50), default="demucs-hybrid")
    created_at = Column(DateTime, default=datetime.utcnow)
    
    project = relationship("Project", back_populates="separation")


class Job(Base):
    __tablename__ = "jobs"

    id = Column(String(50), primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id", ondelete="CASCADE"), nullable=True)
    job_type = Column(String(50), nullable=False)  # transcribe, translate, summarize, tts, separate, render
    status = Column(String(50), default="queued")  # queued, running, completed, failed
    progress = Column(Integer, default=0)          # 0 to 100
    message = Column(String(500), default="Queued")
    result_data = Column(Text, nullable=True)       # JSON string with output references
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    project = relationship("Project", back_populates="jobs")


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db():
    Base.metadata.create_all(bind=engine)
