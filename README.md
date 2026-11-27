# PRO KHS - AI Video Translator & Movie Story Summarizer

A modern, professional dark-themed AI video editing workspace built with **React JS**, **FastAPI**, **FFmpeg**, and **Multimodal AI** (Gemini & OpenAI API), specially engineered for film translation, subtitle editing, and generating viral **Khmer and multilingual Movie Recap scripts & voiceovers**.

---

## 🌟 Key Features

1. **AI Video Translator**:
   - 10-step guided video translation pipeline.
   - Dual-view side-by-side subtitle editor (Original Dialogue & Translated Subtitles).
   - Specialized translation styles: *Khmer Movie Recap YouTuber style*, *Natural Film Dialogue*, *Literal*, *Conversational*, and *Dramatic Cinema*.
   - Character name preservation & context-aware continuity.

2. **AI Movie Story Summarizer & Recap Generator**:
   - Analyzes film dialogue transcripts to produce complete storytelling scripts.
   - Generates suspenseful Opening Hooks (10-second retention grabber).
   - Generates in-depth Ending Explanations and thematic plot breakdown.
   - Authentic Khmer phrasing (`ជំរាបសួរប្រិយមិត្តទាំងអស់គ្នា`, `សាច់រឿងចាប់ផ្តើមពី...`, `ស្រាប់តែកើតរឿងមិននឹកស្មានដល់`, `ទីបំផុតទៅ...`).
   - One-click export to **Microsoft Word DOCX** and **TXT**.

3. **Speech-to-Text Transcription**:
   - Multimodal Gemini audio AI and OpenAI Whisper API integration.
   - Supports Khmer, English, Thai, Vietnamese, Chinese, Japanese, Korean, French, Spanish, and German.
   - Processing modes: *Fast*, *Balanced*, *High Accuracy*, and *Low-Memory*.
   - Generates exact millisecond start and end timestamps.

4. **Interactive Subtitle Editor**:
   - Full interactive subtitle table with timecode scrubbing.
   - Split segment at playhead timecode, merge selected segments, and shift timing synchronization (+/- ms).
   - Integrated Find & Replace dialog.
   - Export to **SRT**, **WebVTT**, **ASS (Advanced SubStation Alpha)**, and **TXT**.

5. **AI Voice Studio (Text-to-Speech)**:
   - High-quality neural voices including **Khmer Piseth (Male)**, **Khmer Sreymom (Female)**, and **English Christopher (Storyteller)**.
   - Real-time adjustment for voice speed, pitch, and volume.
   - Instant audio preview player and MP3 export.

6. **Voice & Music Separation**:
   - Splits audio tracks into isolated **Vocals (Dialogue)** and **Instrumental (Background score & sound effects)**.
   - Powered by Demucs AI with an intelligent FFmpeg DSP center-channel cancellation fallback for low-spec PCs.

7. **Video Preview & WaveSurfer Audio Waveform Timeline**:
   - Synchronized HTML5 video editor player with WaveSurfer.js audio waveform visualization.
   - Interactive timeline zoom controls (10x to 100x).
   - Real-time burned-in subtitle overlay preview with custom font sizes, text stroke outlines, positioning (top/middle/bottom), and dark text boxes.

8. **Export Center**:
   - Burn hardcoded subtitles into video using FFmpeg with customized styling and fonts (*Kantumruy Pro*, *Battambang*, *Arial*, *Inter*).
   - Export video in Original, 720p, 1080p, or 4K.
   - Download standalone SRT, VTT, ASS, TXT subtitles, audio WAV/MP3, and DOCX scripts.

---

## 🛠️ Technology Stack

- **Frontend**: React 18, Vite, Tailwind CSS, Lucide React, Zustand, React Router 6, Axios, WaveSurfer.js.
- **Backend**: Python 3.14 / 3.12, FastAPI, Uvicorn, SQLAlchemy, SQLite, Pydantic, python-docx, edge-tts, aiofiles, requests, httpx.
- **Media Engine**: FFmpeg (ffprobe, audio extraction, DSP filtering, subtitle burning).

---

## 🚀 Quick Start Guide

### 1. Prerequisites
- **Node.js** (v18+)
- **Python** (v3.10+)
- **FFmpeg** installed and accessible in system PATH.

### 2. Backend Setup
```bash
# Navigate to backend directory
cd backend

# Create virtual environment
python -m venv venv

# Activate virtual environment
# On Windows PowerShell:
.\venv\Scripts\Activate.ps1
# On Linux / macOS:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Start backend server (runs on http://127.0.0.1:8000)
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

### 3. Frontend Setup
```bash
# In another terminal, navigate to frontend directory
cd frontend

