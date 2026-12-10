from contextlib import contextmanager
import json
import sqlite3
from typing import Iterator

from config import DB_PATH, ensure_directories

DEFAULT_SETTINGS = {
    "default_caption_style": "kinetic_violet",
    "default_aspect_ratio": "9:16",
    "default_language": "auto",
    "default_clip_count": "3",
    "whisper_model_size": "tiny",
    "auto_remove_pauses": "true",
    "highlight_keywords": "true",
    "export_quality": "balanced",
}


def init_db() -> None:
    ensure_directories()
    with get_connection() as conn:
        conn.executescript(
            """
            PRAGMA journal_mode=WAL;
            PRAGMA foreign_keys=ON;

            CREATE TABLE IF NOT EXISTS projects (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                instruction TEXT DEFAULT '',
                status TEXT NOT NULL DEFAULT 'created',
                progress INTEGER NOT NULL DEFAULT 0,
                stage TEXT NOT NULL DEFAULT 'Waiting for video upload',
                error_message TEXT,
                source_filename TEXT,
                source_path TEXT,
                source_size_bytes INTEGER DEFAULT 0,
                source_duration_sec REAL DEFAULT 0,
                source_width INTEGER DEFAULT 0,
                source_height INTEGER DEFAULT 0,
                thumbnail_path TEXT,
                aspect_ratio TEXT NOT NULL DEFAULT '9:16',
                caption_style TEXT NOT NULL DEFAULT 'kinetic_violet',
                language TEXT NOT NULL DEFAULT 'auto',
                clip_count INTEGER NOT NULL DEFAULT 3,
                remove_pauses INTEGER NOT NULL DEFAULT 1,
                highlight_keywords INTEGER NOT NULL DEFAULT 1,
                transcript_json TEXT,
                processing_mode TEXT,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS clips (
                id TEXT PRIMARY KEY,
                project_id TEXT NOT NULL,
                clip_index INTEGER NOT NULL,
                title TEXT NOT NULL,
                start_sec REAL NOT NULL,
                end_sec REAL NOT NULL,
                duration_sec REAL NOT NULL,
                transcript_excerpt TEXT DEFAULT '',
                highlight_score REAL DEFAULT 0,
                output_filename TEXT NOT NULL,
                output_path TEXT NOT NULL,
                srt_path TEXT,
                thumbnail_path TEXT,
                file_size_bytes INTEGER DEFAULT 0,
                created_at TEXT NOT NULL,
                FOREIGN KEY(project_id) REFERENCES projects(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS settings (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL
            );
            """
        )
        for k, v in DEFAULT_SETTINGS.items():
            conn.execute(
                "INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)",
                (k, v),
            )
        conn.commit()


@contextmanager
def get_connection() -> Iterator[sqlite3.Connection]:
    conn = sqlite3.connect(str(DB_PATH), check_same_thread=False, timeout=30.0)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys=ON;")
    try:
        yield conn
    finally:
        conn.close()


def row_to_dict(row: sqlite3.Row | None) -> dict | None:
    if row is None:
        return None
    d = dict(row)
    if "transcript_json" in d and d["transcript_json"]:
        try:
            d["transcript"] = json.loads(d["transcript_json"])
        except Exception:
            d["transcript"] = []
    elif "transcript_json" in d:
        d["transcript"] = []
    return d
