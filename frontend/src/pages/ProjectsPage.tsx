import { Download, FolderKanban, Plus, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { GlassCard } from "../components/GlassCard";
import { Modal } from "../components/Modal";
import { ProjectCard } from "../components/ProjectCard";
import { useToast } from "../components/ToastProvider";
import { api, formatDuration } from "../services/api";
import type { ClipItem, ProjectItem } from "../types/veyro";

export function ProjectsPage() {
  const { pushToast } = useToast();
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [deleteTarget, setDeleteTarget] = useState<ProjectItem | null>(null);
  const [downloadTarget, setDownloadTarget] = useState<{
    project: ProjectItem;
    clips: ClipItem[];
  } | null>(null);

  const loadProjects = async () => {
    try {
      const res = await api.listProjects();
      setProjects(res.projects);
    } catch (err) {
      pushToast(
        "error",
        "Failed to load projects",
        err instanceof Error ? err.message : undefined
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProjects();
  }, []);

  const filtered = projects.filter((p) => {
    const matchesStatus = statusFilter === "all" || p.status === statusFilter;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      p.title.toLowerCase().includes(q) ||
      (p.instruction || "").toLowerCase().includes(q) ||
      (p.source_filename || "").toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.deleteProject(deleteTarget.id);
      pushToast("success", "Project deleted", deleteTarget.title);
      setDeleteTarget(null);
      loadProjects();
    } catch (err) {
      pushToast(
        "error",
        "Could not delete project",
        err instanceof Error ? err.message : undefined
      );
    }
  };

  const openDownloads = async (proj: ProjectItem) => {
    try {
      const detail = await api.getProject(proj.id);
      setDownloadTarget({ project: detail, clips: detail.clips || [] });
    } catch (err) {
      pushToast(
        "error",
        "Could not fetch clip list",
        err instanceof Error ? err.message : undefined
      );
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8B5CF6]">
            Library
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-[#F8FAFC]">
            My Projects
          </h1>
        </div>
        <Link
          to="/create"
          className="btn-primary inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm"
        >
          <Plus className="h-4 w-4" />
          New Project
        </Link>
      </div>

      {/* Filters */}
      <GlassCard className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search projects by title, prompt, or filename..."
            className="glass-input w-full rounded-xl py-2.5 pl-10 pr-4 text-sm"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {["all", "completed", "processing", "uploaded", "failed"].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium capitalize transition ${
                statusFilter === st
                  ? "bg-[#8B5CF6] text-white shadow-glowViolet"
                  : "bg-white/5 text-slate-300 hover:bg-white/10"
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </GlassCard>

      {/* Grid */}
      {loading ? (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="glass-panel h-72 animate-pulse rounded-2xl opacity-60"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <GlassCard className="flex flex-col items-center justify-center p-14 text-center">
          <FolderKanban className="h-10 w-10 text-slate-400" />
          <h3 className="mt-4 font-display text-lg font-semibold text-[#F8FAFC]">
            {projects.length === 0 ? "No projects yet" : "No matching projects"}
          </h3>
          <p className="mt-1.5 text-sm text-slate-300">
            {projects.length === 0
              ? "Create your first video project to see it stored here."
              : "Try clearing your search or status filter."}
          </p>
        </GlassCard>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((p) => (
            <div key={p.id} className="flex flex-col gap-2">
              <ProjectCard
                project={p}
                onDelete={(item) => setDeleteTarget(item)}
              />
              {p.clip_count_generated > 0 && (
                <button
                  type="button"
                  onClick={() => openDownloads(p)}
                  className="glass-pill flex items-center justify-center gap-2 rounded-xl py-2 text-xs font-medium text-[#22D3EE] transition hover:border-[#22D3EE]/50"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download Results ({p.clip_count_generated})
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Download Results Modal */}
      <Modal
        open={Boolean(downloadTarget)}
        onClose={() => setDownloadTarget(null)}
        title={`Downloads — ${downloadTarget?.project.title || ""}`}
      >
        {downloadTarget && downloadTarget.clips.length > 0 ? (
          <div className="space-y-2.5">
            {downloadTarget.clips.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/5 p-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-white">
                    Clip {c.clip_index}: {c.title}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {formatDuration(c.duration_sec)} • {c.output_filename}
                  </p>
                </div>
                <a
                  href={c.download_url}
                  download={c.output_filename}
                  className="btn-primary shrink-0 rounded-lg px-3 py-1.5 text-xs"
                >
                  MP4
                </a>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-300">No downloadable clips found.</p>
        )}
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Project"
      >
        <p className="text-sm text-slate-300">
          Delete <span className="font-semibold text-white">{deleteTarget?.title}</span> and all local media files?
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={() => setDeleteTarget(null)}
            className="rounded-xl border border-white/15 px-4 py-2 text-xs font-medium text-slate-200 hover:bg-white/10"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleDelete}
            className="rounded-xl bg-[#EC4899] px-4 py-2 text-xs font-semibold text-white hover:bg-[#DB2777]"
          >
            Delete
          </button>
        </div>
      </Modal>
    </div>
  );
}
