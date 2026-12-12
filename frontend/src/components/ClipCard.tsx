import { Download, FileText, Sparkles } from "lucide-react";
import { formatBytes, formatDuration } from "../services/api";
import type { AspectRatio, ClipItem } from "../types/veyro";
import { GlassCard } from "./GlassCard";

interface ClipCardProps {
  clip: ClipItem;
  aspectRatio: AspectRatio;
}

export function ClipCard({ clip, aspectRatio }: ClipCardProps) {
  const aspectClass =
    aspectRatio === "9:16"
      ? "aspect-[9/16]"
      : aspectRatio === "1:1"
      ? "aspect-square"
      : aspectRatio === "4:5"
      ? "aspect-[4/5]"
      : "aspect-video";

  return (
    <GlassCard className="flex flex-col p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#8B5CF6]/20 px-2.5 py-1 text-xs font-semibold text-[#C4B5FD] ring-1 ring-[#8B5CF6]/40">
          <Sparkles className="h-3 w-3" />
          Clip {clip.clip_index}
        </span>
        <span className="text-xs text-slate-400">
          {formatDuration(clip.duration_sec)} • {formatBytes(clip.file_size_bytes)}
        </span>
      </div>

      <div
        className={`relative mx-auto w-full max-w-[280px] overflow-hidden rounded-xl border border-white/10 bg-[#0A0D1A] ${aspectClass}`}
      >
        <video
          crossOrigin="use-credentials"
          controls
          preload="metadata"
          poster={clip.thumbnail_url || undefined}
          src={clip.preview_url}
          className="h-full w-full object-contain"
        />
      </div>

      <div className="mt-4 flex-1">
        <h4 className="line-clamp-1 font-display text-sm font-semibold text-[#F8FAFC]">
          {clip.title}
        </h4>
        <p className="mt-1 line-clamp-2 text-xs text-slate-300">
          {clip.transcript_excerpt || "Rendered clip preview ready for export."}
        </p>
        <p className="mt-2 text-[11px] text-slate-400">
          Source window: {formatDuration(clip.start_sec)} – {formatDuration(clip.end_sec)}
        </p>
      </div>

      <div className="mt-4 flex items-center gap-2">
        <a
          href={clip.download_url}
          download={clip.output_filename}
          className="btn-primary flex flex-1 items-center justify-center gap-2 rounded-xl px-3.5 py-2.5 text-xs"
        >
          <Download className="h-3.5 w-3.5" />
          Download MP4
        </a>
        {clip.srt_url && (
          <a
            href={clip.srt_url}
            download
            title="Download SRT Subtitles"
            className="flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-xs font-medium text-slate-200 transition hover:bg-white/10"
          >
            <FileText className="h-3.5 w-3.5 text-[#22D3EE]" />
            SRT
          </a>
        )}
      </div>
    </GlassCard>
  );
}
