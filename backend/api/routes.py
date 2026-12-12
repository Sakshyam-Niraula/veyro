from datetime import datetime, timezone
from pathlib import Path
import shutil
import uuid

from fastapi import APIRouter, File, HTTPException, UploadFile
from fastapi.responses import FileResponse

from config import (
    MAX_UPLOAD_SIZE_BYTES,
    MAX_UPLOAD_SIZE_MB,
    OUTPUT_DIR,
    STORAGE_DIR,
    THUMB_DIR,
    UPLOAD_DIR,
)
from database.db import get_connection, row_to_dict
from models.schemas import ProcessRequest, ProjectCreate, ProjectUpdate, SettingsUpdate
from services.job_manager import job_manager
from services.transcription_service import check_whisper_installed
from utils.ffmpeg_helper import generate_thumbnail, get_ffmpeg_status, probe_video
from utils.validators import is_safe_storage_path, sanitize_filename, validate_video_extension

router = APIRouter(prefix="/api")


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _serialize_clip(clip_row) -> dict:
    d = dict(clip_row)
    cid = d["id"]
    d["preview_url"] = f"/api/clips/{cid}/preview"
    d["download_url"] = f"/api/clips/{cid}/download"
    d["srt_url"] = f"/api/clips/{cid}/srt" if d.get("srt_path") else None
    d["thumbnail_url"] = f"/api/clips/{cid}/thumbnail" if d.get("thumbnail_path") else None
    return d


def _serialize_project(proj_row, include_clips: bool = False) -> dict:
    d = row_to_dict(proj_row) or {}
    pid = d.get("id")
    d["remove_pauses"] = bool(d.get("remove_pauses", 1))
    d["highlight_keywords"] = bool(d.get("highlight_keywords", 1))
    d["source_url"] = f"/api/projects/{pid}/source" if d.get("source_path") else None
    d["thumbnail_url"] = f"/api/projects/{pid}/thumbnail" if d.get("thumbnail_path") else None
    d.pop("transcript_json", None)

    with get_connection() as conn:
        clips = conn.execute(
            "SELECT * FROM clips WHERE project_id = ? ORDER BY clip_index ASC",
            (pid,),
        ).fetchall()
    d["clip_count_generated"] = len(clips)
    if include_clips:
        d["clips"] = [_serialize_clip(c) for c in clips]
    else:
        d.pop("transcript", None)
    return d


@router.get("/health")
def health_check():
    ffmpeg = get_ffmpeg_status()
    whisper = check_whisper_installed()
    db_ok = False
    project_count = 0
    try:
        with get_connection() as conn:
            project_count = conn.execute("SELECT COUNT(*) FROM projects").fetchone()[0]
            db_ok = True
    except Exception:
        db_ok = False

    return {
        "status": "ok" if db_ok and ffmpeg.get("available") and whisper.get("installed") else "degraded",
        "service": "VEYRO Studio Backend",
        "database": "connected" if db_ok else "error",
        "ffmpeg": {"available": bool(ffmpeg.get("available"))},
        "whisper": {"installed": bool(whisper.get("installed"))},
        "max_upload_mb": MAX_UPLOAD_SIZE_MB,
    }


@router.get("/projects")
def list_projects():
    with get_connection() as conn:
        rows = conn.execute(
            "SELECT * FROM projects ORDER BY updated_at DESC"
        ).fetchall()
        total_clips = conn.execute("SELECT COUNT(*) FROM clips").fetchone()[0]

    items = [_serialize_project(r, include_clips=False) for r in rows]
    stats = {
        "total": len(items),
        "processing": sum(1 for p in items if p["status"] in ("queued", "processing")),
        "completed": sum(1 for p in items if p["status"] == "completed"),
        "failed": sum(1 for p in items if p["status"] == "failed"),
        "total_clips": total_clips,
    }
    return {"projects": items, "stats": stats}


