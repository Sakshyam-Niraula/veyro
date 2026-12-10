import { CheckCircle2, Cpu, HardDrive, Save, XCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { GlassCard } from "../components/GlassCard";
import { useToast } from "../components/ToastProvider";
import { api } from "../services/api";
import {
  CAPTION_STYLE_META,
  type AppSettings,
  type AspectRatio,
  type CaptionStyle,
  type HealthInfo,
} from "../types/veyro";

export function SettingsPage() {
  const { pushToast } = useToast();
  const [settings, setSettings] = useState<AppSettings>({
    default_caption_style: "kinetic_violet",
    default_aspect_ratio: "9:16",
    default_language: "auto",
    default_clip_count: 3,
    whisper_model_size: "tiny",
    auto_remove_pauses: true,
    highlight_keywords: true,
    export_quality: "balanced",
  });
  const [health, setHealth] = useState<HealthInfo | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api
      .getSettings()
      .then(setSettings)
      .catch(() => {});
    api
      .getHealth()
      .then(setHealth)
      .catch(() => {});
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      const updated = await api.updateSettings(settings);
      setSettings(updated);
      pushToast("success", "Preferences saved", "Studio defaults updated.");
    } catch (err) {
      pushToast(
        "error",
        "Could not save settings",
        err instanceof Error ? err.message : undefined
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#22D3EE]">
          Preferences
        </p>
        <h1 className="mt-1 font-display text-3xl font-bold text-[#F8FAFC]">
          Studio Settings & Local Engine
        </h1>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Defaults Form */}
        <GlassCard className="space-y-5 p-6 lg:col-span-7">
          <h2 className="font-display text-lg font-semibold text-[#F8FAFC]">
            Default Project Preferences
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Default Caption Style
              </label>
              <select
                value={settings.default_caption_style}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    default_caption_style: e.target.value as CaptionStyle,
                  })
                }
                className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              >
                {(Object.keys(CAPTION_STYLE_META) as CaptionStyle[]).map((k) => (
                  <option key={k} value={k} className="bg-[#171B36]">
                    {CAPTION_STYLE_META[k].label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Preferred Aspect Ratio
              </label>
              <select
                value={settings.default_aspect_ratio}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    default_aspect_ratio: e.target.value as AspectRatio,
                  })
                }
                className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              >
                <option value="9:16" className="bg-[#171B36]">
                  9:16 Vertical (Reels / Shorts)
                </option>
                <option value="4:5" className="bg-[#171B36]">
                  4:5 Portrait
                </option>
                <option value="1:1" className="bg-[#171B36]">
                  1:1 Square
                </option>
                <option value="16:9" className="bg-[#171B36]">
                  16:9 Landscape
                </option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Default Language
              </label>
              <select
                value={settings.default_language}
                onChange={(e) =>
                  setSettings({ ...settings, default_language: e.target.value })
                }
                className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              >
                <option value="auto" className="bg-[#171B36]">
                  Auto Detect
                </option>
                <option value="en" className="bg-[#171B36]">
                  English
                </option>
                <option value="es" className="bg-[#171B36]">
                  Spanish
                </option>
                <option value="hi" className="bg-[#171B36]">
                  Hindi
                </option>
                <option value="ne" className="bg-[#171B36]">
                  Nepali
                </option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Default Clip Count
              </label>
              <select
                value={settings.default_clip_count}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    default_clip_count: Number(e.target.value),
                  })
                }
                className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n} className="bg-[#171B36]">
                    {n} clip(s)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Local Whisper Model
              </label>
              <select
                value={settings.whisper_model_size}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    whisper_model_size: e.target.value as "tiny" | "base" | "small",
                  })
                }
                className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              >
                <option value="tiny" className="bg-[#171B36]">
                  tiny (~75 MB, fastest on laptop CPU)
                </option>
                <option value="base" className="bg-[#171B36]">
                  base (~145 MB, balanced accuracy)
                </option>
                <option value="small" className="bg-[#171B36]">
                  small (~465 MB, higher accuracy, slower)
                </option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Video Export Quality
              </label>
              <select
                value={settings.export_quality}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    export_quality: e.target.value as "fast" | "balanced" | "high",
                  })
                }
                className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              >
                <option value="fast" className="bg-[#171B36]">
                  Fast (Quick laptop export)
                </option>
                <option value="balanced" className="bg-[#171B36]">
                  Balanced (Recommended)
                </option>
                <option value="high" className="bg-[#171B36]">
                  High Quality (Slower)
                </option>
              </select>
            </div>
          </div>

          <div className="space-y-2.5 pt-1">
            <label className="flex cursor-pointer items-center gap-2.5 text-xs text-slate-200">
              <input
                type="checkbox"
                checked={settings.auto_remove_pauses}
                onChange={(e) =>
                  setSettings({ ...settings, auto_remove_pauses: e.target.checked })
                }
                className="h-4 w-4 rounded accent-[#8B5CF6]"
              />
              Remove silent pauses by default
            </label>
            <label className="flex cursor-pointer items-center gap-2.5 text-xs text-slate-200">
              <input
                type="checkbox"
                checked={settings.highlight_keywords}
                onChange={(e) =>
                  setSettings({ ...settings, highlight_keywords: e.target.checked })
                }
                className="h-4 w-4 rounded accent-[#22D3EE]"
              />
              Highlight key words in captions by default
            </label>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="btn-primary inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm"
          >
            <Save className="h-4 w-4" />
            {saving ? "Saving..." : "Save Preferences"}
          </button>
        </GlassCard>

        {/* System Diagnostics */}
        <GlassCard className="space-y-4 p-6 lg:col-span-5">
          <div className="flex items-center gap-2">
            <Cpu className="h-5 w-5 text-[#22D3EE]" />
            <h2 className="font-display text-lg font-semibold text-[#F8FAFC]">
              Local Engine Status
            </h2>
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 p-3">
              <span className="text-slate-300">FastAPI + SQLite</span>
              {health?.database === "connected" ? (
                <span className="inline-flex items-center gap-1 text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" /> Connected
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[#EC4899]">
                  <XCircle className="h-4 w-4" /> Offline
                </span>
              )}
            </div>

            <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 p-3">
              <span className="text-slate-300">FFmpeg Video Engine</span>
              {health?.ffmpeg.available ? (
                <span className="inline-flex items-center gap-1 text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" /> Ready
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[#EC4899]">
                  <XCircle className="h-4 w-4" /> Not Found
                </span>
              )}
            </div>

            <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 p-3">
              <span className="text-slate-300">faster-whisper Package</span>
              {health?.whisper.installed ? (
                <span className="inline-flex items-center gap-1 text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" /> Installed
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-amber-300">
                  <XCircle className="h-4 w-4" /> Fallback Mode
                </span>
              )}
            </div>

            {health && (
              <div className="rounded-xl border border-white/10 bg-white/5 p-3 text-slate-300">
                <div className="mb-1 flex items-center gap-1.5 font-medium text-white">
                  <HardDrive className="h-3.5 w-3.5 text-[#8B5CF6]" />
                  Local Storage Path
                </div>
                <p className="break-all font-mono text-[11px] text-slate-400">
                  {health.storage_dir}
                </p>
                <p className="mt-2 text-[11px] text-slate-400">
                  Upload Limit: {health.max_upload_mb} MB per video
                </p>
              </div>
            )}

            <p className="rounded-xl border border-[#8B5CF6]/25 bg-[#8B5CF6]/10 p-3 text-[11px] leading-relaxed text-slate-200">
              First-time transcription downloads the selected Whisper model weights locally from Hugging Face. If offline or unavailable, VEYRO automatically falls back to timeline highlight slicing without crashing.
            </p>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
