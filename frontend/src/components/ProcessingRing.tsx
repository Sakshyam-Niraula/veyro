import { motion, useReducedMotion } from "framer-motion";
import { Cpu } from "lucide-react";

interface ProcessingRingProps {
  progress: number;
  stage: string;
  status: string;
}

export function ProcessingRing({ progress, stage, status }: ProcessingRingProps) {
  const reduced = useReducedMotion();
  const clamped = Math.max(0, Math.min(100, progress || 0));
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  return (
    <div className="glass-panel flex flex-col items-center gap-5 rounded-2xl p-6 text-center sm:flex-row sm:text-left">
      <div className="relative flex h-28 w-28 shrink-0 items-center justify-center">
        {/* Outer rotating halo */}
        <motion.div
          animate={reduced ? undefined : { rotate: 360 }}
          transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
          className="absolute inset-0 rounded-full border border-dashed border-[#8B5CF6]/45"
        />
        <motion.div
          animate={reduced ? undefined : { rotate: -360 }}
          transition={{ duration: 12, repeat: Infinity, ease: "linear" }}
          className="absolute inset-2 rounded-full border border-[#22D3EE]/35"
        />

        <svg className="h-24 w-24 -rotate-90" viewBox="0 0 100 100">
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke="rgba(248,250,252,0.1)"
            strokeWidth="6"
          />
          <motion.circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke="url(#veyro-ring-grad)"
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset }}
            transition={{ duration: 0.45, ease: "easeOut" }}
          />
          <defs>
            <linearGradient id="veyro-ring-grad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#8B5CF6" />
              <stop offset="50%" stopColor="#EC4899" />
              <stop offset="100%" stopColor="#22D3EE" />
            </linearGradient>
          </defs>
        </svg>

        <div className="absolute flex flex-col items-center">
          <span className="font-display text-xl font-bold text-[#F8FAFC]">
            {clamped}%
          </span>
        </div>
      </div>

      <div className="min-w-0 flex-1">
        <div className="mb-1 inline-flex items-center gap-2 rounded-full border border-[#22D3EE]/30 bg-[#22D3EE]/10 px-3 py-1 text-xs font-medium text-[#22D3EE]">
          <Cpu className="h-3.5 w-3.5" />
          <span className="capitalize">{status}</span>
        </div>
        <h3 className="mt-1 font-display text-lg font-semibold text-[#F8FAFC]">
          Processing in Local Studio
        </h3>
        <p className="mt-1 text-sm text-slate-300">{stage}</p>
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/10">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-[#8B5CF6] via-[#EC4899] to-[#22D3EE]"
            initial={{ width: 0 }}
            animate={{ width: `${clamped}%` }}
            transition={{ duration: 0.4 }}
          />
        </div>
        <p className="mt-2 text-xs text-slate-400">
          CPU processing runs locally in the background — you can leave this tab open or check My Projects anytime.
        </p>
      </div>
    </div>
  );
}
