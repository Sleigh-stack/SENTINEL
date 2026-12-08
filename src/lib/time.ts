/** Fixed reference "now" so generated timestamps are stable within a session. */
export const NOW = Date.now();

export const MIN = 60_000;
export const HOUR = 3_600_000;
export const DAY = 86_400_000;

export function ago(ms: number): string {
  return new Date(NOW - ms).toISOString();
}

export function isoAt(msFromNow: number): string {
  return new Date(NOW - msFromNow).toISOString();
}

export function formatRelative(iso: string): string {
  const diff = NOW - new Date(iso).getTime();
  if (diff < MIN) return "just now";
  if (diff < HOUR) return `${Math.max(1, Math.floor(diff / MIN))}m ago`;
  if (diff < DAY) return `${Math.floor(diff / HOUR)}h ago`;
  if (diff < 7 * DAY) return `${Math.floor(diff / DAY)}d ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit", hour12: false });
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

export function formatDateTime(iso: string): string {
  return `${formatDate(iso)} · ${formatTime(iso)}`;
}

/** Label for a duration in ms, e.g. "3d 4h". */
export function formatDuration(ms: number): string {
  const d = Math.floor(ms / DAY);
  const h = Math.floor((ms % DAY) / HOUR);
  const m = Math.floor((ms % HOUR) / MIN);
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}
