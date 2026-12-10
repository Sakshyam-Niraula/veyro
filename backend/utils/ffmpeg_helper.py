from dataclasses import dataclass
import json
from pathlib import Path
import re
import subprocess
from typing import Iterable

from config import resolve_ffmpeg_bin, resolve_ffprobe_bin


@dataclass
class VideoMetadata:
    duration_sec: float
    width: int
    height: int
    has_audio: bool


CAPTION_STYLES = {
    "kinetic_violet": {
        "primary": "&H00FCFAF8",
        "highlight": "&H00F65C8B",  # #8B5CF6 in BGR
        "outline": "&H00261410",
        "back": "&H80101426",
        "font": "Arial",
        "fontsize": 54,
    },
    "cyber_cyan": {
        "primary": "&H00FCFAF8",
        "highlight": "&H00EED322",  # #22D3EE in BGR
        "outline": "&H00261410",
        "back": "&H80101426",
        "font": "Arial",
        "fontsize": 54,
    },
    "neon_pink": {
        "primary": "&H00FCFAF8",
        "highlight": "&H009948EC",  # #EC4899 in BGR
        "outline": "&H00261410",
        "back": "&H80101426",
        "font": "Arial",
        "fontsize": 54,
    },
    "clean_minimal": {
        "primary": "&H00FCFAF8",
        "highlight": "&H00EED322",
        "outline": "&H00181818",
        "back": "&H66000000",
        "font": "Arial",
        "fontsize": 46,
    },
    "bold_editorial": {
        "primary": "&H00FCFAF8",
        "highlight": "&H00F65C8B",
        "outline": "&H00000000",
        "back": "&H99171B36",
        "font": "Arial",
        "fontsize": 58,
    },
}

ASPECT_DIMENSIONS = {
    "9:16": (1080, 1920),
    "16:9": (1920, 1080),
    "1:1": (1080, 1080),
    "4:5": (1080, 1350),
}


def get_ffmpeg_status() -> dict:
    ffmpeg_bin = resolve_ffmpeg_bin()
    ffprobe_bin = resolve_ffprobe_bin()
    return {
        "available": ffmpeg_bin is not None,
        "ffmpeg_path": ffmpeg_bin,
        "ffprobe_path": ffprobe_bin,
    }


def probe_video(video_path: Path) -> VideoMetadata:
    ffprobe_bin = resolve_ffprobe_bin()
    if ffprobe_bin:
        try:
            proc = subprocess.run(
                [
                    ffprobe_bin,
                    "-v",
                    "quiet",
                    "-print_format",
                    "json",
                    "-show_format",
                    "-show_streams",
                    str(video_path),
                ],
                capture_output=True,
                text=True,
                timeout=30,
                check=False,
            )
            if proc.returncode == 0 and proc.stdout:
                data = json.loads(proc.stdout)
                duration = float(data.get("format", {}).get("duration") or 0)
                width, height, has_audio = 0, 0, False
                for stream in data.get("streams", []):
                    if stream.get("codec_type") == "video" and width == 0:
                        width = int(stream.get("width") or 0)
                        height = int(stream.get("height") or 0)
                    if stream.get("codec_type") == "audio":
                        has_audio = True
                if duration > 0 or width > 0:
                    return VideoMetadata(duration, width, height, has_audio)
        except Exception:
            pass

    ffmpeg_bin = resolve_ffmpeg_bin()
    if not ffmpeg_bin:
        return VideoMetadata(0.0, 0, 0, False)

    proc = subprocess.run(
        [ffmpeg_bin, "-i", str(video_path)],
        capture_output=True,
        text=True,
        timeout=30,
        check=False,
    )
    stderr = proc.stderr or ""
    duration = 0.0
    m_dur = re.search(r"Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)", stderr)
    if m_dur:
        h, m, s = float(m_dur.group(1)), float(m_dur.group(2)), float(m_dur.group(3))
        duration = h * 3600 + m * 60 + s

    width, height = 0, 0
    m_dim = re.search(r"Video:.*?,\s*(\d{2,5})x(\d{2,5})", stderr)
    if m_dim:
        width, height = int(m_dim.group(1)), int(m_dim.group(2))

    has_audio = "Audio:" in stderr
    return VideoMetadata(duration, width, height, has_audio)


def generate_thumbnail(video_path: Path, output_path: Path, timestamp_sec: float = 1.0) -> bool:
    ffmpeg_bin = resolve_ffmpeg_bin()
    if not ffmpeg_bin:
        return False
    output_path.parent.mkdir(parents=True, exist_ok=True)
    cmd = [
        ffmpeg_bin,
        "-y",
        "-ss",
        f"{max(0.0, timestamp_sec):.2f}",
        "-i",
        str(video_path),
        "-vframes",
        "1",
        "-vf",
        "scale=640:-2",
        "-q:v",
        "3",
        str(output_path),
    ]
    proc = subprocess.run(cmd, capture_output=True, text=True, timeout=45, check=False)
    if proc.returncode != 0 or not output_path.exists():
        # Retry at t=0 if timestamp exceeded video duration
        cmd[3] = "0.00"
        proc = subprocess.run(cmd, capture_output=True, text=True, timeout=45, check=False)
    return proc.returncode == 0 and output_path.exists()