# Install packages
npm install

# Start Vite dev server (runs on http://localhost:3000)
npm run dev
```

Open your browser at **http://localhost:3000**.

### 4. One-Click Startup (Windows)
Double-click `start.bat` in the root workspace to launch both the backend and frontend simultaneously.

---

## 🔑 AI Configuration & Settings

Configure your API keys in the **Settings** page within the app or in the `.env` file:

```env
# Gemini API (Recommended for Khmer Movie Recaps & Subtitles)
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-2.5-flash

# OpenAI-Compatible API (Optional)
OPENAI_API_KEY=your_openai_key_here
OPENAI_BASE_URL=https://api.openai.com/v1
OPENAI_MODEL=gpt-4o-mini
```

*Note: The application includes intelligent local fallbacks, meaning you can test video probing, waveform scrubbing, subtitle table editing, stem separation, and video rendering even without an active API key!*

---

## 📂 Project Structure

```
PRO_KHS_AI_VIDEO_TRANSLATOR/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   └── endpoints.py      # REST API route handlers
│   │   ├── models/
│   │   │   └── database.py       # SQLAlchemy database models & SQLite setup
│   │   ├── schemas/
│   │   │   └── schemas.py        # Pydantic validation schemas
│   │   ├── services/
│   │   │   ├── ffmpeg_service.py # Video probing, waveform, subtitle burn-in
│   │   │   ├── stt_service.py    # Speech-to-text (Gemini/Whisper/Audio DSP)
│   │   │   ├── translation_service.py # Subtitle translation
│   │   │   ├── summary_service.py     # Movie recap script generator & DOCX
│   │   │   ├── tts_service.py         # Edge-TTS Khmer/English voiceover
│   │   │   ├── separation_service.py  # Vocal & music stem separation
│   │   │   └── job_service.py         # Async background job tracker
│   │   ├── utils/
│   │   │   └── subtitle_utils.py # SRT, VTT, ASS, and TXT exporters
│   │   └── main.py               # FastAPI application & static mounts
│   ├── data/
│   │   ├── uploads/              # Uploaded videos & extracted audio
│   │   └── exports/              # Rendered videos, audio stems & scripts
│   ├── requirements.txt
│   └── test_workflow.py          # End-to-end integration test suite
│
├── frontend/
│   ├── src/
│   │   ├── components/           # Reusable UI components
│   │   │   ├── Navbar.jsx
│   │   │   ├── Sidebar.jsx
│   │   │   ├── VideoPlayer.jsx
│   │   │   ├── WaveformTimeline.jsx
│   │   │   ├── ImportVideoModal.jsx
│   │   │   └── Toast.jsx
│   │   ├── pages/                # All 10 workspace pages
│   │   │   ├── Dashboard.jsx
│   │   │   ├── VideoTranslator.jsx
│   │   │   ├── StorySummarizer.jsx
│   │   │   ├── Transcript.jsx
│   │   │   ├── SubtitleEditor.jsx
│   │   │   ├── VoiceStudio.jsx
│   │   │   ├── VoiceSeparation.jsx
│   │   │   ├── ExportCenter.jsx
│   │   │   ├── Projects.jsx
│   │   │   └── Settings.jsx
│   │   ├── stores/               # Zustand state stores
│   │   ├── services/             # Axios API client
│   │   ├── styles/               # Tailwind CSS & dark theme styles
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
│
├── .env.example
├── start.bat
└── README.md
```

---

## 🎬 Typical Khmer Movie Recap Workflow

1. Go to **Dashboard** and click **Create New Project** (select `ភាសាខ្មែរ (Khmer)`).
2. Click **Import Media** to drag-and-drop your film clip (MP4, MKV, MOV, WebM).
3. In **Transcript** or **Video Translator**, click **1-Click Transcribe** to generate original dialogue subtitles.
4. Click **Translate All Subtitles** with the *Khmer Movie Recap Style* preset.
5. In **Subtitle Editor**, inspect and refine dialogue timing with the live video preview and waveform timeline.
6. In **Story Summarizer**, select *Viral YouTube Movie Recap*, choose *Cinematic* tone, and click **Generate Story Script**. The AI will generate a complete narration script with an opening hook and ending explanation in Khmer.
7. Click **Export DOCX** or jump to **AI Voice Studio** to synthesize audio using **Piseth (Male)** or **Sreymom (Female)**.
8. Go to **Export Center** to burn customized subtitles into the final MP4 video or download your SRT/VTT files.
