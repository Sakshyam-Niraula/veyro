# VEYRO — Create Without Limits.

VEYRO is a zero-cost, local-first AI creative production studio MVP built for Windows. Upload long-form videos, describe what you want in plain language, automatically transcribe speech locally with `faster-whisper`, extract highlight segments, remove silent pauses, and export styled 9:16 (or 4:5 / 1:1 / 16:9) captioned clips using FFmpeg.

## 1. Project Requirements

- **OS:** Windows 10 / 11
- **Python:** 3.10 – 3.12 (tested on Python 3.11.9)
- **Node.js:** 18+ and npm
- **FFmpeg:** Included automatically via `imageio-ffmpeg` in `requirements.txt`, or install system FFmpeg on `PATH`
- **Disk Space:** ~1.5 GB for Python/Node dependencies + 75–500 MB if downloading local Whisper weights

## 2. Windows Installation Instructions

Extract `VEYRO-MVP.zip` to a clean folder (e.g., `C:\veyro`).

### 3. Python Environment Setup

```powershell
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
```

### 4. Backend Installation

```powershell
pip install -r requirements.txt
```

### 5. Frontend Installation

```powershell
cd ..\frontend
npm install
```

## 6. FFmpeg Setup

VEYRO bundles `imageio-ffmpeg` in `backend/requirements.txt`, which provides a standalone Windows FFmpeg binary inside the virtual environment automatically.

If you prefer a system-wide FFmpeg (which also includes `ffprobe`):
1. Run `winget install Gyan.FFmpeg` in PowerShell, or download a static build from ffmpeg.org.
2. Restart your terminal so `ffmpeg -version` works, or set `FFMPEG_PATH` in `.env`.

## 7. faster-whisper Setup (Local Transcription)

`faster-whisper` is listed in `backend/requirements.txt`.
- Large AI model weights are **excluded** from the project archive to keep the download small.
- On your first transcription run, `faster-whisper` downloads the selected model (`tiny` ~75 MB by default, configurable in **Settings**) from Hugging Face into your local cache (`%USERPROFILE%\.cache\huggingface`).
- To pre-download the `tiny` model manually:
  ```powershell
  backend\.venv\Scripts\python.exe -c "from faster_whisper import WhisperModel; WhisperModel('tiny', device='cpu', compute_type='int8')"
  ```
- If offline or if the model is unavailable, VEYRO transparently falls back to timeline highlight segmentation without crashing and clearly reports the fallback in the project status.

## 8. How to Start the Application

**Option A — One-Click Launcher (Recommended):**
Double-click `start.bat` in the project root. It creates the venv/installs missing dependencies on first run, launches both servers, and opens the browser.

**Option B — Manual Terminals:**
Terminal 1 (Backend):
```powershell
cd backend
.venv\Scripts\python.exe -m uvicorn main:app --host 127.0.0.1 --port 8000
```
Terminal 2 (Frontend):
```powershell
cd frontend
npm run dev
```

## 9. How to Access the Local Website

- **VEYRO Studio UI:** `http://localhost:5173`
- **FastAPI Docs (Swagger):** `http://127.0.0.1:8000/docs`
- **Health Check:** `http://127.0.0.1:8000/api/health`

## 10. Common Errors & Solutions

- **"Backend offline / Studio Offline":** Ensure the Python FastAPI server is running on port `8000`.
- **"FFmpeg was not found":** Ensure `imageio-ffmpeg` is installed in `backend/.venv` or install FFmpeg via `winget install Gyan.FFmpeg`.
- **Slow transcription or CPU usage:** Use the `tiny` Whisper model and `Fast` export quality in **Settings** on laptop CPUs.
- **Port 5173 or 8000 already in use:** Close any previous VEYRO terminal windows before running `start.bat`.
- **Upload rejected (> 500 MB):** Increase `VEYRO_MAX_UPLOAD_MB` in `.env` if working with larger files.
