from pathlib import Path
import os
import shutil

BASE_DIR = Path(__file__).resolve().parent
STORAGE_DIR = Path(os.getenv("VEYRO_STORAGE_DIR", str(BASE_DIR / "storage")))
UPLOAD_DIR = STORAGE_DIR / "uploads"
OUTPUT_DIR = STORAGE_DIR / "outputs"
THUMB_DIR = STORAGE_DIR / "thumbnails"
TEMP_DIR = STORAGE_DIR / "temp"
DB_PATH = Path(os.getenv("VEYRO_DB_PATH", str(STORAGE_DIR / "veyro.db")))

MAX_UPLOAD_SIZE_MB = int(os.getenv("VEYRO_MAX_UPLOAD_MB", "500"))
MAX_UPLOAD_SIZE_BYTES = MAX_UPLOAD_SIZE_MB * 1024 * 1024
ALLOWED_VIDEO_EXTENSIONS = {".mp4", ".mov", ".mkv", ".webm", ".avi", ".m4v"}

DEFAULT_WHISPER_MODEL = os.getenv("VEYRO_WHISPER_MODEL", "tiny")


def ensure_directories() -> None:
    for d in (STORAGE_DIR, UPLOAD_DIR, OUTPUT_DIR, THUMB_DIR, TEMP_DIR):
        d.mkdir(parents=True, exist_ok=True)


def resolve_ffmpeg_bin() -> str | None:
    env_path = os.getenv("FFMPEG_PATH")
    if env_path and Path(env_path).exists():
        return env_path
    system_ffmpeg = shutil.which("ffmpeg")
    if system_ffmpeg:
        return system_ffmpeg
    try:
        import imageio_ffmpeg

        exe = imageio_ffmpeg.get_ffmpeg_exe()
        if exe and Path(exe).exists():
            return exe
    except Exception:
        pass
    return None


def resolve_ffprobe_bin() -> str | None:
    env_path = os.getenv("FFPROBE_PATH")
    if env_path and Path(env_path).exists():
        return env_path
    system_ffprobe = shutil.which("ffprobe")
    if system_ffprobe:
        return system_ffprobe
    ffmpeg_bin = resolve_ffmpeg_bin()
    if ffmpeg_bin:
        candidate = Path(ffmpeg_bin).with_name(
            "ffprobe.exe" if os.name == "nt" else "ffprobe"
        )
        if candidate.exists():
            return str(candidate)
    return None
