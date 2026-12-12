import { motion } from "framer-motion";
import { useEffect, useState, type ReactNode, type FormEvent } from "react";
import { useLocation } from "react-router-dom";
import { api } from "../services/api";
import { AmbientBackground } from "../components/AmbientBackground";
import { FloatingNav } from "../components/FloatingNav";

export function AppLayout({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const [backendOnline, setBackendOnline] = useState<boolean | null>(null);
  const [authenticated, setAuthenticated] = useState(false);
  const [checking, setChecking] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let mounted = true;
    api.getHealth().then(() => mounted && setBackendOnline(true)).catch(() => mounted && setBackendOnline(false));
    api.me().then(() => mounted && setAuthenticated(true)).catch(() => mounted && setAuthenticated(false)).finally(() => mounted && setChecking(false));
    const timer = window.setInterval(() => api.getHealth().then(() => mounted && setBackendOnline(true)).catch(() => mounted && setBackendOnline(false)), 25000);
    const unauthorized = () => { if (mounted) setAuthenticated(false); };
    window.addEventListener("veyro:unauthorized", unauthorized);
    return () => { mounted = false; window.clearInterval(timer); window.removeEventListener("veyro:unauthorized", unauthorized); };
  }, []);

  async function signIn(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError("");
    try { await api.login(email, password); setAuthenticated(true); setPassword(""); }
    catch (e) { setError(e instanceof Error ? e.message : "Unable to sign in."); }
    finally { setBusy(false); }
  }

  return (
    <div className="relative min-h-screen pb-24 pt-24 md:pb-16">
      <AmbientBackground />
      {authenticated && <FloatingNav backendOnline={backendOnline} />}
      <motion.main key={authenticated ? pathname : "sign-in"} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, ease: "easeOut" }} className="mx-auto w-full max-w-7xl px-4 sm:px-8">
        {checking ? (
          <div className="mx-auto mt-32 max-w-sm text-center text-white/60">Securing your workspace…</div>
        ) : authenticated ? (
          <>{children}<button onClick={() => { api.logout(); setAuthenticated(false); }} className="fixed bottom-5 right-5 z-50 rounded-full border border-white/15 bg-slate-950/80 px-4 py-2 text-xs text-white/70 backdrop-blur-xl hover:text-white">Sign out</button></>
        ) : (
          <div className="mx-auto mt-12 max-w-md rounded-3xl border border-white/10 bg-slate-950/65 p-8 shadow-2xl backdrop-blur-2xl sm:mt-24">
            <div className="mb-8"><div className="mb-3 text-xs font-semibold uppercase tracking-[0.3em] text-violet-300">VEYRO STUDIO</div><h1 className="text-3xl font-semibold text-white">Your private creative space.</h1><p className="mt-2 text-sm leading-6 text-white/55">Sign in with the administrator credentials configured for this VEYRO server.</p></div>
            <form onSubmit={signIn} className="space-y-4">
              <label className="block text-sm text-white/70">Email<input type="email" autoComplete="username" required value={email} onChange={e => setEmail(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none focus:border-violet-400" /></label>
              <label className="block text-sm text-white/70">Password<input type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none focus:border-violet-400" /></label>
              {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
              {backendOnline === false && <p className="text-sm text-amber-300">Backend unavailable. Check the API server and its configuration.</p>}
              <button disabled={busy || backendOnline === false} className="w-full rounded-xl bg-violet-500 px-5 py-3 font-semibold text-white transition hover:bg-violet-400 disabled:cursor-not-allowed disabled:opacity-50">{busy ? "Signing in…" : "Sign in securely"}</button>
            </form>
            <p className="mt-6 text-center text-xs text-white/35">Private single-owner access · No public registration</p>
          </div>
        )}
      </motion.main>
    </div>
  );
}
