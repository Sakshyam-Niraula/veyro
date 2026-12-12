from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
import json
from pathlib import Path
import threading
import uuid

from config import OUTPUT_DIR, TEMP_DIR, THUMB_DIR
from database.db import get_connection
from services.highlight_service import extract_instruction_keywords, select_highlights
from services.transcription_service import CaptionSegment, transcribe_audio
from utils.ffmpeg_helper import (
    detect_speech_ranges,
    extract_audio_wav,
    generate_thumbnail,
    get_ffmpeg_status,
    probe_video,
    render_clip,
    write_srt_file,
    write_styled_ass_file,
)


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _remap_segments_to_ranges(
    segments: list[CaptionSegment],
    ranges: list[tuple[float, float]],
) -> list[dict]:
    """Remap original timeline captions onto concatenated non-silent clip time."""
    remapped: list[dict] = []
    offset = 0.0
    for r_start, r_end in ranges:
        seg_dur = r_end - r_start
        for seg in segments:
            ov_start = max(seg.start, r_start)
            ov_end = min(seg.end, r_end)
            if ov_end - ov_start >= 0.15:
                local_start = offset + (ov_start - r_start)
                local_end = offset + (ov_end - r_start)
                remapped.append(
                    {
                        "start": max(0.0, local_start),
                        "end": max(local_start + 0.15, local_end),
                        "text": seg.text,
                    }
                )
        offset += seg_dur
    return remapped


