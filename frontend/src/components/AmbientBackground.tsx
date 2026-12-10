import { motion, useReducedMotion } from "framer-motion";

export function AmbientBackground() {
  const reduced = useReducedMotion();

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#101426]"
    >
      {/* Subtle radial studio base */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 0%, rgba(139, 92, 246, 0.14), transparent 55%), radial-gradient(circle at 85% 80%, rgba(34, 211, 238, 0.09), transparent 50%)",
        }}
      />

      {/* Slowly rotating Electric Violet orb */}
      <motion.div
        animate={
          reduced
            ? undefined
            : {
                rotate: [0, 360],
                scale: [1, 1.07, 1],
              }
        }
        transition={{ duration: 48, repeat: Infinity, ease: "linear" }}
        className="absolute -left-40 -top-40 h-[560px] w-[560px] rounded-full opacity-35 blur-[110px]"
        style={{
          background:
            "conic-gradient(from 90deg, #8B5CF6, #171B36, #EC4899, #8B5CF6)",
        }}
      />

      {/* Slowly rotating Cyber Cyan / Pink orb */}
      <motion.div
        animate={
          reduced
            ? undefined
            : {
                rotate: [360, 0],
                scale: [1, 1.08, 1],
              }
        }
        transition={{ duration: 56, repeat: Infinity, ease: "linear" }}
        className="absolute -bottom-48 -right-32 h-[600px] w-[600px] rounded-full opacity-25 blur-[120px]"
        style={{
          background:
            "conic-gradient(from 180deg, #22D3EE, #171B36, #8B5CF6, #EC4899, #22D3EE)",
        }}
      />

      {/* Subtle architectural grid overlay */}
      <div
        className="absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage:
            "linear-gradient(to right, #F8FAFC 1px, transparent 1px), linear-gradient(to bottom, #F8FAFC 1px, transparent 1px)",
          backgroundSize: "56px 56px",
        }}
      />
    </div>
  );
}
