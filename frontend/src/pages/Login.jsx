import { useState } from "react";
import { motion } from "framer-motion";
import { FlaskConical, ArrowRight } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import AuroraBackground from "../components/AuroraBackground";

export default function Login() {
  const { login, signup } = useAuth();
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (mode === "login") await login(email, password);
      else await signup(email, password);
    } catch (err) {
      setError(err?.response?.data?.detail || "Something went wrong. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-6">
      <AuroraBackground />
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="glass-raised rounded-2xl w-full max-w-sm p-8"
      >
        <div className="flex items-center gap-2.5 mb-1">
          <div className="w-9 h-9 rounded-lg bg-signal/10 border border-signal/30 flex items-center justify-center">
            <FlaskConical size={18} className="text-signal" />
          </div>
          <span className="text-display font-semibold text-lg">Cortex</span>
        </div>
        <p className="text-mute text-sm mb-7">Workspace-isolated document intelligence.</p>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="text-xs text-mute uppercase tracking-wide text-mono">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 w-full bg-white/5 border border-white/10 rounded-lg px-3.5 py-2.5 text-sm outline-none focus:border-signal/50 focus:ring-1 focus:ring-signal/30 transition"
              placeholder="you@company.com"
            />
          </div>
          <div>
            <label className="text-xs text-mute uppercase tracking-wide text-mono">Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 w-full bg-white/5 border border-white/10 rounded-lg px-3.5 py-2.5 text-sm outline-none focus:border-signal/50 focus:ring-1 focus:ring-signal/30 transition"
              placeholder="••••••••"
            />
          </div>

          {error && <p className="text-danger text-xs">{error}</p>}

          <button
            type="submit"
            disabled={busy}
            className="w-full mt-2 bg-signal/90 hover:bg-signal text-void font-medium rounded-lg py-2.5 text-sm flex items-center justify-center gap-1.5 transition disabled:opacity-50"
          >
            {busy ? "Working..." : mode === "login" ? "Sign in" : "Create account"}
            {!busy && <ArrowRight size={15} />}
          </button>
        </form>

        <button
          onClick={() => setMode(mode === "login" ? "signup" : "login")}
          className="w-full text-center text-xs text-mute mt-5 hover:text-ink transition"
        >
          {mode === "login" ? "Need an account? " : "Already have one? "}
          <span className="text-signal">{mode === "login" ? "Sign up" : "Sign in"}</span>
        </button>
      </motion.div>
    </div>
  );
}
