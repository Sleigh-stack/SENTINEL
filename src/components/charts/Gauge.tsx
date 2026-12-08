import { motion } from "framer-motion";

export function Gauge({
  value,
  color,
  label,
  sub,
  size = 190,
  glow,
}: {
  value: number;
  color: string;
  label?: string;
  sub?: string;
  size?: number;
  glow?: boolean;
}) {
  const W = size;
  const H = size * 0.62;
  const cx = W / 2;
  const cy = H - 4;
  const r = W * 0.4;
  const start = Math.PI;
  const end = 0;
  const angle = (v: number) => start - (v / 100) * Math.PI;

  const bg = describe(cx, cy, r, start, end);
  const arc = describe(cx, cy, r, start, angle(value));

  function polar(c: number, yc: number, rad: number, a: number) {
    return { x: c + rad * Math.cos(a), y: yc + rad * Math.sin(a) };
  }
  function describe(c: number, yc: number, rad: number, a0: number, a1: number) {
    const p0 = polar(c, yc, rad, a0);
    const p1 = polar(c, yc, rad, a1);
    const large = Math.abs(a0 - a1) > Math.PI ? 1 : 0;
    return `M ${p0.x} ${p0.y} A ${rad} ${rad} 0 ${large} 0 ${p1.x} ${p1.y}`;
  }

  const tip = polar(cx, cy, r, angle(value));
  const tipOuter = polar(cx, cy, r + 6, angle(value));

  return (
    <div className="relative inline-flex flex-col items-center" style={{ width: W }}>
      <svg width={W} height={H} className={glow ? undefined : undefined}>
        <defs>
          <linearGradient id="gauge-grad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={color} stopOpacity="0.55" />
            <stop offset="100%" stopColor={color} />
          </linearGradient>
        </defs>
        <path d={bg} fill="none" stroke="rgb(var(--c-elevated))" strokeWidth="9" strokeLinecap="round" />
        <motion.path
          d={arc}
          fill="none"
          stroke="url(#gauge-grad)"
          strokeWidth="9"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: value / 100 }}
          transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1], delay: 0.15 }}
          style={glow ? { filter: `drop-shadow(0 0 8px ${color}55)` } : undefined}
        />
        {value > 0 && (
          <g>
            <line x1={tip.x} y1={tip.y} x2={tipOuter.x} y2={tipOuter.y} stroke={color} strokeWidth="3" strokeLinecap="round" />
          </g>
        )}
      </svg>
      <div className="-mt-3 flex flex-col items-center">
        <span className="font-mono text-3xl font-semibold tabular tracking-tight text-ink" style={{ textShadow: `0 0 24px ${color}44` }}>
          {value}
        </span>
        {label ? <span className="mt-0.5 text-[11px] font-medium uppercase tracking-widest text-ink-3">{label}</span> : null}
        {sub ? <span className="mt-0.5 text-xs text-ink-2">{sub}</span> : null}
      </div>
    </div>
  );
}
