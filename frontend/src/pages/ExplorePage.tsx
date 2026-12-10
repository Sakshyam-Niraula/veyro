import { ArrowRight, Globe, Image, Palette, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { GlassCard } from "../components/GlassCard";
import {
  CAPTION_STYLE_META,
  type AspectRatio,
  type CaptionStyle,
} from "../types/veyro";

const DEMO_TEMPLATES: {
  title: string;
  category: string;
  captionStyle: CaptionStyle;
  aspect: AspectRatio;
  sampleLine: string;
  highlight: string;
  notes: string;
}[] = [
  {
    title: "Podcast Punchline Reels",
    category: "Demonstration Preset",
    captionStyle: "kinetic_violet",
    aspect: "9:16",
    sampleLine: "Ship FAST and refine from real feedback.",
    highlight: "FAST",
    notes: "Optimized for 9:16 vertical podcasts with Electric Violet keyword emphasis.",
  },
  {
    title: "Tech & SaaS Breakdown",
    category: "Demonstration Preset",
    captionStyle: "cyber_cyan",
    aspect: "9:16",
    sampleLine: "Local AI runs WITHOUT cloud latency.",
    highlight: "WITHOUT",
    notes: "High-clarity Cyber Cyan accent built for software demos and tutorials.",
  },
  {
    title: "Creator Story Hook",
    category: "Demonstration Preset",
    captionStyle: "neon_pink",
    aspect: "4:5",
    sampleLine: "Here is the SECRET behind crisp retention.",
    highlight: "SECRET",
    notes: "4:5 portrait framing with Neon Pink pop highlights for Instagram feeds.",
  },
  {
    title: "Minimalist Documentary",
    category: "Demonstration Preset",
    captionStyle: "clean_minimal",
    aspect: "16:9",
    sampleLine: "Every frame tells a clearer story.",
    highlight: "clearer",
    notes: "Clean translucent subtitle styling suited for widescreen explainers.",
  },
  {
    title: "Bold Editorial Cut",
    category: "Demonstration Preset",
    captionStyle: "bold_editorial",
    aspect: "1:1",
    sampleLine: "Three lessons from building at ZERO cost.",
    highlight: "ZERO",
    notes: "Oversized square format built for LinkedIn and X feeds.",
  },
];

const FUTURE_SERVICES = [
  {
    icon: Globe,
    name: "AI Website Creation",
    desc: "Planned module: generate landing pages and launch sites from a creative brief.",
  },
  {
    icon: Image,
    name: "Thumbnail & Graphic Design",
    desc: "Planned module: create high-CTR YouTube thumbnails matched to your video.",
  },
  {
    icon: Palette,
    name: "Logo & Poster Studio",
    desc: "Planned module: cohesive brand identities, social posters, and media kits.",
  },
];

export function ExplorePage() {
  return (
    <div className="space-y-12">
      <div>
        <div className="inline-flex items-center gap-2 rounded-full border border-[#22D3EE]/35 bg-[#22D3EE]/10 px-3 py-1 text-xs font-medium text-[#22D3EE]">
          <Sparkles className="h-3.5 w-3.5" />
          Demonstration Showcase — Built-in Studio Presets
        </div>
        <h1 className="mt-3 font-display text-3xl font-bold text-[#F8FAFC]">
          Explore Styles & Formats
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-300">
          These are official demonstration presets included with VEYRO MVP (not user-submitted posts). Select any style to open the Create Workspace pre-configured.
        </p>
      </div>

      {/* Style Gallery */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {DEMO_TEMPLATES.map((tpl) => {
          const meta = CAPTION_STYLE_META[tpl.captionStyle];
          const parts = tpl.sampleLine.split(tpl.highlight);
          return (
            <GlassCard key={tpl.title} hover className="flex flex-col p-5">
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-slate-200">
                  {tpl.category}
                </span>
                <span>{tpl.aspect}</span>
              </div>

              <div
                className={`mt-4 flex h-40 items-center justify-center rounded-2xl border border-white/10 bg-gradient-to-br p-5 text-center ${meta.previewBg}`}
              >
                <p className="font-display text-lg font-bold text-white">
                  {parts[0]}
                  <span style={{ color: meta.accent }}>{tpl.highlight}</span>
                  {parts[1]}
                </p>
              </div>

              <h3 className="mt-4 font-display text-lg font-semibold text-[#F8FAFC]">
                {tpl.title}
              </h3>
              <p className="mt-1 flex-1 text-xs leading-relaxed text-slate-300">
                {tpl.notes}
              </p>

              <Link
                to={`/create?style=${tpl.captionStyle}&aspect=${encodeURIComponent(
                  tpl.aspect
                )}`}
                className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/10 py-2.5 text-xs font-semibold text-white transition hover:border-[#22D3EE]/50 hover:bg-[#22D3EE]/15"
              >
                Use This Style in Studio
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </GlassCard>
          );
        })}
      </div>

      {/* Future Creative Services Roadmap */}
      <section className="space-y-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#EC4899]">
            Planned Future Modules
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold text-[#F8FAFC]">
            Expanding VEYRO Beyond Video
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Informational roadmap only — only AI-assisted video editing is active in this MVP release.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {FUTURE_SERVICES.map((svc) => {
            const Icon = svc.icon;
            return (
              <GlassCard key={svc.name} className="p-5 opacity-85">
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-[#8B5CF6]">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="font-display text-base font-semibold text-[#F8FAFC]">
                  {svc.name}
                </h3>
                <p className="mt-1.5 text-xs text-slate-300">{svc.desc}</p>
              </GlassCard>
            );
          })}
        </div>
      </section>
    </div>
  );
}
