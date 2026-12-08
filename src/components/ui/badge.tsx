import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { Severity } from "@/types";
import { severityMeta } from "@/lib/meta";

export function Badge({ className, children, tone = "neutral" }: { className?: string; children: ReactNode; tone?: "neutral" | "signal" | "ok" | "warn" | "critical" | "violet" }) {
  const tones = {
    neutral: "bg-surface-2 text-ink-2 border-edge-strong",
    signal: "bg-signal/10 text-signal border-signal/30",
    ok: "bg-ok/10 text-ok border-ok/30",
    warn: "bg-warn/10 text-warn border-warn/30",
    critical: "bg-critical/10 text-critical border-critical/30",
    violet: "bg-violet/10 text-violet border-violet/30",
  };
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] font-medium whitespace-nowrap", tones[tone], className)}>
      {children}
    </span>
  );
}

export function SeverityBadge({ severity, className }: { severity: Severity; className?: string }) {
  const m = severityMeta(severity);
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-md border px-1.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide", m.bg, m.text, m.border, className)}>
      <span className={cn("h-1.5 w-1.5 rounded-full", m.color === "text-critical" ? "bg-critical" : m.color === "text-high" ? "bg-high" : m.color === "text-medium" ? "bg-medium" : m.color === "text-low" ? "bg-low" : "bg-ink-3")} />
      {m.label}
    </span>
  );
}

export function StatusChip({ chip, dot, label, className }: { chip?: string; dot?: string; label: string; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-md border px-1.5 py-0.5 text-[11px] font-medium whitespace-nowrap", chip ?? "bg-surface-2 text-ink-2 border-edge-strong", className)}>
      {dot ? <span className={cn("h-1.5 w-1.5 rounded-full", dot)} /> : null}
      {label}
    </span>
  );
}

export function Tag({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center rounded border border-edge bg-surface-2 px-1.5 py-0.5 font-mono text-[10px] text-ink-2", className)}>
      {children}
    </span>
  );
}
