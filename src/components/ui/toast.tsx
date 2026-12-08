import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, CheckCircle2, Info, ShieldAlert, X } from "lucide-react";
import { useUiStore, type ToastKind } from "@/store/useUiStore";

const META: Record<ToastKind, { icon: typeof Info; color: string }> = {
  success: { icon: CheckCircle2, color: "text-ok" },
  info: { icon: Info, color: "text-signal" },
  warn: { icon: AlertTriangle, color: "text-warn" },
  critical: { icon: ShieldAlert, color: "text-critical" },
};

export function ToastHost() {
  const toasts = useUiStore((s) => s.toasts);
  const dismiss = useUiStore((s) => s.dismissToast);

  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-[90] flex w-80 flex-col gap-2">
      <AnimatePresence>
        {toasts.map((t) => {
          const m = META[t.kind];
          const Icon = m.icon;
          return (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: 24 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="pointer-events-auto flex items-start gap-3 rounded-xl border border-edge-strong bg-elevated/95 p-3.5 shadow-float backdrop-blur"
            >
              <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${m.color}`} />
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold text-ink">{t.title}</p>
                {t.message ? <p className="mt-0.5 text-xs leading-relaxed text-ink-2">{t.message}</p> : null}
              </div>
              <button onClick={() => dismiss(t.id)} className="rounded p-0.5 text-ink-3 hover:text-ink" aria-label="Dismiss">
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
