from pathlib import Path
import re
import uuid

from config import ALLOWED_VIDEO_EXTENSIONS, STORAGE_DIR


def sanitize_filename(filename: str) -> str:
    base = Path(filename or "video.mp4").name
    stem = Path(base).stem
    ext = Path(base).suffix.lower()
    safe_stem = re.sub(r"[^a-zA-Z0-9._-]+", "_", stem).strip("._-")
    if not safe_stem:
        safe_stem = f"upload_{uuid.uuid4().hex[:8]}"
    return f"{safe_stem[:80]}{ext}"


def validate_video_extension(filename: str) -> tuple[bool, str]:
    ext = Path(filename or "").suffix.lower()
    if ext not in ALLOWED_VIDEO_EXTENSIONS:
        allowed = ", ".join(sorted(ALLOWED_VIDEO_EXTENSIONS))
        return False, f"Unsupported video format '{ext or 'unknown'}'. Allowed: {allowed}"
    return True, ""


def is_safe_storage_path(target: Path) -> bool:
    try:
        resolved = target.resolve()
        root = STORAGE_DIR.resolve()
        return resolved == root or root in resolved.parents
    except Exception:
        return False
