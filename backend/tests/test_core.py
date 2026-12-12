from pathlib import Path

from services.highlight_service import select_highlights
from services.transcription_service import CaptionSegment
from utils import validators


def test_sanitize_filename_removes_path_components_and_unsafe_chars():
    result = validators.sanitize_filename("../../bad name?.MP4")
    assert "/" not in result
    assert "\\" not in result
    assert result.endswith(".mp4")
    assert ".." not in result


def test_validate_video_extension_is_case_insensitive():
    assert validators.validate_video_extension("recording.MP4")[0] is True
    assert validators.validate_video_extension("payload.exe")[0] is False


def test_storage_path_must_remain_under_storage_root(tmp_path, monkeypatch):
    root = tmp_path / "storage"
    root.mkdir()
    monkeypatch.setattr(validators, "STORAGE_DIR", root)

    assert validators.is_safe_storage_path(root / "uploads" / "video.mp4")
    assert not validators.is_safe_storage_path(tmp_path / "outside.mp4")


def test_highlight_selection_returns_bounded_non_overlapping_transcript_windows():
    segments = [
        CaptionSegment(start=float(i * 8), end=float(i * 8 + 5), text=f"Important lesson number {i}?")
        for i in range(8)
    ]

    clips, mode = select_highlights(
        segments=segments,
        total_duration_sec=70,
        clip_count=3,
        instruction="important lesson",
    )

    assert mode == "transcript-scored"
    assert 1 <= len(clips) <= 3
    for clip in clips:
        assert 0 <= clip.start_sec < clip.end_sec <= 70
    for left, right in zip(clips, clips[1:]):
        assert left.end_sec <= right.start_sec + 1.0


def test_highlight_selection_has_timeline_fallback_without_transcript():
    clips, mode = select_highlights(
        segments=[],
        total_duration_sec=90,
        clip_count=3,
        instruction="",
    )

    assert mode == "timeline-fallback"
    assert len(clips) == 3
    assert clips[0].start_sec == 0
    assert clips[-1].end_sec <= 90


def test_auth_configuration_rejects_missing_or_weak_secrets(monkeypatch):
    import pytest
    from fastapi import HTTPException
    from api.auth import _settings

    monkeypatch.delenv("VEYRO_AUTH_SECRET", raising=False)
    monkeypatch.setenv("VEYRO_ADMIN_EMAIL", "owner@example.com")
    monkeypatch.setenv("VEYRO_ADMIN_PASSWORD", "long-enough-password")
    with pytest.raises(HTTPException) as error:
        _settings()
    assert error.value.status_code == 503


def test_auth_configuration_accepts_strong_environment(monkeypatch):
    from api.auth import _settings

    monkeypatch.setenv("VEYRO_AUTH_SECRET", "x" * 48)
    monkeypatch.setenv("VEYRO_ADMIN_EMAIL", "Owner@Example.com")
    monkeypatch.setenv("VEYRO_ADMIN_PASSWORD", "long-enough-password")
    secret, email, password = _settings()
    assert len(secret) == 48
    assert email == "owner@example.com"
    assert password == "long-enough-password"
