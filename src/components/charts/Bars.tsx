import { useState } from "react";
import { cn } from "@/lib/utils";

export interface BarDatum {
  label: string;
  value: number;
  color?: string;
  sub?: string;
}

export function Bars({
  data,
  height = 160,
  valueFormat,
  className,
}: {
  data: BarDatum[];
  height?: number;
  valueFormat?: (v: number) => string;
  className?: string;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => d.value));
  const W = 560;
  const H = height;
  const PAD = { top: 16, bottom: 22, left: 6, right: 6 };
  const gap = 0.28;
  const bw = (W - PAD.left - PAD.right) / data.length;

  return (
    <div className={cn("w-full select-none", className)}>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
        {[0, 0.5, 1].map((f) => (
          <line
            key={f}
            x1={PAD.left}
            x2={W - PAD.right}
            y1={PAD.top + f * (H - PAD.top - PAD.bottom)}
            y2={PAD.top + f * (H - PAD.top - PAD.bottom)}
            stroke="rgb(var(--c-edge))"
            strokeDasharray="3 4"
          />
        ))}
        {data.map((d, i) => {
          const bh = (d.value / max) * (H - PAD.top - PAD.bottom);
          const x = PAD.left + i * bw + bw * gap;
          const y = H - PAD.bottom - bh;
          const active = hover === i;
          const color = d.color ?? "rgb(var(--c-signal))";
          return (
            <g key={i} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} className="cursor-default">
              <rect x={x - 2} y={PAD.top} width={bw * (1 - 2 * gap) + 4} height={H - PAD.top - PAD.bottom} fill="transparent" />
              <rect
                x={x}
                y={y}
                width={bw * (1 - 2 * gap)}
                height={bh}
                rx="2.5"
                fill={color}
                opacity={active ? 1 : 0.62}
                style={active ? { filter: `drop-shadow(0 0 6px ${color}66)` } : undefined}
              />
              <text x={x + (bw * (1 - 2 * gap)) / 2} y={H - 7} textAnchor="middle" className={active ? "fill-ink" : "fill-ink-3"} fontSize="9" fontFamily="JetBrains Mono Variable, monospace">
                {d.label}
              </text>
              {active && (
                <text x={x + (bw * (1 - 2 * gap)) / 2} y={Math.max(y - 4, 12)} textAnchor="middle" className="fill-ink" fontSize="10" fontFamily="JetBrains Mono Variable, monospace">
                  {valueFormat ? valueFormat(d.value) : d.value}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
