from dataclasses import dataclass
import re

from services.transcription_service import CaptionSegment

STOPWORDS = {
    "the", "and", "for", "that", "this", "with", "from", "into", "your", "have",
    "make", "turn", "into", "short", "video", "videos", "clips", "clip", "add",
    "captions", "animated", "highlight", "words", "remove", "pauses", "format",
    "instagram", "reels", "tiktok", "youtube", "shorts", "about", "what", "when",
    "where", "which", "will", "they", "them", "been", "were", "just", "like",
}


@dataclass
class HighlightCandidate:
    clip_index: int
    title: str
    start_sec: float
    end_sec: float
    score: float
    excerpt: str


def extract_instruction_keywords(instruction: str) -> set[str]:
    tokens = re.findall(r"[a-zA-Z0-9]{3,}", (instruction or "").lower())
    return {t for t in tokens if t not in STOPWORDS}


def select_highlights(
    segments: list[CaptionSegment],
    total_duration_sec: float,
    clip_count: int,
    instruction: str,
) -> tuple[list[HighlightCandidate], str]:
    """
    Modular highlight selector.
    - Uses transcript-based scoring when speech segments exist.
    - Falls back cleanly to proportional timeline segmentation otherwise.
    """
    total_dur = max(1.0, float(total_duration_sec or 1.0))
    count = max(1, min(int(clip_count), 10))
    keywords = extract_instruction_keywords(instruction)

    if segments and total_dur >= 6.0:
        target_len = min(36.0, max(12.0, total_dur / max(count, 1.5)))
        windows: list[HighlightCandidate] = []
        n = len(segments)
        i = 0
        while i < n:
            start_t = segments[i].start
            end_t = segments[i].end
            texts = [segments[i].text]
            j = i + 1
            while j < n and (segments[j].end - start_t) <= target_len:
                end_t = segments[j].end
                texts.append(segments[j].text)
                j += 1

            combined = " ".join(texts).strip()
            dur = max(1.0, end_t - start_t)
            if dur >= 4.0 or total_dur < 10.0:
                score = _score_window(combined, dur, target_len, keywords)
                title = _build_title(combined, len(windows) + 1)
                windows.append(
                    HighlightCandidate(
                        clip_index=0,
                        title=title,
                        start_sec=max(0.0, start_t - 0.15),
                        end_sec=min(total_dur, end_t + 0.25),
                        score=score,
                        excerpt=combined[:240],
                    )
                )
            i = max(i + 1, j - 1) if j > i + 1 else i + 1

        # Greedy non-overlapping top-k selection
        windows.sort(key=lambda w: w.score, reverse=True)
        chosen: list[HighlightCandidate] = []
        for cand in windows:
            if len(chosen) >= count:
                break
            overlaps = any(
                not (cand.end_sec <= c.start_sec + 1.0 or cand.start_sec >= c.end_sec - 1.0)
                for c in chosen
            )
            if not overlaps:
                chosen.append(cand)

        if chosen:
            chosen.sort(key=lambda c: c.start_sec)
            for idx, item in enumerate(chosen, start=1):
                item.clip_index = idx
            return chosen, "transcript-scored"

    # Honest timeline fallback when no transcript is available
    usable = max(1.0, total_dur)
    actual_count = 1 if usable < 4.0 else min(count, max(1, int(usable // 3) or 1))
    seg_len = min(35.0, usable / actual_count)
    stride = usable / actual_count
    fallback: list[HighlightCandidate] = []
    for idx in range(actual_count):
        s = round(idx * stride, 2)
        e = round(min(usable, s + seg_len), 2)
        if e - s < 0.8:
            continue
        fallback.append(
            HighlightCandidate(
                clip_index=idx + 1,
                title=f"Highlight Segment {idx + 1}",
                start_sec=s,
                end_sec=e,
                score=0.5,
                excerpt="Selected via timeline segmentation (no speech transcript available).",
            )
        )
    if not fallback:
        fallback.append(
            HighlightCandidate(
                clip_index=1,
                title="Highlight Segment 1",
                start_sec=0.0,
                end_sec=usable,
                score=0.5,
                excerpt="Full source clip export.",
            )
        )
    return fallback, "timeline-fallback"


def _score_window(text: str, dur: float, target_len: float, keywords: set[str]) -> float:
    lower = text.lower()
    words = re.findall(r"[a-zA-Z0-9']+", lower)
    word_count = len(words)
    kw_hits = sum(1 for w in words if w in keywords)
    cues = sum(
        1
        for cue in ("secret", "mistake", "important", "how to", "why", "best", "never", "always", "first", "key")
        if cue in lower
    )
    has_question = 1.0 if "?" in text else 0.0
    has_number = 1.0 if re.search(r"\d", text) else 0.0
    pace = min(3.5, word_count / max(dur, 1.0))
    length_fit = 1.0 - min(1.0, abs(dur - target_len) / max(target_len, 1.0))
    return round(
        kw_hits * 3.0 + cues * 1.5 + has_question * 1.2 + has_number * 0.8 + pace * 0.9 + length_fit * 2.0,
        3,
    )


def _build_title(text: str, index: int) -> str:
    clean = re.sub(r"\s+", " ", text).strip(" .,!?")
    words = clean.split()[:6]
    if not words:
        return f"Clip {index}"
    snippet = " ".join(words)
    if len(clean.split()) > 6:
        snippet += "..."
    return snippet[:64]
