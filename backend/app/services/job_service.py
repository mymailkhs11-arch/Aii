import uuid
from typing import Dict, Any, Optional, Callable
from datetime import datetime
from sqlalchemy.orm import Session
from app.models.database import Job, SessionLocal


class JobService:
    def __init__(self):
        self._active_jobs: Dict[str, Dict[str, Any]] = {}

    def create_job(self, db: Session, job_type: str, project_id: Optional[int] = None) -> Job:
        job_id = f"job_{uuid.uuid4().hex[:12]}"
        db_job = Job(
            id=job_id,
            project_id=project_id,
            job_type=job_type,
            status="queued",
            progress=0,
            message="Job queued for execution..."
        )
        db.add(db_job)
        db.commit()
        db.refresh(db_job)
        
        self._active_jobs[job_id] = {
            "id": job_id,
            "project_id": project_id,
            "job_type": job_type,
            "status": "queued",
            "progress": 0,
            "message": "Queued"
        }
        return db_job

    def update_job(
        self,
        job_id: str,
        progress: Optional[int] = None,
        status: Optional[str] = None,
        message: Optional[str] = None,
        result_data: Optional[str] = None
    ):
        # Update in-memory tracker
        if job_id in self._active_jobs:
            if progress is not None:
                self._active_jobs[job_id]["progress"] = progress
            if status is not None:
                self._active_jobs[job_id]["status"] = status
            if message is not None:
                self._active_jobs[job_id]["message"] = message
                
        # Persist to database
        db = SessionLocal()
        try:
            db_job = db.query(Job).filter(Job.id == job_id).first()
            if db_job:
                if progress is not None:
                    db_job.progress = progress
                if status is not None:
                    db_job.status = status
                if message is not None:
                    db_job.message = message
                if result_data is not None:
                    db_job.result_data = result_data
                db_job.updated_at = datetime.utcnow()
                db.commit()
        finally:
            db.close()

    def get_job(self, db: Session, job_id: str) -> Optional[Job]:
        return db.query(Job).filter(Job.id == job_id).first()


job_service = JobService()
