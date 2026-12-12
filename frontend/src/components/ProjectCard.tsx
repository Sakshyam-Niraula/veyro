import { Calendar, Film, FolderOpen, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { formatDuration } from "../services/api";
import type { ProjectItem } from "../types/veyro";
import { GlassCard } from "./GlassCard";

interface ProjectCardProps {
  project: ProjectItem;
  onDelete?: (project: ProjectItem) => void;
}

const STATUS_STYLE: Record<ProjectItem["status"], string> = {
  created: "bg-slate-500/20 text-slate-300 border-slate-400/30",
  uploaded: "bg-[#22D3EE]/15 text-[#22D3EE] border-[#22D3EE]/35",
  queued: "bg-[#8B5CF6]/20 text-[#C4B5FD] border-[#8B5CF6]/40",
  processing: "bg-[#8B5CF6]/25 text-[#E9D5FF] border-[#8B5CF6]/50",
  completed: "bg-emerald-500/15 text-emerald-300 border-emerald-400/35",
  failed: "bg-[#EC4899]/20 text-[#F9A8D4] border-[#EC4899]/40",
};

export function ProjectCard({ project, onDelete }: ProjectCardProps) {
  const created = new Date(project.created_at).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  return (
    <GlassCard hover className="flex flex-col p-4">
      <Link to={`/create/${project.id}`} className="block">
        <div className="relative mb-3.5 aspect-video w-full overflow-hidden rounded-xl border border-white/10 bg-[#0D1020]">
          {project.thumbnail_url ? (
            <img
              crossOrigin="use-credentials"
              src={project.thumbnail_url}
              alt={project.title}
              className="h-full w-full object-cover transition duration-300 hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#8B5CF6]/20 via-[#171B36] to-[#22D3EE]/15">
              <Film className="h-8 w-8 text-slate-400" />
              <span className="mt-1.5 text-[11px] text-slate-400">
                No source uploaded yet
              </span>
            </div>
          )}

          <span
            className={`absolute left-2.5 top-2.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium capitalize backdrop-blur-md ${
              STATUS_STYLE[project.status]
            }`}
          >
            {project.status}
          </span>

          {project.source_duration_sec > 0 && (
            <span className="absolute bottom-2 right-2 rounded-lg bg-black/65 px-2 py-0.5 text-[11px] font-medium text-slate-200 backdrop-blur-sm">
              {formatDuration(project.source_duration_sec)}
            </span>
          )}
        </div>
      </Link>

      <div className="flex-1">
        <div className="flex items-start justify-between gap-2">
          <Link
            to={`/create/${project.id}`}
            className="line-clamp-1 font-display text-base font-semibold text-[#F8FAFC] hover:text-[#22D3EE]"
          >
            {project.title}
          </Link>
        </div>

        <p className="mt-1 line-clamp-2 text-xs text-slate-300">
          {project.instruction || project.stage}
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-400">
          <span className="inline-flex items-center gap-1">
            <Calendar className="h-3 w-3" />
            {created}
          </span>
          <span>{project.aspect_ratio}</span>
          <span>{project.clip_count_generated} clip(s)</span>
        </div>
      </div>

      <div className="mt-4 flex items-center gap-2 border-t border-white/10 pt-3">
        <Link
          to={`/create/${project.id}`}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 text-xs font-medium text-[#F8FAFC] transition hover:bg-white/15"
        >
          <FolderOpen className="h-3.5 w-3.5 text-[#22D3EE]" />
          Open Studio
        </Link>
        {onDelete && (
          <button
            type="button"
            onClick={() => onDelete(project)}
            aria-label={`Delete ${project.title}`}
            className="rounded-xl border border-white/10 bg-white/5 p-2 text-slate-300 transition hover:border-[#EC4899]/50 hover:bg-[#EC4899]/15 hover:text-[#F9A8D4]"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </GlassCard>
  );
}