def extract_audio_wav(video_path: Path, wav_path: Path) -> bool:
    ffmpeg_bin = resolve_ffmpeg_bin()
    if not ffmpeg_bin:
        return False
    wav_path.parent.mkdir(parents=True, exist_ok=True)
    cmd = [
        ffmpeg_bin,
        "-y",
        "-i",
        str(video_path),
        "-vn",
        "-acodec",
        "pcm_s16le",
        "-ar",
        "16000",
        "-ac",
        "1",
        str(wav_path),
    ]
    proc = subprocess.run(cmd, capture_output=True, text=True, timeout=180, check=False)
    return proc.returncode == 0 and wav_path.exists() and wav_path.stat().st_size > 100


def detect_speech_ranges(
    video_path: Path, start_sec: float, end_sec: float, min_silence_sec: float = 0.65
) -> list[tuple[float, float]]:
    """Use FFmpeg silencedetect to identify non-silent speech intervals inside [start_sec, end_sec]."""
    ffmpeg_bin = resolve_ffmpeg_bin()
    duration = max(0.5, end_sec - start_sec)
    if not ffmpeg_bin or duration < 2.0:
        return [(start_sec, end_sec)]

    cmd = [
        ffmpeg_bin,
        "-ss",
        f"{start_sec:.3f}",
        "-t",
        f"{duration:.3f}",
        "-i",
        str(video_path),
        "-af",
        f"silencedetect=noise=-32dB:d={min_silence_sec:.2f}",
        "-f",
        "null",
        "-",
    ]
    proc = subprocess.run(cmd, capture_output=True, text=True, timeout=90, check=False)
    stderr = proc.stderr or ""
    silences: list[tuple[float, float]] = []
    cur_start: float | None = None
    for line in stderr.splitlines():
        if "silence_start:" in line:
            m = re.search(r"silence_start:\s*([0-9.]+)", line)
            if m:
                cur_start = float(m.group(1))
        elif "silence_end:" in line and cur_start is not None:
            m = re.search(r"silence_end:\s*([0-9.]+)", line)
            if m:
                silences.append((cur_start, float(m.group(1))))
                cur_start = None
    if cur_start is not None:
        silences.append((cur_start, duration))

    if not silences:
        return [(start_sec, end_sec)]

    keep: list[tuple[float, float]] = []
    cursor = 0.0
    pad = 0.12
    for s_start, s_end in silences:
        seg_end = min(duration, s_start + pad)
        if seg_end - cursor >= 0.35:
            keep.append((start_sec + cursor, start_sec + seg_end))
        cursor = max(cursor, s_end - pad)
    if duration - cursor >= 0.35:
        keep.append((start_sec + cursor, end_sec))

    return keep or [(start_sec, end_sec)]


