export type AspectRatio = "9:16" | "16:9" | "1:1" | "4:5";

export type CaptionStyle =
  | "kinetic_violet"
  | "cyber_cyan"
  | "neon_pink"
  | "clean_minimal"
  | "bold_editorial";

export type ProjectStatus =
  | "created"
  | "uploaded"
  | "queued"
  | "processing"
  | "completed"
  | "failed";

export interface TranscriptSegment {
  start: number;
  end: number;
  text: string;
}

export interface ClipItem {
  id: string;
  project_id: string;
  clip_index: number;
  title: string;
  start_sec: number;
  end_sec: number;
  duration_sec: number;
  transcript_excerpt: string;
  highlight_score: number;
  output_filename: string;
  file_size_bytes: number;
  preview_url: string;
  download_url: string;
  srt_url: string | null;
  thumbnail_url: string | null;
  created_at: string;
}

export interface ProjectItem {
  id: string;
  title: string;
  instruction: string;
  status: ProjectStatus;
  progress: number;
  stage: string;
  error_message: string | null;
  source_filename: string | null;
  source_size_bytes: number;
  source_duration_sec: number;
  source_width: number;
  source_height: number;
  source_url: string | null;
  thumbnail_url: string | null;
  aspect_ratio: AspectRatio;
  caption_style: CaptionStyle;
  language: string;
  clip_count: number;
  remove_pauses: boolean;
  highlight_keywords: boolean;
  processing_mode: string | null;
  clip_count_generated: number;
  clips?: ClipItem[];
  transcript?: TranscriptSegment[];
  created_at: string;
  updated_at: string;
}

export interface ProjectStats {
  total: number;
  processing: number;
  completed: number;
  failed: number;
  total_clips: number;
}

export interface AppSettings {
  default_caption_style: CaptionStyle;
  default_aspect_ratio: AspectRatio;
  default_language: string;
  default_clip_count: number;
  whisper_model_size: "tiny" | "base" | "small";
  auto_remove_pauses: boolean;
  highlight_keywords: boolean;
  export_quality: "fast" | "balanced" | "high";
}

export interface HealthInfo {
  status: string;
  service: string;
  database: string;
  project_count: number;
  ffmpeg: {
    available: boolean;
    ffmpeg_path: string | null;
    ffprobe_path: string | null;
  };
  whisper: {
    installed: boolean;
    package?: string;
    reason?: string;
  };
  max_upload_mb: number;
  storage_dir: string;
}

export const CAPTION_STYLE_META: Record<
  CaptionStyle,
  {
    label: string;
    description: string;
    accent: string;
    previewBg: string;
  }
> = {
  kinetic_violet: {
    label: "Kinetic Violet",
    description: "Bold crisp white text with glowing Electric Violet keyword pops.",
    accent: "#8B5CF6",
    previewBg: "from-[#8B5CF6]/30 to-[#171B36]/90",
  },
  cyber_cyan: {
    label: "Cyber Cyan",
    description: "High-contrast futuristic captions with Cyber Cyan emphasis.",
    accent: "#22D3EE",
    previewBg: "from-[#22D3EE]/30 to-[#171B36]/90",
  },
  neon_pink: {
    label: "Neon Pink",
    description: "Creator-first Reels captions with Neon Pink punch words.",
    accent: "#EC4899",
    previewBg: "from-[#EC4899]/30 to-[#171B36]/90",
  },
  clean_minimal: {
    label: "Clean Minimal",
    description: "Subtle translucent backing with refined compact typography.",
    accent: "#F8FAFC",
    previewBg: "from-slate-400/20 to-[#171B36]/90",
  },
  bold_editorial: {
    label: "Bold Editorial",
    description: "Oversized documentary-style subtitles built for retention.",
    accent: "#A78BFA",
    previewBg: "from-[#8B5CF6]/25 via-[#EC4899]/15 to-[#101426]/95",
  },
};
