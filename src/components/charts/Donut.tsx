import { useMemo, useState } from "react";

export interface DonutSegment {
  label: string;
  value: number;
  color: string;
}

export function Donut({
  segments,
  size = 150,
  thickness = 13,
  centerLabel,
  centerSub,
}: {
  segments: DonutSegment[];
  size?: number;
  thickness?: number;
  centerLabel?: string;
  centerSub?: string;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const total = useMemo(() => segments.reduce((a, s) => a + s.value, 0) || 1, [segments]);
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;

  let offset = 0;
  const arcs = segments.map((s, i) => {
    const frac = s.value / total;
    const arc = { ...s, i, start: offset, frac };
    offset += frac;
    return arc;
  });

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgb(var(--c-elevated))" strokeWidth={thickness} />
        {arcs.map((a) => {
          const active = hover === a.i;
          return (
            <circle
              key={a.i}
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke={a.color}
              strokeWidth={active ? thickness + 3 : thickness}
              strokeDasharray={`${a.frac * c - 1.5} ${c - a.frac * c + 1.5}`}
              strokeDashoffset={-a.start * c}
              strokeLinecap="butt"
              opacity={hover === null || active ? 1 : 0.45}
              className="cursor-pointer transition-all duration-200"
              onMouseEnter={() => setHover(a.i)}
              onMouseLeave={() => setHover(null)}
            />
          );
        })}
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        {hover !== null ? (
          <>
            <span className="font-mono text-lg font-semibold tabular text-ink">{arcs[hover].value}</span>
            <span className="max-w-[90px] truncate text-[10px] text-ink-3">{arcs[hover].label}</span>
          </>
        ) : (
          <>
            <span className="font-mono text-lg font-semibold tabular text-ink">{centerLabel ?? total}</span>
            {centerSub ? <span className="text-[10px] text-ink-3">{centerSub}</span> : null}
          </>
        )}
      </div>
    </div>
  );
}

export function Legend({ segments, className }: { segments: DonutSegment[]; className?: string }) {
  const total = segments.reduce((a, s) => a + s.value, 0) || 1;
  return (
    <div className={className}>
      {segments.map((s, i) => (
        <div key={i} className="flex items-center gap-2 py-0.5 text-xs">
          <span className="h-2 w-2 rounded-sm" style={{ background: s.color }} />
          <span className="text-ink-2">{s.label}</span>
          <span className="ml-auto font-mono text-ink-2 tabular">{s.value}</span>
          <span className="w-9 text-right font-mono text-[10px] text-ink-3 tabular">{Math.round((s.value / total) * 100)}%</span>
        </div>
      ))}
    </div>
  );
}