class JobManager:
    def __init__(self) -> None:
        self._executor = ThreadPoolExecutor(max_workers=1, thread_name_prefix="veyro-worker")
        self._lock = threading.Lock()
        self._active_projects: set[str] = set()

    def is_running(self, project_id: str) -> bool:
        with self._lock:
            return project_id in self._active_projects

    def enqueue(self, project_id: str) -> bool:
        with self._lock:
            if project_id in self._active_projects:
                return False
            self._active_projects.add(project_id)

        self._update_project(
            project_id,
            status="queued",
            progress=5,
            stage="Queued for local AI studio processing",
            error_message=None,
        )
        self._executor.submit(self._run_job, project_id)
        return True

    def recover_interrupted_jobs(self) -> int:
        """Mark in-memory jobs interrupted by a process restart as failed and retryable."""
        with get_connection() as conn:
            rows = conn.execute(
                "SELECT id FROM projects WHERE status IN ('queued', 'processing')"
            ).fetchall()
            if not rows:
                return 0
            now = _now_iso()
            conn.execute(
                """
                UPDATE projects
                SET status = 'failed',
                    progress = 0,
                    stage = 'Processing interrupted',
                    error_message = 'The backend restarted before this job finished. Please start processing again.',
                    processing_mode = 'interrupted',
                    updated_at = ?
                WHERE status IN ('queued', 'processing')
                """,
                (now,),
            )
            conn.commit()
        return len(rows)

    def _update_project(self, project_id: str, **fields) -> None:
        if not fields:
            return
        fields["updated_at"] = _now_iso()
        cols = ", ".join(f"{k} = ?" for k in fields)
        vals = list(fields.values()) + [project_id]
        with get_connection() as conn:
            conn.execute(f"UPDATE projects SET {cols} WHERE id = ?", vals)
            conn.commit()

    def _get_settings(self) -> dict[str, str]:
        with get_connection() as conn:
            rows = conn.execute("SELECT key, value FROM settings").fetchall()
            return {r["key"]: r["value"] for r in rows}

    def _run_job(self, project_id: str) -> None:
        temp_files: list[Path] = []
        try:
            with get_connection() as conn:
                row = conn.execute(
                    "SELECT * FROM projects WHERE id = ?", (project_id,)
                ).fetchone()
            if not row:
                return
            project = dict(row)
            source_path = Path(project["source_path"] or "")
            if not source_path.exists():
                self._update_project(
                    project_id,
                    status="failed",
                    progress=0,
                    stage="Source video not found",
                    error_message="Uploaded source video is missing from storage.",
                )
                return

            ffmpeg_info = get_ffmpeg_status()
            if not ffmpeg_info["available"]:
                self._update_project(
                    project_id,
                    status="failed",
                    progress=0,
                    stage="FFmpeg not installed",
                    processing_mode="ffmpeg-unavailable",
                    error_message=(
                        "FFmpeg was not found on this system. Install FFmpeg or imageio-ffmpeg "
                        "and restart the backend."
                    ),
                )
                return

            settings = self._get_settings()
            whisper_model = settings.get("whisper_model_size", "tiny")
            export_quality = settings.get("export_quality", "balanced")

            self._update_project(
                project_id,
                status="processing",
                progress=12,
                stage="Inspecting video stream and metadata",
            )
            meta = probe_video(source_path)
            duration_sec = meta.duration_sec or float(project.get("source_duration_sec") or 0.0)
            if duration_sec <= 0:
                duration_sec = 10.0

            # Clear any previous clips for this project before regenerating
            proj_out_dir = OUTPUT_DIR / project_id
            proj_out_dir.mkdir(parents=True, exist_ok=True)
            with get_connection() as conn:
                old_clips = conn.execute(
                    "SELECT output_path, srt_path, thumbnail_path FROM clips WHERE project_id = ?",
                    (project_id,),
                ).fetchall()
                for oc in old_clips:
                    for col in ("output_path", "srt_path", "thumbnail_path"):
                        p = oc[col]
                        if p:
                            try:
                                Path(p).unlink(missing_ok=True)
                            except Exception:
                                pass
                conn.execute("DELETE FROM clips WHERE project_id = ?", (project_id,))
                conn.commit()

            # Step 2: Audio extraction + Local transcription
            segments: list[CaptionSegment] = []
            transcription_engine = "no-audio"
            transcription_warning = None

            if meta.has_audio:
                self._update_project(
                    project_id,
                    progress=24,
                    stage="Extracting audio track for local transcription",
                )
                wav_path = TEMP_DIR / f"{project_id}_audio.wav"
                temp_files.append(wav_path)
                if extract_audio_wav(source_path, wav_path):
                    self._update_project(
                        project_id,
                        progress=38,
                        stage=f"Transcribing speech locally (faster-whisper: {whisper_model})",
                    )
                    t_res = transcribe_audio(
                        wav_path,
                        language=project.get("language") or "auto",
                        model_size=whisper_model,
                    )
                    segments = t_res.segments
                    transcription_engine = t_res.engine
                    transcription_warning = t_res.warning
                else:
                    transcription_engine = "audio-extract-failed"
                    transcription_warning = "Could not extract audio track; used timeline highlight fallback."
            else:
                transcription_warning = "Video has no audio stream; rendered clips without captions."

            # Step 3: Highlight selection
            self._update_project(
                project_id,
                progress=52,
                stage="Selecting best highlight moments",
                transcript_json=json.dumps(
                    [{"start": s.start, "end": s.end, "text": s.text} for s in segments]
                ),
            )
            candidates, selection_mode = select_highlights(
                segments=segments,
                total_duration_sec=duration_sec,
                clip_count=int(project.get("clip_count") or 3),
                instruction=project.get("instruction") or "",
            )

            keywords = extract_instruction_keywords(project.get("instruction") or "")
            aspect_ratio = project.get("aspect_ratio") or "9:16"
            caption_style = project.get("caption_style") or "kinetic_violet"
            remove_pauses = bool(project.get("remove_pauses"))
            highlight_kw = bool(project.get("highlight_keywords"))

            total_clips = len(candidates)
            for idx, cand in enumerate(candidates, start=1):
                pct = 55 + int((idx - 1) / max(1, total_clips) * 40)
                self._update_project(
                    project_id,
                    progress=pct,
                    stage=f"Rendering clip {idx} of {total_clips} ({aspect_ratio})",
                )

                if remove_pauses and meta.has_audio:
                    ranges = detect_speech_ranges(source_path, cand.start_sec, cand.end_sec)
                else:
                    ranges = [(cand.start_sec, cand.end_sec)]

                clip_segments = _remap_segments_to_ranges(segments, ranges)
                clip_id = uuid.uuid4().hex[:12]
                out_filename = f"veyro_clip_{idx}_{aspect_ratio.replace(':', 'x')}.mp4"
                out_path = proj_out_dir / out_filename
                srt_path = proj_out_dir / f"veyro_clip_{idx}.srt"
                ass_path = TEMP_DIR / f"{project_id}_clip_{idx}.ass"
                temp_files.append(ass_path)

                if clip_segments:
                    write_srt_file(clip_segments, srt_path)
                    write_styled_ass_file(
                        segments=clip_segments,
                        ass_path=ass_path,
                        aspect_ratio=aspect_ratio,
                        caption_style=caption_style,
                        highlight_keywords=highlight_kw,
                        keywords=keywords,
                    )
                else:
                    srt_path = None
                    ass_path = None

                ok, render_err = render_clip(
                    source_path=source_path,
                    output_path=out_path,
                    ranges=ranges,
                    aspect_ratio=aspect_ratio,
                    ass_path=ass_path,
                    has_audio=meta.has_audio,
                    quality=export_quality,
                )
                if not ok:
                    raise RuntimeError(render_err or f"Failed rendering clip {idx}")

                clip_meta = probe_video(out_path)
                rendered_dur = clip_meta.duration_sec or sum(e - s for s, e in ranges)
                thumb_path = THUMB_DIR / f"{project_id}_clip_{idx}.jpg"
                thumb_ok = generate_thumbnail(out_path, thumb_path, timestamp_sec=min(1.0, rendered_dur / 2))

                with get_connection() as conn:
                    conn.execute(
                        """
                        INSERT INTO clips (
                            id, project_id, clip_index, title, start_sec, end_sec,
                            duration_sec, transcript_excerpt, highlight_score,
                            output_filename, output_path, srt_path, thumbnail_path,
                            file_size_bytes, created_at
                        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                        """,
                        (
                            clip_id,
                            project_id,
                            idx,
                            cand.title,
                            round(cand.start_sec, 2),
                            round(cand.end_sec, 2),
                            round(rendered_dur, 2),
                            cand.excerpt,
                            cand.score,
                            out_filename,
                            str(out_path),
                            str(srt_path) if srt_path and srt_path.exists() else None,
                            str(thumb_path) if thumb_ok else None,
                            out_path.stat().st_size,
                            _now_iso(),
                        ),
                    )
                    conn.commit()

            mode_summary = f"{transcription_engine} | {selection_mode} | ffmpeg"
            final_stage = (
                f"Completed {total_clips} clip(s)"
                if not transcription_warning
                else f"Completed {total_clips} clip(s) — {transcription_warning}"
            )
            self._update_project(
                project_id,
                status="completed",
                progress=100,
                stage=final_stage,
                processing_mode=mode_summary,
                source_duration_sec=round(duration_sec, 2),
                source_width=meta.width,
                source_height=meta.height,
            )
        except Exception as exc:
            self._update_project(
                project_id,
                status="failed",
                progress=0,
                stage="Processing failed",
                error_message=str(exc),
            )
        finally:
            for tf in temp_files:
                try:
                    tf.unlink(missing_ok=True)
                except Exception:
                    pass
            with self._lock:
                self._active_projects.discard(project_id)


job_manager = JobManager()