def _fmt_srt_time(seconds: float) -> str:
    ms = max(0, int(round(seconds * 1000)))
    h, rem = divmod(ms, 3600000)
    m, rem = divmod(rem, 60000)
    s, ms = divmod(rem, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def _fmt_ass_time(seconds: float) -> str:
    cs = max(0, int(round(seconds * 100)))
    h, rem = divmod(cs, 360000)
    m, rem = divmod(rem, 6000)
    s, cs = divmod(rem, 100)
    return f"{h:d}:{m:02d}:{s:02d}.{cs:02d}"


def write_srt_file(segments: Iterable[dict], srt_path: Path) -> None:
    srt_path.parent.mkdir(parents=True, exist_ok=True)
    lines: list[str] = []
    for idx, seg in enumerate(segments, start=1):
        text = (seg.get("text") or "").strip()
        if not text:
            continue
        lines.append(
            f"{idx}\n{_fmt_srt_time(seg['start'])} --> {_fmt_srt_time(seg['end'])}\n{text}\n"
        )
    srt_path.write_text("\n".join(lines), encoding="utf-8")


def write_styled_ass_file(
    segments: Iterable[dict],
    ass_path: Path,
    aspect_ratio: str,
    caption_style: str,
    highlight_keywords: bool,
    keywords: set[str],
) -> None:
    width, height = ASPECT_DIMENSIONS.get(aspect_ratio, (1080, 1920))
    style = CAPTION_STYLES.get(caption_style, CAPTION_STYLES["kinetic_violet"])
    fontsize = int(style["fontsize"] * (width / 1080.0))
    margin_v = int(height * 0.16)

    header = f"""[Script Info]
ScriptType: v4.00+
PlayResX: {width}
PlayResY: {height}
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,{style['font']},{fontsize},{style['primary']},{style['highlight']},{style['outline']},{style['back']},-1,0,0,0,100,100,0,0,1,4,2,2,60,60,{margin_v},1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    events: list[str] = []
    hl_color = style["highlight"]
    base_color = style["primary"]

    for seg in segments:
        raw_text = (seg.get("text") or "").strip()
        if not raw_text:
            continue
        start_str = _fmt_ass_time(seg["start"])
        end_str = _fmt_ass_time(seg["end"])

        words = raw_text.split()
        styled_words: list[str] = []
        for w in words:
            clean = re.sub(r"[^a-zA-Z0-9]", "", w).lower()
            is_kw = highlight_keywords and (
                clean in keywords or len(clean) >= 7 or w.isupper() and len(clean) >= 3
            )
            escaped = w.replace("{", "(").replace("}", ")")
            if is_kw:
                styled_words.append(
                    f"{{\\c{hl_color}\\fscx112\\fscy112}}{escaped}{{\\c{base_color}\\fscx100\\fscy100}}"
                )
            else:
                styled_words.append(escaped)

        # Pop-in micro-animation
        line_text = "{\\fad(70,50)}" + " ".join(styled_words)
        events.append(f"Dialogue: 0,{start_str},{end_str},Default,,0,0,0,,{line_text}")

    ass_path.parent.mkdir(parents=True, exist_ok=True)
    ass_path.write_text(header + "\n".join(events) + "\n", encoding="utf-8")


def _escape_ffmpeg_filter_path(path: Path) -> str:
    # Escape drive colon and backslashes for FFmpeg subtitles/ass filter on Windows
    s = str(path.resolve()).replace("\\", "/")
    return s.replace(":", "\\:")


def render_clip(
    source_path: Path,
    output_path: Path,
    ranges: list[tuple[float, float]],
    aspect_ratio: str,
    ass_path: Path | None,
    has_audio: bool,
    quality: str = "balanced",
) -> tuple[bool, str]:
    ffmpeg_bin = resolve_ffmpeg_bin()
    if not ffmpeg_bin:
        return False, "FFmpeg executable not found."

    output_path.parent.mkdir(parents=True, exist_ok=True)
    target_w, target_h = ASPECT_DIMENSIONS.get(aspect_ratio, (1080, 1920))
    preset_map = {"fast": "ultrafast", "balanced": "veryfast", "high": "medium"}
    crf_map = {"fast": "26", "balanced": "23", "high": "19"}
    preset = preset_map.get(quality, "veryfast")
    crf = crf_map.get(quality, "23")

    crop_scale = (
        f"scale={target_w}:{target_h}:force_original_aspect_ratio=increase,"
        f"crop={target_w}:{target_h},setsar=1"
    )
    ass_filter = ""
    if ass_path and ass_path.exists():
        escaped = _escape_ffmpeg_filter_path(ass_path)
        ass_filter = f",ass='{escaped}'"

    # Single contiguous range vs multi-range concatenation (from pause removal)
    if len(ranges) == 1:
        start_s, end_s = ranges[0]
        dur = max(0.5, end_s - start_s)
        vf = f"{crop_scale}{ass_filter}"
        cmd = [
            ffmpeg_bin,
            "-y",
            "-ss",
            f"{start_s:.3f}",
            "-t",
            f"{dur:.3f}",
            "-i",
            str(source_path),
            "-vf",
            vf,
            "-c:v",
            "libx264",
            "-preset",
            preset,
            "-crf",
            crf,
            "-pix_fmt",
            "yuv420p",
            "-movflags",
            "+faststart",
        ]
        if has_audio:
            cmd.extend(["-c:a", "aac", "-b:a", "128k"])
        else:
            cmd.append("-an")
        cmd.append(str(output_path))
    else:
        filter_parts: list[str] = []
        concat_inputs: list[str] = []
        for idx, (r_start, r_end) in enumerate(ranges):
            filter_parts.append(
                f"[0:v]trim=start={r_start:.3f}:end={r_end:.3f},setpts=PTS-STARTPTS[v{idx}]"
            )
            if has_audio:
                filter_parts.append(
                    f"[0:a]atrim=start={r_start:.3f}:end={r_end:.3f},asetpts=PTS-STARTPTS[a{idx}]"
                )
                concat_inputs.append(f"[v{idx}][a{idx}]")
            else:
                concat_inputs.append(f"[v{idx}]")

        n = len(ranges)
        if has_audio:
            filter_parts.append(
                f"{''.join(concat_inputs)}concat=n={n}:v=1:a=1[vcat][acat]"
            )
        else:
            filter_parts.append(
                f"{''.join(concat_inputs)}concat=n={n}:v=1:a=0[vcat]"
            )
        filter_parts.append(f"[vcat]{crop_scale}{ass_filter}[vout]")

        cmd = [
            ffmpeg_bin,
            "-y",
            "-i",
            str(source_path),
            "-filter_complex",
            ";".join(filter_parts),
            "-map",
            "[vout]",
        ]
        if has_audio:
            cmd.extend(["-map", "[acat]", "-c:a", "aac", "-b:a", "128k"])
        cmd.extend(
            [
                "-c:v",
                "libx264",
                "-preset",
                preset,
                "-crf",
                crf,
                "-pix_fmt",
                "yuv420p",
                "-movflags",
                "+faststart",
                str(output_path),
            ]
        )

    proc = subprocess.run(cmd, capture_output=True, text=True, timeout=300, check=False)
    if proc.returncode != 0 or not output_path.exists():
        err_tail = (proc.stderr or "")[-500:]
        return False, f"FFmpeg render error: {err_tail}"
    return True, ""
