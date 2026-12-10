import { motion } from "framer-motion";
import {
  Compass,
  FolderKanban,
  Home,
  LayoutDashboard,
  Settings,
  Sparkles,
} from "lucide-react";
import { Link, useLocation } from "react-router-dom";

const PILL_ITEMS = [
  { label: "Home", to: "/", icon: Home },
  { label: "Create", to: "/create", icon: Sparkles },
  { label: "My Projects", to: "/projects", icon: FolderKanban },
  { label: "Explore", to: "/explore", icon: Compass },
  { label: "Settings", to: "/settings", icon: Settings },
];

export function FloatingNav({ backendOnline }: { backendOnline: boolean | null }) {
  const { pathname } = useLocation();

  const isActive = (to: string) => {
    if (to === "/") return pathname === "/";
    return pathname.startsWith(to);
  };

  return (
    <>
      {/* Top Floating Header & Pill Navigation */}
      <header className="pointer-events-none fixed inset-x-0 top-4 z-40 flex items-center justify-between px-4 sm:px-8">
        {/* Brand Pill */}
        <Link
          to="/"
          className="glass-pill pointer-events-auto flex items-center gap-2.5 rounded-full px-4 py-2 transition hover:border-white/25"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-[#8B5CF6] via-[#EC4899] to-[#22D3EE] shadow-glowViolet">
            <span className="font-display text-xs font-bold tracking-tight text-white">
              V
            </span>
          </span>
          <span className="font-display text-sm font-bold tracking-[0.18em] text-[#F8FAFC]">
            VEYRO
          </span>
        </Link>

        {/* Center Floating Pill Navigation Bar (Desktop & Tablet) */}
        <nav
          aria-label="Primary navigation"
          className="glass-pill pointer-events-auto hidden items-center gap-1 rounded-full p-1.5 md:flex"
        >
          {PILL_ITEMS.map((item) => {
            const active = isActive(item.to);
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`relative flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                  active ? "text-white" : "text-slate-300 hover:text-white"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="veyro-pill-active"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    className="absolute inset-0 rounded-full bg-gradient-to-r from-[#8B5CF6]/85 via-[#EC4899]/75 to-[#22D3EE]/80 shadow-[0_0_22px_rgba(139,92,246,0.55)]"
                  />
                )}
                <Icon className="relative z-10 h-4 w-4" />
                <span className="relative z-10">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Right Quick Dashboard + Local Engine Pill */}
        <div className="pointer-events-auto flex items-center gap-2">
          <Link
            to="/dashboard"
            className={`glass-pill flex items-center gap-2 rounded-full px-3.5 py-2 text-xs font-medium transition ${
              pathname.startsWith("/dashboard")
                ? "border-[#22D3EE]/50 text-[#22D3EE] shadow-glowCyan"
                : "text-slate-200 hover:border-white/30 hover:text-white"
            }`}
          >
            <LayoutDashboard className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Dashboard</span>
          </Link>

          <div
            title={
              backendOnline === true
                ? "Local Python Studio API connected"
                : backendOnline === false
                ? "Backend offline — run start.bat"
                : "Checking local studio engine..."
            }
            className="glass-pill hidden items-center gap-2 rounded-full px-3 py-2 text-xs text-slate-300 lg:flex"
          >
            <span
              className={`h-2 w-2 rounded-full ${
                backendOnline === true
                  ? "bg-[#22D3EE] shadow-[0_0_10px_#22D3EE]"
                  : backendOnline === false
                  ? "bg-[#EC4899]"
                  : "bg-slate-400"
              }`}
            />
            <span>{backendOnline ? "Local Studio Ready" : "Studio Offline"}</span>
          </div>
        </div>
      </header>

      {/* Responsive Mobile Bottom Floating Pill Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="pointer-events-none fixed inset-x-0 bottom-3 z-40 flex justify-center px-3 md:hidden"
      >
        <div className="glass-pill pointer-events-auto flex w-full max-w-md items-center justify-around rounded-full p-1.5">
          {PILL_ITEMS.map((item) => {
            const active = isActive(item.to);
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`relative flex flex-col items-center gap-0.5 rounded-full px-3 py-1.5 text-[11px] font-medium ${
                  active ? "text-white" : "text-slate-300"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="veyro-mobile-pill-active"
                    className="absolute inset-0 rounded-full bg-gradient-to-r from-[#8B5CF6]/85 to-[#EC4899]/80 shadow-glowViolet"
                  />
                )}
                <Icon className="relative z-10 h-4 w-4" />
                <span className="relative z-10">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
