import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronDown, ChevronRight, Radar } from "lucide-react";
import { useSentinelStore } from "@/store/useSentinelStore";
import type { DetectionStatus, DetectionType, Severity } from "@/types";
import { Card } from "@/components/ui/core";
import { PageHeader, StatCard } from "@/components/shared/PageBits";
import { SearchInput, Select, ToggleChip } from "@/components/ui/inputs";
import { SeverityBadge, StatusChip, Tag } from "@/components/ui/badge";
import { DETECTION_STATUS_META, DETECTION_TYPE_META, severityHex } from "@/lib/meta";
import { formatDateTime, formatRelative } from "@/lib/time";
import { cn } from "@/lib/utils";
import { AnimatePresence, motion } from "framer-motion";

export function DetectionsPage() {
  const detections = useSentinelStore((s) => s.detections);
  const setStatus = useSentinelStore((s) => s.setDetectionStatus);
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [sev, setSev] = useState<Severity | "all">("all");
  const [status, setStatusFilter] = useState<DetectionStatus | "all">("all");
  const [type, setType] = useState<DetectionType | "all">("all");
  const [expanded, setExpanded] = useState<string | null>(null);

  const rows = useMemo(() => {
    const ql = q.toLowerCase();
    return [...detections]
      .filter((d) => {
        if (sev !== "all" && d.severity !== sev) return false;
        if (status !== "all" && d.status !== status) return false;
        if (type !== "all" && d.type !== type) return false;
        if (ql && !`${d.title} ${d.id} ${d.source} ${d.mitreTechnique} ${d.userAccount ?? ""}`.toLowerCase().includes(ql)) return false;
        return true;
      })
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  }, [detections, q, sev, status, type]);

  const counts = useMemo(() => ({
    total: detections.length,
    new: detections.filter((d) => d.status === "new").length,
    investigating: detections.filter((d) => d.status === "investigating").length,
    resolved: detections.filter((d) => d.status === "resolved").length,
    fp: detections.filter((d) => d.status === "false-positive").length,
    critical: detections.filter((d) => d.severity === "critical" && d.status !== "false-positive").length,
  }), [detections]);

  return (
    <div>
      <PageHeader title="Detections" sub="Security telemetry feed" right={<div className="hidden items-center gap-2 rounded-lg border border-edge bg-surface-2 px-3 py-1.5 font-mono text-xs text-ink-2 md:flex"><Radar className="h-3.5 w-3.5 text-signal" /> {detections.length} events · 7d window</div>} />

      <div className="mb-4 grid grid-cols-2 gap-3 xl:grid-cols-5">
        <StatCard label="Total (7d)" value={counts.total} icon={<Radar className="h-4 w-4" />} tone="signal" />
        <StatCard label="Awaiting Triage" value={counts.new} icon={<Radar className="h-4 w-4" />} tone="danger" to="/detections" />
        <StatCard label="Investigating" value={counts.investigating} icon={<Radar className="h-4 w-4" />} tone="warn" />
        <StatCard label="Critical / High" value={counts.critical} icon={<Radar className="h-4 w-4" />} tone="danger" />
        <div className="hidden xl:block"><StatCard label="False positives" value={counts.fp} icon={<Radar className="h-4 w-4" />} tone="ok" /></div>
      </div>

      <Card>
        <div className="flex flex-wrap items-center gap-2 border-b border-edge px-4 py-3">
          <SearchInput value={q} onChange={setQ} placeholder="Search title, source, technique, account…" className="w-full sm:w-80" />
          <div className="ml-auto flex flex-wrap items-center gap-1.5">
            <Select value={sev} onChange={(e) => setSev(e.target.value as Severity | "all")} className="h-7.5 w-32 text-xs">
              <option value="all">All severities</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </Select>
            <Select value={status} onChange={(e) => setStatusFilter(e.target.value as DetectionStatus | "all")} className="h-7.5 w-36 text-xs">
              <option value="all">All statuses</option>
              <option value="new">New</option>
              <option value="triaged">Triaged</option>
              <option value="investigating">Investigating</option>
              <option value="resolved">Resolved</option>
              <option value="false-positive">False positive</option>
            </Select>
            <Select value={type} onChange={(e) => setType(e.target.value as DetectionType | "all")} className="h-7.5 w-44 text-xs">
              <option value="all">All types</option>
              {(Object.keys(DETECTION_TYPE_META) as DetectionType[]).map((t) => (
                <option key={t} value={t}>{DETECTION_TYPE_META[t].label}</option>
              ))}
            </Select>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 px-4 py-2.5">
          {(["all", "new", "triaged", "investigating", "resolved", "false-positive"] as const).map((s) => (
            <ToggleChip key={s} active={status === s} onClick={() => setStatusFilter(s)} className="text-[11px]">
              {s === "all" ? "All" : s === "false-positive" ? "FP" : s}
            </ToggleChip>
          ))}
          <span className="ml-auto self-center font-mono text-[10px] text-ink-3">{rows.length} results</span>
        </div>

        <div className="divide-y divide-edge">
          {rows.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-ink-3">No detections match the current filters.</p>
          ) : (
            rows.map((d, i) => {
              const T = DETECTION_TYPE_META[d.type];
              const open = expanded === d.id;
              const prev = rows[i - 1];
              const newDay = !prev || new Date(prev.timestamp).toDateString() !== new Date(d.timestamp).toDateString();
              return (
                <div key={d.id}>
                  {newDay ? (
                    <div className="flex items-center gap-2 bg-surface-2/60 px-5 py-1.5">
                      <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-3">
                        {new Date(d.timestamp).toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" })}
                      </span>
                      <span className="h-px flex-1 bg-edge" />
                    </div>
                  ) : null}
                  <div
                    className="group cursor-pointer px-4 py-3 transition-colors hover:bg-surface-2/50"
                    onClick={() => setExpanded(open ? null : d.id)}
                  >
                    <div className="flex items-center gap-3">
                      <span className="relative flex h-2 w-2 shrink-0">
                        {d.status === "new" ? (
                          <span className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-50" style={{ background: severityHex(d.severity) }} />
                        ) : null}
                        <span className="relative inline-flex h-2 w-2 rounded-full" style={{ background: severityHex(d.severity) }} />
                      </span>
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-edge bg-surface-2" style={{ color: T.color }}>
                        <T.icon className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className={cn("truncate text-[13px] font-medium", d.status === "false-positive" ? "text-ink-3 line-through" : "text-ink group-hover:text-signal")}>{d.title}</p>
                        <p className="truncate font-mono text-[10px] text-ink-3">
                          {d.id} · {d.source} · {d.mitreTactic} · {formatRelative(d.timestamp)}
                        </p>
                      </div>
                      <SeverityBadge severity={d.severity} />
                      <StatusChip {...DETECTION_STATUS_META[d.status]} label={DETECTION_STATUS_META[d.status].label} />
                      <ChevronDown className={cn("h-4 w-4 shrink-0 text-ink-3 transition-transform", open && "rotate-180")} />
                    </div>
                    <AnimatePresence initial={false}>
                      {open ? (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                          className="overflow-hidden"
                        >
                          <div className="mt-3 grid grid-cols-1 gap-3 rounded-lg border border-edge bg-surface-2/40 p-3.5 md:grid-cols-3">
                            <div className="md:col-span-2">
                              <p className="text-xs leading-relaxed text-ink-2">{d.description}</p>
                              <div className="mt-2.5 flex flex-wrap gap-1.5">
                                <Tag>{d.mitreId} {d.mitreTechnique}</Tag>
                                {d.userAccount ? <Tag>user: {d.userAccount}</Tag> : null}
                                {d.assetId ? <Tag>{d.assetId.toUpperCase()}</Tag> : null}
                                {d.incidentId ? <Tag className="border-critical/30 text-critical">{d.incidentId}</Tag> : null}
                              </div>
                              {d.indicators.length > 0 ? (
                                <div className="mt-2.5 flex flex-wrap gap-1.5">
                                  {d.indicators.map((ind) => <span key={ind} className="font-mono text-[10px] text-signal">{ind}</span>)}
                                </div>
                              ) : null}
                            </div>
                            <div className="space-y-1.5">
                              <div className="flex justify-between text-[11px]"><span className="text-ink-3">Confidence</span><span className="font-mono text-ink">{d.confidence}%</span></div>
                              <div className="flex justify-between text-[11px]"><span className="text-ink-3">Source</span><span className="text-ink-2">{d.source}</span></div>
                              <div className="flex justify-between text-[11px]"><span className="text-ink-3">Time</span><span className="font-mono text-[10.5px] text-ink-2">{formatDateTime(d.timestamp)}</span></div>
                              <div className="flex gap-1.5 pt-1.5">
                                <button
                                  className="rounded-md border border-edge-strong bg-surface-2 px-2 py-1 text-[11px] text-ink-2 transition-colors hover:text-ink"
                                  onClick={(e) => { e.stopPropagation(); setExpanded(null); navigate(`/detections/${d.id}`); }}
                                >
                                  Detail <ChevronRight className="inline h-3 w-3" />
                                </button>
                                {d.status !== "resolved" ? (
                                  <button
                                    className="rounded-md border border-ok/30 bg-ok/10 px-2 py-1 text-[11px] text-ok transition-colors hover:bg-ok/15"
                                    onClick={(e) => { e.stopPropagation(); setStatus(d.id, "resolved"); }}
                                  >
                                    Resolve
                                  </button>
                                ) : null}
                                {d.status !== "false-positive" ? (
                                  <button
                                    className="rounded-md border border-edge-strong bg-surface-2 px-2 py-1 text-[11px] text-ink-3 transition-colors hover:text-ink"
                                    onClick={(e) => { e.stopPropagation(); setStatus(d.id, "false-positive"); }}
                                  >
                                    Mark FP
                                  </button>
                                ) : null}
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      ) : null}
                    </AnimatePresence>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </Card>
    </div>
  );
}
