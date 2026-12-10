import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Captions,
  Check,
  Cpu,
  Film,
  Layers,
  Scissors,
  Sparkles,
  Upload,
  Wand2,
} from "lucide-react";
import { Link } from "react-router-dom";
import { GlassCard } from "../components/GlassCard";

const FEATURES = [
  {
    icon: Captions,
    title: "Local Speech Transcription",
    desc: "Powered by faster-whisper on your own machine—no cloud queues, no per-minute fees.",
    accent: "text-[#22D3EE]",
  },
  {
    icon: Wand2,
    title: "Prompt-Driven Highlights",
    desc: "Describe what matters in plain English. VEYRO scores transcript segments and picks top moments.",
    accent: "text-[#8B5CF6]",
  },
  {
    icon: Scissors,
    title: "Automatic Pause Removal",
    desc: "Detects dead air and tightens pacing automatically so short clips stay snappy.",
    accent: "text-[#EC4899]",
  },
  {
    icon: Film,
    title: "Instant 9:16 Reframing",
    desc: "Converts landscape podcasts, interviews, and tutorials into crisp Reels, Shorts, or 1:1 exports.",
    accent: "text-[#22D3EE]",
  },
  {
    icon: Cpu,
    title: "100% Zero-Cost Local Engine",
    desc: "Runs on FastAPI, FFmpeg, and SQLite right on Windows with zero API keys required.",
    accent: "text-[#8B5CF6]",
  },
  {
    icon: Layers,
    title: "Built for Tomorrow's Studio",
    desc: "Modular architecture ready to expand into thumbnails, posters, websites, and brand kits.",
    accent: "text-[#EC4899]",
  },
];

const STEPS = [
  {
    step: "01",
    title: "Upload Any Long Video",
    desc: "Drop a podcast, webinar, stream VOD, or talking-head recording up to 500 MB.",
  },
  {
    step: "02",
    title: "Describe Your Vision",
    desc: "Tell VEYRO the vibe, clip count, aspect ratio, and caption style you want.",
  },
  {
    step: "03",
    title: "Preview & Download",
    desc: "Watch your vertical captioned clips right in the browser and download MP4 + SRT files.",
  },
];

const ILLUSTRATIVE_PREVIEWS = [
  {
    label: "Illustrative Output • Podcast Reel",
    ratio: "9:16",
    style: "Kinetic Violet",
    quote: "The BIGGEST mistake founders make is waiting for perfection.",
    accentWord: "BIGGEST",
    gradient: "from-[#8B5CF6]/35 via-[#171B36] to-[#101426]",
  },
  {
    label: "Illustrative Output • Tech Breakdown",
    ratio: "9:16",
    style: "Cyber Cyan",
    quote: "Here is how we cut render latency in HALF locally.",
    accentWord: "HALF",
    gradient: "from-[#22D3EE]/30 via-[#171B36] to-[#101426]",
  },
  {
    label: "Illustrative Output • Creator Hook",
    ratio: "4:5",
    style: "Neon Pink",
    quote: "Three editing tricks that DOUBLE watch time.",
    accentWord: "DOUBLE",
    gradient: "from-[#EC4899]/30 via-[#171B36] to-[#101426]",
  },
];

