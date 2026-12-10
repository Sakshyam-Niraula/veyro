from dataclasses import dataclass, field
from pathlib import Path
from typing import Optional


@dataclass
class CaptionSegment:
    start: float
    end: float
    text: str


@dataclass
class TranscriptionResult:
    segments: list[CaptionSegment] = field(default_factory=list)
    language: str = "en"
    engine: str = "unavailable"
    warning: Optional[str] = None


def check_whisper_installed() -> dict:
    try:
        import faster_whisper  # noqa: F401

        return {"installed": True, "package": "faster-whisper"}
    except Exception as exc:
        return {"installed": False, "reason": str(exc)}


def _chunk_words_into_captions(words: list, max_words: int = 5) -> list[CaptionSegment]:
    chunks: list[CaptionSegment] = []
    buf: list = []
    for w in words:
        text = (getattr(w, "word", "") or "").strip()
        if not text:
            continue
        buf.append(w)
        if len(buf) >= max_words or text.endswith((".", "!", "?", ",")):
            chunks.append(
                CaptionSegment(
                    start=float(buf[0].start),
                    end=max(float(buf[-1].end), float(buf[0].start) + 0.25),
                    text=" ".join((getattr(x, "word", "") or "").strip() for x in buf),
                )
            )
            buf = []
    if buf:
        chunks.append(
            CaptionSegment(
                start=float(buf[0].start),
                end=max(float(buf[-1].end), float(buf[0].start) + 0.25),
                text=" ".join((getattr(x, "word", "") or "").strip() for x in buf),
            )
        )
    return chunks


def transcribe_audio(
    wav_path: Path,
    language: str = "auto",
    model_size: str = "tiny",
) -> TranscriptionResult:
    try:
        from faster_whisper import WhisperModel
    except ImportError:
        return TranscriptionResult(
            segments=[],
            language=language,
            engine="unavailable",
            warning="faster-whisper is not installed. Rendered clips without speech transcription.",
        )

    try:
        model = WhisperModel(model_size, device="cpu", compute_type="int8")
        lang_arg = None if not language or language == "auto" else language
        raw_segments, info = model.transcribe(
            str(wav_path),
            language=lang_arg,
            beam_size=1,
            vad_filter=True,
            word_timestamps=True,
        )
        captions: list[CaptionSegment] = []
        for seg in raw_segments:
            words = getattr(seg, "words", None) or []
            if words:
                captions.extend(_chunk_words_into_captions(words, max_words=5))
            else:
                text = (seg.text or "").strip()
                if text:
                    captions.append(
                        CaptionSegment(
                            start=float(seg.start),
                            end=max(float(seg.end), float(seg.start) + 0.3),
                            text=text,
                        )
                    )
        detected_lang = getattr(info, "language", None) or (
            language if language != "auto" else "en"
        )
        return TranscriptionResult(
            segments=captions,
            language=detected_lang,
            engine=f"faster-whisper ({model_size})",
            warning=None,
        )
    except Exception as exc:
        return TranscriptionResult(
            segments=[],
            language=language,
            engine="unavailable",
            warning=(
                f"Local transcription unavailable ({type(exc).__name__}: {exc}). "
                "Ensure the faster-whisper model is downloaded or cached locally."
            ),
        )
