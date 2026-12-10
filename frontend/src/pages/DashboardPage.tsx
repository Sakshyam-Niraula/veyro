import {
  Activity,
  CheckCircle2,
  Clapperboard,
  FolderKanban,
  Plus,
  Sparkles,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { GlassCard } from "../components/GlassCard";
import { Modal } from "../components/Modal";
import { ProjectCard } from "../components/ProjectCard";
import { useToast } from "../components/ToastProvider";
import { api } from "../services/api";
import type { ProjectItem, ProjectStats } from "../types/veyro";

export function DashboardPage() {
  const navigate = useNavigate();
  const { pushToast } = useToast();
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [stats, setStats] = useState<ProjectStats>({
    total: 0,
    processing: 0,
    completed: 0,
    failed: 0,
    total_clips: 0,
  });
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<ProjectItem | null>(null);

  const loadData = async () => {
    try {
      const res = await api.listProjects();
      setProjects(res.projects);
      setStats(res.stats);
    } catch (err) {
      pushToast(
        "error",
        "Could not load dashboard",
        err instanceof Error ? err.message : "Check local backend connection."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Poll automatically when any project is queued or processing
  useEffect(() => {
    if (stats.processing === 0) return;
    const t = setInterval(loadData, 3000);
    return () => clearInterval(t);
  }, [stats.processing]);

  const processingProjects = projects.filter(
    (p) => p.status === "queued" || p.status === "processing"
  );
  const completedProjects = projects.filter((p) => p.status === "completed");
  const recentProjects = projects.slice(0, 6);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.deleteProject(deleteTarget.id);
      pushToast("success", "Project deleted", deleteTarget.title);
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      pushToast(
        "error",
        "Delete failed",
        err instanceof Error ? err.message : "Try again."
      );
    }
  };

  return (
    <div className="space-y-10">
      {/* Welcome Banner */}
      <GlassCard className="flex flex-col items-start justify-between gap-6 p-6 sm:flex-row sm:items-center sm:p-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#22D3EE]">
            Creative Command Center
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-[#F8FAFC]">
            Welcome back to VEYRO Studio
          </h1>
          <p className="mt-1.5 text-sm text-slate-300">
            Track active video renders, reopen recent edits, or start a new short-form project.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate("/create")}
          className="btn-primary inline-flex shrink-0 items-center gap-2 rounded-full px-6 py-3 text-sm"
        >
          <Plus className="h-4 w-4" />
          Create New Project
        </button>
      </GlassCard>

      {/* Usage Statistics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: "Total Projects",
            value: stats.total,
            icon: FolderKanban,
            color: "text-[#8B5CF6]",
          },
          {
            label: "Processing Now",
            value: stats.processing,
            icon: Activity,
            color: "text-[#22D3EE]",
          },
          {
            label: "Completed",
            value: stats.completed,
            icon: CheckCircle2,
            color: "text-emerald-400",
          },
          {
            label: "Generated Clips",
            value: stats.total_clips,
            icon: Clapperboard,
            color: "text-[#EC4899]",
          },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <GlassCard key={stat.label} className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-400">
                  {stat.label}
                </span>
                <Icon className={`h-4 w-4 ${stat.color}`} />
              </div>
              <p className="mt-3 font-display text-3xl font-bold text-[#F8FAFC]">
                {loading ? "—" : stat.value}
              </p>
            </GlassCard>
          );
        })}
      </div>

      {/* Active Processing Section */}
      {processingProjects.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-xl font-semibold text-[#F8FAFC]">
            Processing Queue
          </h2>
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {processingProjects.map((p) => (
              <ProjectCard key={p.id} project={p} />
            ))}
          </div>
        </section>
      )}

      {/* Recent Projects */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold text-[#F8FAFC]">
            Recent Projects
          </h2>
          <Link
            to="/projects"
            className="text-xs font-medium text-[#22D3EE] hover:underline"
          >
            View all projects →
          </Link>
        </div>

        {loading ? (
          <div className="grid gap-5 md:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="glass-panel h-72 animate-pulse rounded-2xl opacity-60"
              />
            ))}
          </div>
        ) : recentProjects.length === 0 ? (
          <GlassCard className="flex flex-col items-center justify-center p-12 text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#8B5CF6]/20 text-[#C4B5FD]">
              <Sparkles className="h-7 w-7" />
            </div>
            <h3 className="font-display text-lg font-semibold text-[#F8FAFC]">
              Your studio canvas is ready
            </h3>
            <p className="mt-1.5 max-w-md text-sm text-slate-300">
              Upload your first long video to automatically transcribe speech, select highlights, and export vertical Reels.
            </p>
            <Link
              to="/create"
              className="btn-primary mt-6 inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm"
            >
              <Plus className="h-4 w-4" />
              Start First Project
            </Link>
          </GlassCard>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {recentProjects.map((p) => (
              <ProjectCard
                key={p.id}
                project={p}
                onDelete={(item) => setDeleteTarget(item)}
              />
            ))}
          </div>
        )}
      </section>

      {/* Completed Highlights */}
      {completedProjects.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-xl font-semibold text-[#F8FAFC]">
            Completed Productions
          </h2>
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {completedProjects.slice(0, 3).map((p) => (
              <ProjectCard
                key={p.id}
                project={p}
                onDelete={(item) => setDeleteTarget(item)}
              />
            ))}
          </div>
        </section>
      )}

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Project"
      >
        <p className="text-sm text-slate-300">
          Are you sure you want to delete{" "}
          <span className="font-semibold text-white">{deleteTarget?.title}</span>
          ? This permanently removes the source video and generated clips from local storage.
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
            onClick={handleConfirmDelete}
            className="rounded-xl bg-[#EC4899] px-4 py-2 text-xs font-semibold text-white hover:bg-[#DB2777]"
          >
            Delete Permanently
          </button>
        </div>
      </Modal>
    </div>
  );
}
