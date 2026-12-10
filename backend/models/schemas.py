from typing import Literal, Optional
from pydantic import BaseModel, Field

AspectRatio = Literal["9:16", "16:9", "1:1", "4:5"]
CaptionStyle = Literal[
    "kinetic_violet",
    "cyber_cyan",
    "neon_pink",
    "clean_minimal",
    "bold_editorial",
]


class ProjectCreate(BaseModel):
    title: str = Field(default="Untitled Creation", min_length=1, max_length=120)
    instruction: str = Field(default="", max_length=2000)
    aspect_ratio: AspectRatio = "9:16"
    caption_style: CaptionStyle = "kinetic_violet"
    language: str = Field(default="auto", max_length=24)
    clip_count: int = Field(default=3, ge=1, le=10)
    remove_pauses: bool = True
    highlight_keywords: bool = True


class ProjectUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=120)
    instruction: Optional[str] = Field(default=None, max_length=2000)
    aspect_ratio: Optional[AspectRatio] = None
    caption_style: Optional[CaptionStyle] = None
    language: Optional[str] = Field(default=None, max_length=24)
    clip_count: Optional[int] = Field(default=None, ge=1, le=10)
    remove_pauses: Optional[bool] = None
    highlight_keywords: Optional[bool] = None


class ProcessRequest(BaseModel):
    instruction: Optional[str] = Field(default=None, max_length=2000)
    aspect_ratio: Optional[AspectRatio] = None
    caption_style: Optional[CaptionStyle] = None
    language: Optional[str] = Field(default=None, max_length=24)
    clip_count: Optional[int] = Field(default=None, ge=1, le=10)
    remove_pauses: Optional[bool] = None
    highlight_keywords: Optional[bool] = None


class SettingsUpdate(BaseModel):
    default_caption_style: Optional[CaptionStyle] = None
    default_aspect_ratio: Optional[AspectRatio] = None
    default_language: Optional[str] = Field(default=None, max_length=24)
    default_clip_count: Optional[int] = Field(default=None, ge=1, le=10)
    whisper_model_size: Optional[Literal["tiny", "base", "small"]] = None
    auto_remove_pauses: Optional[bool] = None
    highlight_keywords: Optional[bool] = None
    export_quality: Optional[Literal["fast", "balanced", "high"]] = None