@router.post("/projects", status_code=201)
def create_project(payload: ProjectCreate):
    pid = uuid.uuid4().hex[:12]
    now = _now_iso()
    with get_connection() as conn:
        conn.execute(
            """
            INSERT INTO projects (
                id, title, instruction, status, progress, stage,
                aspect_ratio, caption_style, language, clip_count,
                remove_pauses, highlight_keywords, created_at, updated_at
            ) VALUES (?, ?, ?, 'created', 0, 'Waiting for video upload', ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                pid,
                payload.title.strip(),
                payload.instruction.strip(),
                payload.aspect_ratio,
                payload.caption_style,
                payload.language,
                payload.clip_count,
                1 if payload.remove_pauses else 0,
                1 if payload.highlight_keywords else 0,
                now,
                now,
            ),
        )
        conn.commit()
        row = conn.execute("SELECT * FROM projects WHERE id = ?", (pid,)).fetchone()
    return _serialize_project(row, include_clips=True)


@router.get("/projects/{project_id}")
def get_project(project_id: str):
    with get_connection() as conn:
        row = conn.execute("SELECT * FROM projects WHERE id = ?", (project_id,)).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Project not found")
    return _serialize_project(row, include_clips=True)


@router.patch("/projects/{project_id}")
def update_project(project_id: str, payload: ProjectUpdate):
    with get_connection() as conn:
        row = conn.execute("SELECT * FROM projects WHERE id = ?", (project_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Project not found")

        updates: dict = {}
        data = payload.model_dump(exclude_unset=True)
        for k, v in data.items():
            if k in ("remove_pauses", "highlight_keywords") and v is not None:
                updates[k] = 1 if v else 0
            elif isinstance(v, str):
                updates[k] = v.strip()
            elif v is not None:
                updates[k] = v

        if updates:
            updates["updated_at"] = _now_iso()
            cols = ", ".join(f"{k} = ?" for k in updates)
            conn.execute(
                f"UPDATE projects SET {cols} WHERE id = ?",
                list(updates.values()) + [project_id],
            )
            conn.commit()
        updated = conn.execute("SELECT * FROM projects WHERE id = ?", (project_id,)).fetchone()
    return _serialize_project(updated, include_clips=True)


@router.delete("/projects/{project_id}")
def delete_project(project_id: str):
    if job_manager.is_running(project_id):
        raise HTTPException(
            status_code=409,
            detail="Cannot delete a project while processing is active.",
        )

    with get_connection() as conn:
        row = conn.execute("SELECT * FROM projects WHERE id = ?", (project_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Project not found")
        clips = conn.execute(
            "SELECT output_path, srt_path, thumbnail_path FROM clips WHERE project_id = ?",
            (project_id,),
        ).fetchall()
        conn.execute("DELETE FROM projects WHERE id = ?", (project_id,))
        conn.commit()

    # Clean up local files safely
    paths_to_remove = [row["source_path"], row["thumbnail_path"]]
    for c in clips:
        paths_to_remove.extend([c["output_path"], c["srt_path"], c["thumbnail_path"]])
    for p_str in paths_to_remove:
        if p_str:
            p = Path(p_str)
            if is_safe_storage_path(p):
                p.unlink(missing_ok=True)

    for folder in (UPLOAD_DIR / project_id, OUTPUT_DIR / project_id):
        if folder.exists() and is_safe_storage_path(folder):
            shutil.rmtree(folder, ignore_errors=True)

    return {"deleted": True, "project_id": project_id}


@router.post("/projects/{project_id}/upload")
async def upload_project_video(project_id: str, file: UploadFile = File(...)):
    with get_connection() as conn:
        row = conn.execute("SELECT * FROM projects WHERE id = ?", (project_id,)).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Project not found")
    if job_manager.is_running(project_id):
        raise HTTPException(status_code=409, detail="Project is currently processing.")

    ok_ext, ext_err = validate_video_extension(file.filename or "")
    if not ok_ext:
        raise HTTPException(status_code=400, detail=ext_err)

    safe_name = sanitize_filename(file.filename or "video.mp4")
    proj_upload_dir = UPLOAD_DIR / project_id
    proj_upload_dir.mkdir(parents=True, exist_ok=True)

    # Write to a unique staging file so a failed replacement never destroys
    # the project's previously uploaded source.
    upload_id = uuid.uuid4().hex
    staging_path = proj_upload_dir / f".{upload_id}{Path(safe_name).suffix}"
    dest_path = proj_upload_dir / f"{upload_id[:10]}_{safe_name}"
    if not is_safe_storage_path(staging_path) or not is_safe_storage_path(dest_path):
        raise HTTPException(status_code=400, detail="Invalid upload path.")

    total_bytes = 0
    chunk_size = 1024 * 1024
    try:
        with staging_path.open("wb") as out_f:
            while True:
                chunk = await file.read(chunk_size)
                if not chunk:
                    break
                total_bytes += len(chunk)
                if total_bytes > MAX_UPLOAD_SIZE_BYTES:
                    raise HTTPException(
                        status_code=413,
                        detail=f"File exceeds {MAX_UPLOAD_SIZE_MB} MB upload limit.",
                    )
                out_f.write(chunk)
    except Exception:
        staging_path.unlink(missing_ok=True)
        raise
    finally:
        await file.close()

    if total_bytes == 0:
        staging_path.unlink(missing_ok=True)
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")

    meta = probe_video(staging_path)
    if meta.duration_sec <= 0 or meta.width <= 0 or meta.height <= 0:
        staging_path.unlink(missing_ok=True)
        raise HTTPException(
            status_code=400,
            detail="The uploaded file could not be read as a valid video. Please try another file.",
        )

    staging_path.replace(dest_path)
    thumb_path = THUMB_DIR / f"{project_id}_{upload_id}_source.jpg"
    thumb_ok = generate_thumbnail(
        dest_path, thumb_path, timestamp_sec=min(1.5, max(0.0, meta.duration_sec / 4))
    )

    now = _now_iso()
    with get_connection() as conn:
        conn.execute(
            """
            UPDATE projects SET
                source_filename = ?,
                source_path = ?,
                source_size_bytes = ?,
                source_duration_sec = ?,
                source_width = ?,
                source_height = ?,
                thumbnail_path = ?,
                status = 'uploaded',
                progress = 0,
                stage = 'Video uploaded and ready to generate',
                error_message = NULL,
                updated_at = ?
            WHERE id = ?
            """,
            (
                safe_name,
                str(dest_path),
                total_bytes,
                round(meta.duration_sec, 2),
                meta.width,
                meta.height,
                str(thumb_path) if thumb_ok else None,
                now,
                project_id,
            ),
        )
        conn.commit()
        updated = conn.execute("SELECT * FROM projects WHERE id = ?", (project_id,)).fetchone()

    # Only remove the previous files after the database points at the validated replacement.
    for previous in (row["source_path"], row["thumbnail_path"]):
        if previous:
            previous_path = Path(previous)
            if previous_path != dest_path and previous_path != thumb_path and previous_path.exists() and is_safe_storage_path(previous_path):
                previous_path.unlink(missing_ok=True)

    return _serialize_project(updated, include_clips=True)


@router.post("/projects/{project_id}/process")
def process_project(project_id: str, payload: ProcessRequest | None = None):
    with get_connection() as conn:
        row = conn.execute("SELECT * FROM projects WHERE id = ?", (project_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Project not found")
        if not row["source_path"] or not Path(row["source_path"]).exists():
            raise HTTPException(
                status_code=400, detail="Please upload a source video before processing."
            )

        if payload:
            updates: dict = {}
            data = payload.model_dump(exclude_unset=True)
            for k, v in data.items():
                if k in ("remove_pauses", "highlight_keywords") and v is not None:
                    updates[k] = 1 if v else 0
                elif isinstance(v, str):
                    updates[k] = v.strip()
                elif v is not None:
                    updates[k] = v
            if updates:
                updates["updated_at"] = _now_iso()
                cols = ", ".join(f"{k} = ?" for k in updates)
                conn.execute(
                    f"UPDATE projects SET {cols} WHERE id = ?",
                    list(updates.values()) + [project_id],
                )
                conn.commit()

    enqueued = job_manager.enqueue(project_id)
    if not enqueued:
        raise HTTPException(
            status_code=409,
            detail="This project already has an active processing job.",
        )

    with get_connection() as conn:
        updated = conn.execute("SELECT * FROM projects WHERE id = ?", (project_id,)).fetchone()
    return _serialize_project(updated, include_clips=True)


@router.get("/projects/{project_id}/status")
def project_status(project_id: str):
    with get_connection() as conn:
        row = conn.execute(
            """
            SELECT id, status, progress, stage, error_message, processing_mode, updated_at
            FROM projects WHERE id = ?
            """,
            (project_id,),
        ).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Project not found")
    return dict(row)


@router.get("/projects/{project_id}/source")
def stream_source_video(project_id: str):
    with get_connection() as conn:
        row = conn.execute(
            "SELECT source_path, source_filename FROM projects WHERE id = ?",
            (project_id,),
        ).fetchone()
    if not row or not row["source_path"]:
        raise HTTPException(status_code=404, detail="Source video not found")
    p = Path(row["source_path"])
    if not p.exists() or not is_safe_storage_path(p):
        raise HTTPException(status_code=404, detail="Source video file missing")
    return FileResponse(path=str(p), filename=row["source_filename"] or p.name)


@router.get("/projects/{project_id}/thumbnail")
def get_project_thumbnail(project_id: str):
    with get_connection() as conn:
        row = conn.execute(
            "SELECT thumbnail_path FROM projects WHERE id = ?",
            (project_id,),
        ).fetchone()
    if not row or not row["thumbnail_path"]:
        raise HTTPException(status_code=404, detail="Thumbnail not found")
    p = Path(row["thumbnail_path"])
    if not p.exists() or not is_safe_storage_path(p):
        raise HTTPException(status_code=404, detail="Thumbnail missing")
    return FileResponse(path=str(p), media_type="image/jpeg")


@router.get("/clips/{clip_id}/preview")
def preview_clip(clip_id: str):
    with get_connection() as conn:
        row = conn.execute(
            "SELECT output_path, output_filename FROM clips WHERE id = ?",
            (clip_id,),
        ).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Clip not found")
    p = Path(row["output_path"])
    if not p.exists() or not is_safe_storage_path(p):
        raise HTTPException(status_code=404, detail="Clip file missing")
    return FileResponse(path=str(p), media_type="video/mp4")


@router.get("/clips/{clip_id}/download")
def download_clip(clip_id: str):
    with get_connection() as conn:
        row = conn.execute(
            "SELECT output_path, output_filename FROM clips WHERE id = ?",
            (clip_id,),
        ).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Clip not found")
    p = Path(row["output_path"])
    if not p.exists() or not is_safe_storage_path(p):
        raise HTTPException(status_code=404, detail="Clip file missing")
    return FileResponse(
        path=str(p),
        media_type="video/mp4",
        filename=row["output_filename"],
        content_disposition_type="attachment",
    )


@router.get("/clips/{clip_id}/srt")
def download_clip_srt(clip_id: str):
    with get_connection() as conn:
        row = conn.execute(
            "SELECT srt_path, clip_index FROM clips WHERE id = ?",
            (clip_id,),
        ).fetchone()
    if not row or not row["srt_path"]:
        raise HTTPException(status_code=404, detail="SRT subtitle file not available")
    p = Path(row["srt_path"])
    if not p.exists() or not is_safe_storage_path(p):
        raise HTTPException(status_code=404, detail="SRT file missing")
    return FileResponse(
        path=str(p),
        media_type="application/x-subrip",
        filename=f"veyro_clip_{row['clip_index']}.srt",
        content_disposition_type="attachment",
    )


@router.get("/clips/{clip_id}/thumbnail")
def get_clip_thumbnail(clip_id: str):
    with get_connection() as conn:
        row = conn.execute(
            "SELECT thumbnail_path FROM clips WHERE id = ?",
            (clip_id,),
        ).fetchone()
    if not row or not row["thumbnail_path"]:
        raise HTTPException(status_code=404, detail="Clip thumbnail not found")
    p = Path(row["thumbnail_path"])
    if not p.exists() or not is_safe_storage_path(p):
        raise HTTPException(status_code=404, detail="Clip thumbnail missing")
    return FileResponse(path=str(p), media_type="image/jpeg")


@router.get("/settings")
def get_settings():
    with get_connection() as conn:
        rows = conn.execute("SELECT key, value FROM settings").fetchall()
    raw = {r["key"]: r["value"] for r in rows}
    return {
        "default_caption_style": raw.get("default_caption_style", "kinetic_violet"),
        "default_aspect_ratio": raw.get("default_aspect_ratio", "9:16"),
        "default_language": raw.get("default_language", "auto"),
        "default_clip_count": int(raw.get("default_clip_count", "3")),
        "whisper_model_size": raw.get("whisper_model_size", "tiny"),
        "auto_remove_pauses": raw.get("auto_remove_pauses", "true") == "true",
        "highlight_keywords": raw.get("highlight_keywords", "true") == "true",
        "export_quality": raw.get("export_quality", "balanced"),
    }


@router.put("/settings")
def update_settings(payload: SettingsUpdate):
    updates = payload.model_dump(exclude_unset=True)
    with get_connection() as conn:
        for k, v in updates.items():
            val_str = "true" if v is True else "false" if v is False else str(v)
            conn.execute(
                "INSERT INTO settings (key, value) VALUES (?, ?) "
                "ON CONFLICT(key) DO UPDATE SET value = excluded.value",
                (k, val_str),
            )
        conn.commit()
    return get_settings()
