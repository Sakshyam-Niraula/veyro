import { motion } from "framer-motion";
import { useEffect, useState, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { api } from "../services/api";
import { AmbientBackground } from "../components/AmbientBackground";
import { FloatingNav } from "../components/FloatingNav";

export function AppLayout({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const [backendOnline, setBackendOnline] = useState<boolean | null>(null);

  useEffect(() => {
    let mounted = true;
    const ping = () => {
      api
        .getHealth()
        .then(() => mounted && setBackendOnline(true))
        .catch(() => mounted && setBackendOnline(false));
    };
    ping();
    const timer = setInterval(ping, 25000);
    return () => {
      mounted = false;
      clearInterval(timer);
    };
  }, []);

  return (
    <div className="relative min-h-screen pb-24 pt-24 md:pb-16">
      <AmbientBackground />
      <FloatingNav backendOnline={backendOnline} />
      <motion.main
        key={pathname}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, ease: "easeOut" }}
        className="mx-auto w-full max-w-7xl px-4 sm:px-8"
      >
        {children}
      </motion.main>
    </div>
  );
}
