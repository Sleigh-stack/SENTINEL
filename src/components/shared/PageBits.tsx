import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/core";
import { Sparkline } from "@/components/charts/Sparkline";

export function PageHeader({ title, sub, right }: { title: string; sub?: string; right?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-ink lg:text-2xl">{title}</h1>
        {sub ? <p className="mt-1 text-[13px] text-ink-3">{sub}</p> : null}
      </div>
      {right ? <div className="flex items-center gap-2">{right}</div> : null}
    </div>
  );
}

export function StatCard({
  label,
  value,
  icon,
  delta,
  deltaInvert,
  spark,
  sparkColor,
  to,
  tone,
  footer,
}: {
  label: string;
  value: ReactNode;
  icon?: ReactNode;
  delta?: number;
  deltaInvert?: boolean;
  spark?: number[];
  sparkColor?: string;
  to?: string;
  tone?: "danger" | "warn" | "ok" | "signal" | "violet";
  footer?: ReactNode;
}) {
  const tones = {
    danger: "text-critical",
    warn: "text-warn",
    ok: "text-ok",
    signal: "text-signal",
    violet: "text-violet",
  };
  const inner = (
    <Card className="group h-full transition-colors hover:border-edge-strong">
      <div className="flex items-start justify-between px-5 pt-4">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-3">{label}</p>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className={cn("font-mono text-[28px] font-semibold leading-none tabular tracking-tight text-ink", tone && tones[tone])}>{value}</span>
          </div>
        </div>
        {icon ? <div className={cn("flex h-8 w-8 items-center justify-center rounded-lg border border-edge bg-surface-2", tone && tones[tone])}>{icon}</div> : null}
      </div>
      <div className="mt-3 flex items-end justify-between gap-2 px-5 pb-4">
        {spark ? (
          <div className="mb-1">
            <Sparkline points={spark} color={sparkColor ?? "rgb(var(--c-signal))"} width={92} height={30} />
          </div>
        ) : (
          <span />
        )}
        <div className="text-right">
          {delta !== undefined ? (
            <span
              className={cn(
                "font-mono text-xs tabular",
                delta > 0 ? (deltaInvert ? "text-critical" : "text-ok") : delta < 0 ? (deltaInvert ? "text-ok" : "text-critical") : "text-ink-3",
              )}
            >
              {delta > 0 ? "▲" : delta < 0 ? "▼" : "•"} {Math.abs(delta)}
            </span>
          ) : null}
          {footer ? <p className="mt-0.5 text-[10px] text-ink-3">{footer}</p> : null}
        </div>
      </div>
    </Card>
  );
  if (to) {
    return (
      <Link to={to} className="block">
        {inner}
      </Link>
    );
  }
  return inner;
}

export function SectionShell({
  title,
  subtitle,
  right,
  children,
  className,
  bodyClassName,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  right?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <Card className={cn("flex h-full flex-col", className)}>
      <div className="flex items-center justify-between gap-3 border-b border-edge px-5 py-3">
        <div className="min-w-0">
          <h3 className="truncate text-[13px] font-semibold tracking-tight text-ink">{title}</h3>
          {subtitle ? <p className="truncate text-xs text-ink-3">{subtitle}</p> : null}
        </div>
        {right}
      </div>
      <div className={cn("min-h-0 flex-1", bodyClassName)}>{children}</div>
    </Card>
  );
}

export function ViewAll({ to, children = "View all" }: { to: string; children?: ReactNode }) {
  return (
    <Link to={to} className="inline-flex items-center gap-0.5 text-xs font-medium text-signal transition-colors hover:text-[#8ad9ff]">
      {children}
      <ChevronRight className="h-3 w-3" />
    </Link>
  );
}
