import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  Sparkles,
  Wand2,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ClipCard } from "../components/ClipCard";
import { GlassCard } from "../components/GlassCard";
import { ProcessingRing } from "../components/ProcessingRing";
import { useToast } from "../components/ToastProvider";
import { VideoUploader } from "../components/VideoUploader";
import { api, formatDuration } from "../services/api";
import {
  CAPTION_STYLE_META,
  type AspectRatio,
  type CaptionStyle,
  type ProjectItem,
} from "../types/veyro";

const EXAMPLE_PROMPTS = [
  "Turn this podcast into 3 interesting short videos. Add animated captions, highlight important words, remove unnecessary pauses, and format everything for Instagram Reels.",
  "Extract the clearest tutorial tips with clean captions and tight pacing.",
  "Find the strongest hook moments and energetic reactions for YouTube Shorts.",
];

const ASPECT_OPTIONS: { value: AspectRatio; label: string; sub: string }[] = [
  { value: "9:16", label: "9:16 Vertical", sub: "Reels / TikTok / Shorts" },
  { value: "4:5", label: "4:5 Portrait", sub: "Instagram Feed" },
  { value: "1:1", label: "1:1 Square", sub: "LinkedIn / X" },
  { value: "16:9", label: "16:9 Landscape", sub: "YouTube / Wide" },
];

const LANGUAGES = [
  { value: "auto", label: "Auto Detect" },
  { value: "en", label: "English" },
  { value: "es", label: "Spanish" },
  { value: "fr", label: "French" },
  { value: "de", label: "German" },
  { value: "hi", label: "Hindi" },
  { value: "ne", label: "Nepali" },
  { value: "ja", label: "Japanese" },
];

