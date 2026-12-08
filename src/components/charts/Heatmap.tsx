import { useMemo, useState } from "react";
import type { Detection } from "@/types";
import { NOW, DAY, HOUR } from "@/lib/time";

export function ActivityHeatmap({ detections, className }: { detections: Detection[]; className?: string }) {
  const [hover, setHover] = useState<{ day: number; hour: number } | null>(null);

  const grid = useMemo(() => {
    const cells: number[][] = Array.from({ length: 7 }, () => Array(24).fill(0));
    const dayStart = new Date(NOW);
    dayStart.setHours(0, 0, 0, 0);
    const todayIndex = Math.floor((NOW - dayStart.getTime()) / DAY);
    for (const d of detections) {
      const t = new Date(d.timestamp).getTime();
      const daysBack = Math.floor((dayStart.getTime() - t) / DAY);
      if (daysBack < 0 || daysBack > 6) continue;
      const row = 6 - daysBack; // today last
      const hour = new Date(t).getHours();
      cells[row][hour]++;
    }
    const max = Math.max(1, ...cells.flat());
    return { cells, max, dayStart, todayIndex };
  }, [detections]);

  const dayLabels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const hourLabels = [0, 6, 12, 18];

  return (
    <div className={className}>
      <div className="flex gap-1.5">
        <div className="w-8" />
        <div className="grid flex-1 grid-cols-24 gap-1">
          {hourLabels.map((h) => (
            <span key={h} className="col-span-6 text-center font-mono text-[9px] text-ink-3">
              {String(h).padStart(2, "0")}
            </span>
          ))}
        </div>
      </div>
      <div className="mt-1.5 space-y-1.5">
        {grid.cells.map((row, di) => (
          <div key={di} className="flex items-center gap-1.5">
            <span className="w-8 font-mono text-[9px] text-ink-3">{dayLabels[(grid.dayStart.getDay() + di - grid.todayIndex + 14) % 7]}</span>
            <div className="grid flex-1 grid-cols-24 gap-1">
              {row.map((v, hi) => {
                const alpha = v === 0 ? 0.06 : 0.18 + (v / grid.max) * 0.82;
                const active = hover?.day === di && hover?.hour === hi;
                return (
                  <div
                    key={hi}
                    onMouseEnter={() => setHover({ day: di, hour: hi })}
                    onMouseLeave={() => setHover(null)}
                    className="h-3.5 cursor-pointer rounded-[3px] transition-transform hover:scale-110"
                    style={{
                      background: v === 0 ? "rgb(var(--c-elevated))" : `rgba(76,194,255,${alpha})`,
                      outline: active ? "1px solid rgb(var(--c-signal))" : undefined,
                    }}
                    title={`${v} detections`}
                  />
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-2 flex items-center justify-end gap-1.5 text-[10px] text-ink-3">
        <span>fewer</span>
        {[0.15, 0.35, 0.55, 0.8, 1].map((a) => (
          <span key={a} className="h-2.5 w-2.5 rounded-[3px]" style={{ background: `rgba(76,194,255,${a})` }} />
        ))}
        <span>more</span>
      </div>
      {hover ? (
        <p className="mt-1 text-[11px] text-ink-2">
          <span className="font-mono text-ink">{grid.cells[hover.day][hover.hour]}</span> detections ·{" "}
          <span className="font-mono text-ink-2">{String(hover.hour).padStart(2, "0")}:00</span>
        </p>
      ) : null}
    </div>
  );
}
