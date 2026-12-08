import { motion } from "framer-motion";
import { ShieldCheck } from "lucide-react";

const STEPS = [
  "Establishing intelligence core",
  "Correlating telemetry graph",
  "Loading asset & vulnerability state",
  "Calibrating risk model",
];

export function BootScreen() {
  return (
    <div className="relative flex h-full flex-col items-center justify-center overflow-hidden bg-base">
      <div className="tech-grid absolute inset-0" />
      <motion.div
        initial={{ opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="relative flex flex-col items-center"
      >
        <div className="relative mb-6">
          <div className="absolute inset-0 rounded-full bg-signal/20 blur-2xl" />
          <motion.div
            animate={{ boxShadow: ["0 0 0px rgba(76,194,255,0)", "0 0 36px rgba(76,194,255,0.35)", "0 0 0px rgba(76,194,255,0)"] }}
            transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
            className="relative flex h-20 w-20 items-center justify-center rounded-2xl border border-signal/30 bg-surface"
          >
            <ShieldCheck className="h-11 w-11 text-signal" strokeWidth={1.4} />
          </motion.div>
        </div>
        <h1 className="text-xl font-bold tracking-[0.34em] text-ink">SENTINEL</h1>
        <p className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.3em] text-ink-3">Security Intelligence Platform</p>
      </motion.div>

      <div className="absolute bottom-14 w-64">
        {STEPS.map((s, i) => (
          <motion.div
            key={s}
            initial={{ opacity: 0, x: -6 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.25 + i * 0.35 }}
            className="flex items-center gap-2.5 py-1"
          >
            <span className={`h-1 w-1 rounded-full ${i < 2 ? "bg-signal" : "bg-ink-3"}`} style={{ animation: i === 2 ? "pulse-dot 1.2s ease-in-out infinite" : undefined }} />
            <span className={`font-mono text-[11px] ${i < 3 ? "text-ink-2" : "text-ink-3"}`}>{s}</span>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