export function CreateWorkspacePage() {
  const { projectId } = useParams<{ projectId?: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { pushToast } = useToast();

  const [project, setProject] = useState<ProjectItem | null>(null);
  const [title, setTitle] = useState("New Reels Project");
  const [instruction, setInstruction] = useState(EXAMPLE_PROMPTS[0]);
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>("9:16");
  const [captionStyle, setCaptionStyle] =
    useState<CaptionStyle>("kinetic_violet");
  const [language, setLanguage] = useState("auto");
  const [clipCount, setClipCount] = useState(3);
  const [removePauses, setRemovePauses] = useState(true);
  const [highlightKeywords, setHighlightKeywords] = useState(true);

  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [startingProcess, setStartingProcess] = useState(false);
  const [maxUploadMb, setMaxUploadMb] = useState(500);
  const [showTranscript, setShowTranscript] = useState(false);

  // Load saved defaults or existing project
  useEffect(() => {
    api
      .getHealth()
      .then((h) => setMaxUploadMb(h.max_upload_mb || 500))
      .catch(() => {});

    if (projectId) {
      api
        .getProject(projectId)
        .then((p) => {
          setProject(p);
          setTitle(p.title);
          setInstruction(p.instruction || EXAMPLE_PROMPTS[0]);
          setAspectRatio(p.aspect_ratio);
          setCaptionStyle(p.caption_style);
          setLanguage(p.language);
          setClipCount(p.clip_count);
          setRemovePauses(p.remove_pauses);
          setHighlightKeywords(p.highlight_keywords);
        })
        .catch((err) => {
          pushToast(
            "error",
            "Project not found",
            err instanceof Error ? err.message : undefined
          );
          navigate("/create", { replace: true });
        });
    } else {
      setProject(null);
      api
        .getSettings()
        .then((s) => {
          const qsStyle = searchParams.get("style") as CaptionStyle | null;
          const qsAspect = searchParams.get("aspect") as AspectRatio | null;
          setCaptionStyle(
            qsStyle && qsStyle in CAPTION_STYLE_META
              ? qsStyle
              : s.default_caption_style
          );
          setAspectRatio(
            qsAspect && ["9:16", "16:9", "1:1", "4:5"].includes(qsAspect)
              ? qsAspect
              : s.default_aspect_ratio
          );
          setLanguage(s.default_language);
          setClipCount(s.default_clip_count);
          setRemovePauses(s.auto_remove_pauses);
          setHighlightKeywords(s.highlight_keywords);
        })
        .catch(() => {});
    }
  }, [projectId]);

  // Poll status while queued or processing
  useEffect(() => {
    if (
      !project ||
      (project.status !== "queued" && project.status !== "processing")
    ) {
      return;
    }

    const timer = setInterval(async () => {
      try {
        const st = await api.getProjectStatus(project.id);
        setProject((prev) =>
          prev
            ? {
                ...prev,
                status: st.status,
                progress: st.progress,
                stage: st.stage,
                error_message: st.error_message,
                processing_mode: st.processing_mode,
              }
            : prev
        );
        if (st.status === "completed" || st.status === "failed") {
          const full = await api.getProject(project.id);
          setProject(full);
          if (st.status === "completed") {
            pushToast(
              "success",
              "Clips ready!",
              `Generated ${full.clips?.length || 0} clip(s).`
            );
          } else {
            pushToast(
              "error",
              "Processing failed",
              st.error_message || "See details below."
            );
          }
        }
      } catch {
        // ignore transient poll errors
      }
    }, 1800);

    return () => clearInterval(timer);
  }, [project?.id, project?.status]);

  const ensureProjectRecord = async (): Promise<ProjectItem> => {
    if (project) {
      return api.updateProject(project.id, {
        title: title.trim() || "Untitled Creation",
        instruction,
        aspect_ratio: aspectRatio,
        caption_style: captionStyle,
        language,
        clip_count: clipCount,
        remove_pauses: removePauses,
        highlight_keywords: highlightKeywords,
      });
    }
    const created = await api.createProject({
      title: title.trim() || "Untitled Creation",
      instruction,
      aspect_ratio: aspectRatio,
      caption_style: captionStyle,
      language,
      clip_count: clipCount,
      remove_pauses: removePauses,
      highlight_keywords: highlightKeywords,
    });
    return created;
  };

  const handleUpload = async (file: File) => {
    setUploading(true);
    setUploadProgress(0);
    try {
      const targetTitle =
        title === "New Reels Project"
          ? file.name.replace(/\.[^.]+$/, "")
          : title;
      if (title === "New Reels Project") {
        setTitle(targetTitle);
      }

      const activeProj = project
        ? project
        : await api.createProject({
            title: targetTitle || "Untitled Creation",
            instruction,
            aspect_ratio: aspectRatio,
            caption_style: captionStyle,
            language,
            clip_count: clipCount,
            remove_pauses: removePauses,
            highlight_keywords: highlightKeywords,
          });

      const updated = await api.uploadVideo(activeProj.id, file, (pct) =>
        setUploadProgress(pct)
      );
      setProject(updated);
      pushToast("success", "Video uploaded", updated.source_filename || file.name);
      if (!projectId) {
        navigate(`/create/${updated.id}`, { replace: true });
      }
    } catch (err) {
      pushToast(
        "error",
        "Upload failed",
        err instanceof Error ? err.message : "Could not upload file."
      );
    } finally {
      setUploading(false);
    }
  };

  const handleGenerate = async () => {
    if (!project?.source_url) {
      pushToast("error", "Upload a video first", "Drop a video into the studio uploader.");
      return;
    }
    setStartingProcess(true);
    try {
      const saved = await ensureProjectRecord();
      const started = await api.processProject(saved.id, {
        instruction,
        aspect_ratio: aspectRatio,
        caption_style: captionStyle,
        language,
        clip_count: clipCount,
        remove_pauses: removePauses,
        highlight_keywords: highlightKeywords,
      });
      setProject(started);
      pushToast("info", "Processing started", "Running local transcription & clip rendering.");
    } catch (err) {
      pushToast(
        "error",
        "Could not start processing",
        err instanceof Error ? err.message : "Try again."
      );
    } finally {
      setStartingProcess(false);
    }
  };

  const isBusy =
    project?.status === "queued" || project?.status === "processing";

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#22D3EE]">
            Create Workspace
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-[#F8FAFC]">
            AI Video Clipping Studio
          </h1>
        </div>
        {project && (
          <span className="glass-pill rounded-full px-4 py-1.5 text-xs text-slate-300">
            Project ID: <span className="font-mono text-[#22D3EE]">{project.id}</span>
          </span>
        )}
      </div>

      {/* Main Two-Column Studio Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Upload + Source Video Preview */}
        <div className="space-y-6 lg:col-span-5">
          <GlassCard className="space-y-4 p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
                1. Source Video
              </h2>
              {project && project.source_duration_sec > 0 && (
                <span className="text-xs text-[#22D3EE]">
                  {formatDuration(project.source_duration_sec)} •{" "}
                  {project.source_width}×{project.source_height}
                </span>
              )}
            </div>

            <VideoUploader
              onFileSelected={handleUpload}
              uploading={uploading}
              uploadProgress={uploadProgress}
              currentFilename={project?.source_filename}
              currentSizeBytes={project?.source_size_bytes}
              maxUploadMb={maxUploadMb}
              disabled={isBusy}
            />

            {project?.source_url && (
              <div className="overflow-hidden rounded-xl border border-white/10 bg-[#090C18]">
                <video
                  crossOrigin="use-credentials"
                  controls
                  preload="metadata"
                  poster={project.thumbnail_url || undefined}
                  src={project.source_url}
                  className="aspect-video w-full object-contain"
                />
              </div>
            )}
          </GlassCard>

          {/* Live Caption Style Preview Card */}
          <GlassCard className="p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Caption Preview
            </p>
            <div
              className={`mt-3 flex h-28 items-center justify-center rounded-xl border border-white/10 bg-gradient-to-br p-4 text-center ${CAPTION_STYLE_META[captionStyle].previewBg}`}
            >
              <p className="font-display text-lg font-bold text-white drop-shadow">
                Turn raw ideas into{" "}
                <span style={{ color: CAPTION_STYLE_META[captionStyle].accent }}>
                  viral
                </span>{" "}
                clips
              </p>
            </div>
            <p className="mt-2.5 text-xs text-slate-300">
              {CAPTION_STYLE_META[captionStyle].description}
            </p>
          </GlassCard>
        </div>

        {/* Right: Creative Direction & Controls */}
        <div className="space-y-6 lg:col-span-7">
          <GlassCard className="space-y-5 p-6">
            <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
              2. Creative Direction & Export Settings
            </h2>

            <div>
              <label
                htmlFor="project-title"
                className="mb-1.5 block text-xs font-medium text-slate-300"
              >
                Project Title
              </label>
              <input
                id="project-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                disabled={isBusy}
                placeholder="e.g. Founder Podcast Episode 12"
                className="glass-input w-full rounded-xl px-4 py-2.5 text-sm"
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="instruction"
                  className="text-xs font-medium text-slate-300"
                >
                  Describe what you want
                </label>
                <button
                  type="button"
                  onClick={() => setInstruction(EXAMPLE_PROMPTS[0])}
                  disabled={isBusy}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[#22D3EE] hover:underline"
                >
                  <Wand2 className="h-3 w-3" />
                  Use Podcast Reels prompt
                </button>
              </div>
              <textarea
                id="instruction"
                rows={3}
                value={instruction}
                onChange={(e) => setInstruction(e.target.value)}
                disabled={isBusy}
                placeholder="Describe the clips, tone, keywords to focus on, and target platform..."
                className="glass-input w-full rounded-xl px-4 py-3 text-sm leading-relaxed"
              />
            </div>

            {/* Aspect Ratio Selector */}
            <div>
              <span className="mb-2 block text-xs font-medium text-slate-300">
                Aspect Ratio
              </span>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {ASPECT_OPTIONS.map((opt) => {
                  const active = aspectRatio === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      disabled={isBusy}
                      onClick={() => setAspectRatio(opt.value)}
                      className={`rounded-xl border p-3 text-left transition ${
                        active
                          ? "border-[#22D3EE] bg-[#22D3EE]/15 shadow-glowCyan"
                          : "border-white/10 bg-white/5 hover:border-white/25"
                      }`}
                    >
                      <p className="font-display text-sm font-semibold text-white">
                        {opt.label}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        {opt.sub}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Caption Style Selector */}
            <div>
              <span className="mb-2 block text-xs font-medium text-slate-300">
                Caption Style
              </span>
              <div className="flex flex-wrap gap-2">
                {(Object.keys(CAPTION_STYLE_META) as CaptionStyle[]).map(
                  (key) => {
                    const meta = CAPTION_STYLE_META[key];
                    const active = captionStyle === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        disabled={isBusy}
                        onClick={() => setCaptionStyle(key)}
                        className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-medium transition ${
                          active
                            ? "border-[#8B5CF6] bg-[#8B5CF6]/25 text-white shadow-glowViolet"
                            : "border-white/10 bg-white/5 text-slate-300 hover:border-white/25"
                        }`}
                      >
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: meta.accent }}
                        />
                        {meta.label}
                      </button>
                    );
                  }
                )}
              </div>
            </div>

            {/* Language + Clip Count */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="language-select"
                  className="mb-1.5 block text-xs font-medium text-slate-300"
                >
                  Spoken Language
                </label>
                <select
                  id="language-select"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  disabled={isBusy}
                  className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                >
                  {LANGUAGES.map((l) => (
                    <option key={l.value} value={l.value} className="bg-[#171B36]">
                      {l.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="clip-count-select"
                  className="mb-1.5 block text-xs font-medium text-slate-300"
                >
                  Number of Clips ({clipCount})
                </label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      disabled={isBusy}
                      onClick={() => setClipCount(n)}
                      className={`flex-1 rounded-xl border py-2.5 font-display text-sm font-semibold transition ${
                        clipCount === n
                          ? "border-[#EC4899] bg-[#EC4899]/20 text-white shadow-glowPink"
                          : "border-white/10 bg-white/5 text-slate-300 hover:border-white/25"
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Smart Toggles */}
            <div className="flex flex-wrap gap-4 pt-1">
              <label className="flex cursor-pointer items-center gap-2.5 text-xs text-slate-200">
                <input
                  type="checkbox"
                  checked={removePauses}
                  onChange={(e) => setRemovePauses(e.target.checked)}
                  disabled={isBusy}
                  className="h-4 w-4 rounded accent-[#8B5CF6]"
                />
                Remove unnecessary silent pauses
              </label>

              <label className="flex cursor-pointer items-center gap-2.5 text-xs text-slate-200">
                <input
                  type="checkbox"
                  checked={highlightKeywords}
                  onChange={(e) => setHighlightKeywords(e.target.checked)}
                  disabled={isBusy}
                  className="h-4 w-4 rounded accent-[#22D3EE]"
                />
                Highlight important words in captions
              </label>
            </div>

            {/* Generate CTA */}
            <div className="pt-2">
              <button
                type="button"
                disabled={isBusy || uploading || startingProcess || !project?.source_url}
                onClick={handleGenerate}
                className="btn-primary flex w-full items-center justify-center gap-2.5 rounded-2xl py-3.5 text-sm"
              >
                <Sparkles className="h-4 w-4" />
                {isBusy
                  ? "Generating Clips Locally..."
                  : startingProcess
                  ? "Starting Pipeline..."
                  : project?.status === "completed"
                  ? "Regenerate Clips with Updated Settings"
                  : "Generate Short Clips"}
              </button>
            </div>
          </GlassCard>
        </div>
      </div>

      {/* Live Processing Progress */}
      {isBusy && project && (
        <ProcessingRing
          progress={project.progress}
          stage={project.stage}
          status={project.status}
        />
      )}

      {/* Error State */}
      {project?.status === "failed" && (
        <GlassCard className="border-[#EC4899]/40 bg-[#EC4899]/10 p-5">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#EC4899]" />
            <div>
              <h3 className="font-display text-base font-semibold text-white">
                Processing could not complete
              </h3>
              <p className="mt-1 text-sm text-slate-200">
                {project.error_message || project.stage}
              </p>
            </div>
          </div>
        </GlassCard>
      )}

      {/* Completed Outputs */}
      {project?.status === "completed" && (
        <section className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-2xl font-bold text-[#F8FAFC]">
                  Generated Clips ({project.clips?.length || 0})
                </h2>
                <p className="text-xs text-slate-400">
                  {project.stage}
                  {project.processing_mode ? ` • Engine: ${project.processing_mode}` : ""}
                </p>
              </div>
            </div>

            {project.transcript && project.transcript.length > 0 && (
              <button
                type="button"
                onClick={() => setShowTranscript((v) => !v)}
                className="glass-pill inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium text-slate-200 hover:border-white/30"
              >
                <FileText className="h-3.5 w-3.5 text-[#22D3EE]" />
                {showTranscript ? "Hide Transcript" : "View Full Transcript"}
              </button>
            )}
          </div>

          {showTranscript && project.transcript && (
            <GlassCard className="max-h-60 overflow-y-auto p-5">
              <div className="space-y-2 text-xs">
                {project.transcript.map((seg, i) => (
                  <div key={i} className="flex gap-3">
                    <span className="w-14 shrink-0 font-mono text-[#22D3EE]">
                      {formatDuration(seg.start)}
                    </span>
                    <span className="text-slate-200">{seg.text}</span>
                  </div>
                ))}
              </div>
            </GlassCard>
          )}

          {project.clips && project.clips.length > 0 ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {project.clips.map((clip) => (
                <ClipCard
                  key={clip.id}
                  clip={clip}
                  aspectRatio={project.aspect_ratio}
                />
              ))}
            </div>
          ) : (
            <GlassCard className="p-8 text-center text-sm text-slate-300">
              No clips were generated for this project. Try adjusting clip count or uploading a different video.
            </GlassCard>
          )}
        </section>
      )}
    </div>
  );
}