export function LandingPage() {
  const reduced = useReducedMotion();

  return (
    <div className="space-y-24 pb-10">
      {/* Hero Section */}
      <section className="grid items-center gap-10 pt-4 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#8B5CF6]/40 bg-[#8B5CF6]/15 px-3.5 py-1.5 text-xs font-semibold text-[#DDD6FE] backdrop-blur-md">
            <Sparkles className="h-3.5 w-3.5 text-[#22D3EE]" />
            <span>VEYRO Studio MVP • Local AI Video Editing</span>
          </div>

          <h1 className="font-display text-4xl font-bold leading-[1.08] tracking-tight text-[#F8FAFC] sm:text-6xl">
            Create{" "}
            <span className="bg-gradient-to-r from-[#8B5CF6] via-[#EC4899] to-[#22D3EE] bg-clip-text text-transparent">
              Without Limits.
            </span>
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
            Turn long podcasts, interviews, and raw footage into captioned, vertical short clips in minutes—powered locally on your computer with zero subscriptions or API keys.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link
              to="/create"
              className="btn-primary inline-flex items-center gap-2.5 rounded-full px-7 py-3.5 text-sm"
            >
              <Sparkles className="h-4 w-4" />
              Create Project
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/create?focus=upload"
              className="glass-pill inline-flex items-center gap-2.5 rounded-full px-6 py-3.5 text-sm font-semibold text-[#F8FAFC] transition hover:border-[#22D3EE]/50 hover:text-[#22D3EE]"
            >
              <Upload className="h-4 w-4" />
              Upload Video
            </Link>
            <Link
              to="/dashboard"
              className="text-sm font-medium text-slate-300 underline decoration-white/20 underline-offset-4 transition hover:text-white"
            >
              Open Dashboard
            </Link>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-6 text-xs text-slate-400">
            <span className="flex items-center gap-1.5">
              <Check className="h-4 w-4 text-[#22D3EE]" /> Local Whisper Transcription
            </span>
            <span className="flex items-center gap-1.5">
              <Check className="h-4 w-4 text-[#8B5CF6]" /> FFmpeg 9:16 Export
            </span>
            <span className="flex items-center gap-1.5">
              <Check className="h-4 w-4 text-[#EC4899]" /> NPR 0 Required
            </span>
          </div>
        </div>

        {/* Floating 3D-inspired Studio Preview */}
        <div className="lg:col-span-5">
          <motion.div
            animate={reduced ? undefined : { y: [-5, 5, -5] }}
            transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
            className="glass-panel relative rounded-3xl p-6"
          >
            <div className="mb-4 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-widest text-[#22D3EE]">
                Studio Pipeline
              </span>
              <span className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] text-slate-200">
                9:16 Reels Ready
              </span>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#0C1022]/85 p-4">
              <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                Natural Language Prompt
              </p>
              <p className="mt-1.5 text-sm text-[#F8FAFC]">
                "Turn this podcast into 3 short videos, add kinetic captions, highlight key words, and remove pauses."
              </p>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-3">
              {["00:14 – 00:42", "02:10 – 02:39", "05:02 – 05:31"].map((t, i) => (
                <div
                  key={t}
                  className="rounded-xl border border-white/10 bg-gradient-to-b from-[#8B5CF6]/20 to-transparent p-3 text-center"
                >
                  <p className="font-display text-xs font-bold text-white">
                    Clip {i + 1}
                  </p>
                  <p className="mt-1 text-[10px] text-slate-300">{t}</p>
                </div>
              ))}
            </div>

            <div className="mt-4 flex items-center justify-between rounded-xl border border-[#22D3EE]/25 bg-[#22D3EE]/10 px-4 py-2.5 text-xs text-[#CCFBF1]">
              <span>Captions burned in • SRT exported</span>
              <span className="font-semibold text-[#22D3EE]">MP4</span>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Features */}
      <section className="space-y-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#22D3EE]">
            Capabilities
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold text-[#F8FAFC]">
            Professional editing workflow, simplified for everyone.
          </h2>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <GlassCard key={f.title} hover className="p-6">
                <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/15">
                  <Icon className={`h-5 w-5 ${f.accent}`} />
                </div>
                <h3 className="font-display text-lg font-semibold text-[#F8FAFC]">
                  {f.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">
                  {f.desc}
                </p>
              </GlassCard>
            );
          })}
        </div>
      </section>

      {/* How It Works */}
      <section className="space-y-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#EC4899]">
            How It Works
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold text-[#F8FAFC]">
            From raw footage to vertical clips in three steps.
          </h2>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {STEPS.map((s) => (
            <GlassCard key={s.step} className="p-6">
              <span className="font-display text-3xl font-bold text-[#8B5CF6]/70">
                {s.step}
              </span>
              <h3 className="mt-3 font-display text-lg font-semibold text-[#F8FAFC]">
                {s.title}
              </h3>
              <p className="mt-2 text-sm text-slate-300">{s.desc}</p>
            </GlassCard>
          ))}
        </div>
      </section>

      {/* Example Output Previews */}
      <section className="space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8B5CF6]">
              Illustrative Previews
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold text-[#F8FAFC]">
              Example Caption & Format Outputs
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Clearly labelled illustrative mockups showing VEYRO&apos;s built-in caption presets.
            </p>
          </div>
          <Link
            to="/explore"
            className="text-sm font-medium text-[#22D3EE] hover:underline"
          >
            Explore all styles →
          </Link>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {ILLUSTRATIVE_PREVIEWS.map((item) => (
            <GlassCard key={item.label} hover className="p-5">
              <span className="inline-block rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] text-slate-300">
                {item.label}
              </span>
              <div
                className={`mt-4 flex aspect-[9/12] flex-col justify-between rounded-2xl border border-white/10 bg-gradient-to-b p-5 ${item.gradient}`}
              >
                <div className="flex justify-between text-[11px] text-slate-300">
                  <span>{item.style}</span>
                  <span>{item.ratio}</span>
                </div>
                <div className="rounded-xl bg-black/50 p-3 text-center backdrop-blur-md">
                  <p className="font-display text-base font-bold leading-snug text-white">
                    {item.quote.split(item.accentWord)[0]}
                    <span className="text-[#22D3EE]">{item.accentWord}</span>
                    {item.quote.split(item.accentWord)[1]}
                  </p>
                </div>
              </div>
            </GlassCard>
          ))}
        </div>
      </section>

      {/* Illustrative Pricing */}
      <section className="space-y-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#22D3EE]">
            Transparent Pricing (Illustrative)
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold text-[#F8FAFC]">
            Built for zero-cost local production today.
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            The current MVP runs 100% locally for NPR 0. Cloud tiers below are illustrative roadmap concepts only.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          <GlassCard className="border-[#22D3EE]/40 p-6 shadow-glowCyan">
            <span className="rounded-full bg-[#22D3EE]/15 px-3 py-1 text-xs font-semibold text-[#22D3EE]">
              Available Now
            </span>
            <h3 className="mt-4 font-display text-xl font-bold">Local Studio</h3>
            <p className="mt-2 font-display text-3xl font-bold text-white">
              NPR 0 <span className="text-xs font-normal text-slate-400">/ forever</span>
            </p>
            <ul className="mt-5 space-y-2.5 text-sm text-slate-300">
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-[#22D3EE]" /> Local Whisper transcription
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-[#22D3EE]" /> FFmpeg 9:16 & multi-ratio export
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-[#22D3EE]" /> Styled burned captions + SRT
              </li>
            </ul>
            <Link
              to="/create"
              className="btn-primary mt-6 block w-full rounded-xl py-2.5 text-center text-sm"
            >
              Launch Local Studio
            </Link>
          </GlassCard>

          <GlassCard className="p-6 opacity-85">
            <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-slate-300">
              Illustrative Future Tier
            </span>
            <h3 className="mt-4 font-display text-xl font-bold">Creator Cloud</h3>
            <p className="mt-2 font-display text-3xl font-bold text-white">
              $19 <span className="text-xs font-normal text-slate-400">/ mo (illustrative)</span>
            </p>
            <ul className="mt-5 space-y-2.5 text-sm text-slate-300">
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-[#8B5CF6]" /> GPU cloud rendering queue
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-[#8B5CF6]" /> Thumbnail & poster studio
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-[#8B5CF6]" /> Brand kit presets
              </li>
            </ul>
            <Link
              to="/explore"
              className="mt-6 block w-full rounded-xl border border-white/15 bg-white/5 py-2.5 text-center text-sm font-medium text-slate-200 transition hover:bg-white/10"
            >
              Preview Roadmap
            </Link>
          </GlassCard>

          <GlassCard className="p-6 opacity-85">
            <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-slate-300">
              Illustrative Future Tier
            </span>
            <h3 className="mt-4 font-display text-xl font-bold">Agency Studio</h3>
            <p className="mt-2 font-display text-3xl font-bold text-white">
              $49 <span className="text-xs font-normal text-slate-400">/ mo (illustrative)</span>
            </p>
            <ul className="mt-5 space-y-2.5 text-sm text-slate-300">
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-[#EC4899]" /> Multi-seat collaboration
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-[#EC4899]" /> AI websites & social kits
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-[#EC4899]" /> Batch campaign exports
              </li>
            </ul>
            <Link
              to="/explore"
              className="mt-6 block w-full rounded-xl border border-white/15 bg-white/5 py-2.5 text-center text-sm font-medium text-slate-200 transition hover:bg-white/10"
            >
              Preview Roadmap
            </Link>
          </GlassCard>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/10 pt-8 text-center text-xs text-slate-400 sm:flex sm:items-center sm:justify-between sm:text-left">
        <div>
          <span className="font-display font-bold tracking-[0.18em] text-[#F8FAFC]">
            VEYRO
          </span>{" "}
          — Create Without Limits.
        </div>
        <div className="mt-2 flex justify-center gap-5 sm:mt-0">
          <Link to="/create" className="hover:text-white">
            Create
          </Link>
          <Link to="/projects" className="hover:text-white">
            My Projects
          </Link>
          <Link to="/explore" className="hover:text-white">
            Explore
          </Link>
          <Link to="/settings" className="hover:text-white">
            Settings
          </Link>
        </div>
      </footer>
    </div>
  );
}
