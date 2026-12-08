import { useState, type ReactNode } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

export interface TabDef {
  key: string;
  label: ReactNode;
  badge?: number | string;
  content: ReactNode;
}

export function Tabs({ tabs, defaultKey, className, tabClassName }: { tabs: TabDef[]; defaultKey?: string; className?: string; tabClassName?: string }) {
  const [active, setActive] = useState(defaultKey ?? tabs[0]?.key);
  const current = tabs.find((t) => t.key === active) ?? tabs[0];

  return (
    <div className={cn("flex h-full flex-col", className)}>
      <div className={cn("flex gap-1 overflow-x-auto thin-scroll border-b border-edge px-3", tabClassName)}>
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setActive(t.key)}
            className={cn(
              "relative flex items-center gap-1.5 px-3 py-2.5 text-[13px] font-medium whitespace-nowrap transition-colors",
              active === t.key ? "text-ink" : "text-ink-3 hover:text-ink-2",
            )}
          >
            {t.label}
            {t.badge !== undefined ? (
              <span className="rounded bg-surface-2 px-1 font-mono text-[10px] text-ink-2 tabular">{t.badge}</span>
            ) : null}
            {active === t.key ? (
              <motion.span
                layoutId="tab-underline"
                className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-signal"
                transition={{ type: "spring", stiffness: 500, damping: 40 }}
              />
            ) : null}
          </button>
        ))}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto thin-scroll">{current.content}</div>
    </div>
  );
}
