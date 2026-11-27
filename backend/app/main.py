import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

from app.models.database import init_db
from app.api.endpoints import router as api_router

# Initialize database schema
init_db()

app = FastAPI(
    title="PRO KHS - AI Video Translator & Movie Recap API",
    version="1.0.0",
    description="Backend API for AI-powered video subtitle translation, speech-to-text, movie story summarization, and TTS."
)

# Enable CORS for Vite frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Ensure upload and export directories exist
base_data_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "data"))
upload_dir = os.path.abspath(os.getenv("UPLOAD_DIR") or os.path.join(base_data_dir, "uploads"))
export_dir = os.path.abspath(os.getenv("EXPORT_DIR") or os.path.join(base_data_dir, "exports"))
os.makedirs(upload_dir, exist_ok=True)
os.makedirs(export_dir, exist_ok=True)

# Mount static directories for media streaming
app.mount("/uploads", StaticFiles(directory=upload_dir), name="uploads")
app.mount("/exports", StaticFiles(directory=export_dir), name="exports")

# Include API endpoints
app.include_router(api_router)

# Mount frontend production build if available
frontend_dist = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "frontend", "dist"))
if os.path.exists(frontend_dist):
    assets_dir = os.path.join(frontend_dist, "assets")
    if os.path.exists(assets_dir):
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

    from fastapi.responses import FileResponse

    @app.get("/{full_path:path}")
    def serve_spa(full_path: str):
        file_path = os.path.join(frontend_dist, full_path)
        if full_path and os.path.exists(file_path) and os.path.isfile(file_path):
            return FileResponse(file_path)
        return FileResponse(os.path.join(frontend_dist, "index.html"))
else:
    @app.get("/")
    def root():
        return {
            "app": "PRO KHS AI Video Translator & Movie Story Summarizer",
            "version": "1.0.0",
            "status": "online",
            "docs": "/docs"
        }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="127.0.0.1", port=8000, reload=True)
