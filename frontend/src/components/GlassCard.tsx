import { motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";

interface GlassCardProps {
  children: ReactNode;
  className?: string;
  hover?: boolean;
  onClick?: () => void;
}

export function GlassCard({
  children,
  className = "",
  hover = false,
  onClick,
}: GlassCardProps) {
  const reduced = useReducedMotion();

  return (
    <motion.div
      onClick={onClick}
      whileHover={hover && !reduced ? { y: -3, scale: 1.005 } : undefined}
      transition={{ type: "spring", stiffness: 320, damping: 26 }}
      className={`glass-panel relative overflow-hidden rounded-2xl ${
        hover ? "cursor-pointer transition-colors hover:border-white/25" : ""
      } ${className}`}
    >
      {children}
    </motion.div>
  );
}
