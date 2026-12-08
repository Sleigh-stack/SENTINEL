import { useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export interface AreaSeries {
  name: string;
  color: string;
  points: number[];
}

function smoothPath(pts: { x: number; y: number }[]): string {
  if (pts.length < 2) return "";
  let d = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p2.x} ${p2.y}`;
  }
  return d;
}

export function AreaChart({
  series,
  labels,
  height = 200,
  yFormat,
  xTickCount = 5,
  yTicks = 4,
  fillOpacity = 0.14,
  className,
}: {
  series: AreaSeries[];
  labels: string[];
  height?: number;
  yFormat?: (v: number) => string;
  xTickCount?: number;
  yTicks?: number;
  fillOpacity?: number;
  className?: string;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [mouseX, setMouseX] = useState(0);

  const W = 720;
  const H = height;
  const PAD = { top: 12, right: 10, bottom: 22, left: 34 };

  const { paths, xAt, yMax } = useMemo(() => {
    const n = labels.length;
    const all = series.flatMap((s) => s.points);
    const max = Math.max(1, ...all);
    const yMax = Math.ceil((max * 1.12) / (max > 20 ? 5 : 10)) * (max > 20 ? 5 : 10);
    const x = (i: number) => PAD.left + (i / Math.max(1, n - 1)) * (W - PAD.left - PAD.right);
    const y = (v: number) => PAD.top + (1 - v / yMax) * (H - PAD.top - PAD.bottom);
    const paths = series.map((s) => {
      const pts = s.points.map((v, i) => ({ x: x(i), y: y(v) }));
      return { line: smoothPath(pts), area: `${smoothPath(pts)} L ${x(n - 1)} ${H - PAD.bottom} L ${x(0)} ${H - PAD.bottom} Z`, color: s.color, name: s.name, pts };
    });
    return { paths, xAt: x, yMax };
  }, [series, labels, H]);

  const xTicks = useMemo(() => {
    const step = Math.max(1, Math.floor(labels.length / xTickCount));
    const out: { i: number; label: string }[] = [];
    for (let i = 0; i < labels.length; i += step) out.push({ i, label: labels[i] });
    if (out[out.length - 1]?.i !== labels.length - 1) out.push({ i: labels.length - 1, label: labels[labels.length - 1] });
    return out;
  }, [labels, xTickCount]);

  const yTicksArr = useMemo(() => Array.from({ length: yTicks + 1 }, (_, i) => (yMax / yTicks) * i), [yMax, yTicks]);

  function onMove(e: React.MouseEvent) {
    const rect = wrapRef.current?.getBoundingClientRect();
    if (!rect) return;
    const px = e.clientX - rect.left;
    const ratio = (px - PAD.left) / (W - PAD.left - PAD.right);
    const idx = Math.round(ratio * (labels.length - 1));
    setHover(Math.max(0, Math.min(labels.length - 1, idx)));
    setMouseX(px);
  }

  return (
    <div ref={wrapRef} className={cn("relative w-full select-none", className)} onMouseMove={onMove} onMouseLeave={() => setHover(null)}>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ height: "auto" }}>
        <defs>
          {series.map((s, i) => (
            <linearGradient key={i} id={`area-fill-${i}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={s.color} stopOpacity={fillOpacity} />
              <stop offset="100%" stopColor={s.color} stopOpacity="0" />
            </linearGradient>
          ))}
        </defs>

        {yTicksArr.map((v, i) => (
          <g key={i}>
            <line x1={PAD.left} x2={W - PAD.right} y1={PAD.top + (1 - v / yMax) * (H - PAD.top - PAD.bottom)} y2={PAD.top + (1 - v / yMax) * (H - PAD.top - PAD.bottom)} stroke="rgb(var(--c-edge))" strokeDasharray={i === 0 ? undefined : "3 4"} strokeWidth="1" />
            <text x={PAD.left - 6} y={PAD.top + (1 - v / yMax) * (H - PAD.top - PAD.bottom) + 3} textAnchor="end" className="fill-ink-3" fontSize="9.5" fontFamily="JetBrains Mono Variable, monospace">
              {yFormat ? yFormat(v) : Math.round(v)}
            </text>
          </g>
        ))}

        {paths.map((p, i) => (
          <g key={i}>
            <path d={p.area} fill={`url(#area-fill-${i})`} />
            <path d={p.line} fill="none" stroke={p.color} strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" />
          </g>
        ))}

        {hover !== null ? (
          <g>
            <line x1={xAt(hover)} x2={xAt(hover)} y1={PAD.top} y2={H - PAD.bottom} stroke="rgb(var(--c-ink-3) / 0.5)" strokeWidth="1" strokeDasharray="3 3" />
            {paths.map((p, i) => (
              <circle key={i} cx={xAt(hover)} cy={p.pts[hover].y} r="3.5" fill={p.color} stroke="#0b0f17" strokeWidth="2" />
            ))}
          </g>
        ) : null}

        {xTicks.map((t) => (
          <text key={t.i} x={xAt(t.i)} y={H - 6} textAnchor={t.i === 0 ? "start" : t.i === labels.length - 1 ? "end" : "middle"} className="fill-ink-3" fontSize="9.5" fontFamily="JetBrains Mono Variable, monospace">
            {t.label}
          </text>
        ))}
      </svg>

      {hover !== null ? (
        <div
          className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-lg border border-edge-strong bg-elevated/95 px-2.5 py-1.5 shadow-float backdrop-blur"
          style={{ left: Math.min(Math.max(mouseX, 70), (wrapRef.current?.clientWidth ?? 200) - 70) }}
        >
          <p className="mb-1 font-mono text-[10px] text-ink-3">{labels[hover]}</p>
          {series.map((s, i) => (
            <div key={i} className="flex items-center gap-1.5 text-[11px]">
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: s.color }} />
              <span className="text-ink-2">{s.name}</span>
              <span className="ml-auto pl-3 font-mono text-ink tabular">{Math.round(s.points[hover])}</span>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
