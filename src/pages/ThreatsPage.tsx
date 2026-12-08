import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, Crosshair, ShieldAlert } from "lucide-react";
import { useSentinelStore } from "@/store/useSentinelStore";
import { Card, CardBody, CardHeader } from "@/components/ui/core";
import { PageHeader } from "@/components/shared/PageBits";
import { SearchInput, Select } from "@/components/ui/inputs";
import { Badge, Tag } from "@/components/ui/badge";
import { MOTIVATION_META } from "@/lib/meta";
import { formatRelative } from "@/lib/time";
import { cn } from "@/lib/utils";

const SOPH_ORDER: Record<string, number> = { low: 0, moderate: 1, high: 2, advanced: 3 };
const SOPH_COLOR: Record<string, string> = { low: "#94a0b4", moderate: "#ffcd5c", high: "#ff9f43", advanced: "#ff5266" };

export function ThreatsPage() {
  const actors = useSentinelStore((s) => s.actors);
  const indicators = useSentinelStore((s) => s.indicators);
  const patterns = useSentinelStore((s) => s.patterns);
  const detections = useSentinelStore((s) => s.detections);
  const [q, setQ] = useState("");
  const [mot, setMot] = useState("all");

  const filtered = useMemo(() => {
    const ql = q.toLowerCase();
    return [...actors]
      .filter((a) => (mot === "all" || a.motivation === mot) && (!ql || `${a.name} ${a.aliases.join(" ")} ${a.origin} ${a.targeting.join(" ")}`.toLowerCase().includes(ql)))
      .sort((a, b) => b.observedDetections - a.observedDetections);
  }, [actors, q, mot]);

  return (
    <div>
      <PageHeader title="Threat Intelligence" sub="Actors, campaigns and indicators of compromise" right={<div className="hidden items-center gap-2 rounded-lg border border-edge bg-surface-2 px-3 py-1.5 font-mono text-xs text-ink-2 md:flex"><Crosshair className="h-3.5 w-3.5 text-critical" /> {indicators.length} indicators · {patterns.length} TTPs</div>} />

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card className="px-4 py-3.5"><p className="text-[10px] font-semibold uppercase tracking-wider text-ink-3">Tracked actors</p><p className="mt-1 font-mono text-2xl font-semibold tabular text-ink">{actors.length}</p></Card>
        <Card className="px-4 py-3.5"><p className="text-[10px] font-semibold uppercase tracking-wider text-ink-3">Active campaigns</p><p className="mt-1 font-mono text-2xl font-semibold tabular text-ink">{actors.reduce((a, x) => a + x.campaigns.filter((c) => c.status === "active").length, 0)}</p></Card>
        <Card className="px-4 py-3.5"><p className="text-[10px] font-semibold uppercase tracking-wider text-ink-3">Malicious indicators</p><p className="mt-1 font-mono text-2xl font-semibold tabular text-critical">{indicators.filter((i) => i.threatLevel === "malicious").length}</p></Card>
        <Card className="px-4 py-3.5"><p className="text-[10px] font-semibold uppercase tracking-wider text-ink-3">Correlated detections</p><p className="mt-1 font-mono text-2xl font-semibold tabular text-signal">{detections.filter((d) => d.indicators.length > 0).length}</p></Card>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <SearchInput value={q} onChange={setQ} placeholder="Search actors, aliases, targeting…" className="w-full sm:w-72" />
        <Select value={mot} onChange={(e) => setMot(e.target.value)} className="h-8 w-40 text-xs">
          <option value="all">All motivations</option>
          <option value="financial">Financial</option>
          <option value="espionage">Espionage</option>
          <option value="state-sponsored">State-sponsored</option>
        </Select>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((a) => {
          const activeCampaigns = a.campaigns.filter((c) => c.status === "active");
          const actorDetections = detections.filter((d) => d.indicators.some((ind) => a.indicatorIds.includes(ind))).length;
          return (
            <Link key={a.id} to={`/threats/${a.id}`} className="group">
              <Card className="h-full transition-colors hover:border-edge-strong">
                <CardHeader
                  title={<span className="group-hover:text-signal">{a.name}</span>}
                  subtitle={
                    <span className="flex items-center gap-1.5">
                      <span className="h-1.5 w-1.5 rounded-full" style={{ background: MOTIVATION_META[a.motivation]?.color ?? "#94a0b4" }} />
                      {MOTIVATION_META[a.motivation]?.label ?? a.motivation} · {a.origin}
                    </span>
                  }
                  right={<Badge tone={a.sophistication === "advanced" ? "critical" : a.sophistication === "high" ? "warn" : "neutral"}>{a.sophistication}</Badge>}
                />
                <CardBody>
                  <div className="mb-3 flex flex-wrap gap-1">
                    {activeCampaigns.map((c) => (
                      <span key={c.name} className="inline-flex items-center gap-1.5 rounded-md border border-critical/25 bg-critical/8 px-1.5 py-0.5 text-[10.5px] font-medium text-critical">
                        <span className="h-1 w-1 animate-pulse-dot rounded-full bg-critical" /> {c.name}
                      </span>
                    ))}
                    {activeCampaigns.length === 0 ? <span className="text-[11px] text-ink-3">No active campaigns</span> : null}
                  </div>
                  <div className="grid grid-cols-3 gap-2 border-t border-edge pt-3 text-center">
                    <div><p className="font-mono text-sm font-semibold tabular text-ink">{actorDetections + a.observedDetections}</p><p className="text-[9.5px] uppercase tracking-wider text-ink-3">detections</p></div>
                    <div><p className="font-mono text-sm font-semibold tabular text-ink">{a.ttpIds.length}</p><p className="text-[9.5px] uppercase tracking-wider text-ink-3">TTPs</p></div>
                    <div><p className="font-mono text-sm font-semibold tabular text-ink">{a.indicatorIds.length}</p><p className="text-[9.5px] uppercase tracking-wider text-ink-3">IOCs</p></div>
                  </div>
                  <div className="mt-3 flex items-center justify-between text-[10.5px] text-ink-3">
                    <span>Last observed {formatRelative(a.lastObserved)}</span>
                    <span className="inline-flex items-center gap-0.5 text-signal opacity-0 transition-opacity group-hover:opacity-100">Profile <ChevronRight className="h-3 w-3" /></span>
                  </div>
                </CardBody>
              </Card>
            </Link>
          );
        })}
      </div>

      {/* Indicators strip */}
      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Indicator feed" subtitle="Recent IOCs ingested from telemetry and intelligence" right={<span className="font-mono text-[10px] text-ink-3">{indicators.length} total</span>} />
          <div className="max-h-96 overflow-y-auto thin-scroll">
            <table className="w-full text-left">
              <thead className="sticky top-0 bg-surface">
                <tr className="border-b border-edge">
                  <th className="px-4 py-2 text-[10px] font-semibold uppercase tracking-wider text-ink-3">Value</th>
                  <th className="px-4 py-2 text-[10px] font-semibold uppercase tracking-wider text-ink-3">Type</th>
                  <th className="px-4 py-2 text-[10px] font-semibold uppercase tracking-wider text-ink-3">Confidence</th>
                  <th className="px-4 py-2 text-[10px] font-semibold uppercase tracking-wider text-ink-3">Level</th>
                  <th className="px-4 py-2 text-[10px] font-semibold uppercase tracking-wider text-ink-3">Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-edge">
                {indicators.slice(0, 12).map((i) => (
                  <tr key={i.id} className="hover:bg-surface-2/50">
                    <td className="px-4 py-2 font-mono text-[11.5px] text-ink">{i.value}</td>
                    <td className="px-4 py-2"><Tag>{i.type}</Tag></td>
                    <td className="px-4 py-2"><span className="font-mono text-xs tabular" style={{ color: i.confidence > 90 ? "#4ed694" : i.confidence > 75 ? "#ffcd5c" : "#94a0b4" }}>{i.confidence}%</span></td>
                    <td className="px-4 py-2">
                      <span className={cn("text-[11px] font-medium uppercase", i.threatLevel === "malicious" ? "text-critical" : i.threatLevel === "suspicious" ? "text-warn" : "text-ok")}>{i.threatLevel}</span>
                    </td>
                    <td className="px-4 py-2 text-[11px] text-ink-3">{i.source}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
        <Card>
          <CardHeader title="Attack patterns" subtitle="MITRE ATT&CK techniques in play" />
          <div className="max-h-96 overflow-y-auto thin-scroll divide-y divide-edge">
            {patterns.slice(0, 10).map((p) => (
              <div key={p.id} className="flex items-center gap-3 px-4 py-2.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-edge bg-surface-2 text-ink-3"><ShieldAlert className="h-3.5 w-3.5" /></span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium text-ink">{p.name}</p>
                  <p className="font-mono text-[10px] text-ink-3">{p.mitreId} · {p.tactic}</p>
                </div>
                <span className="font-mono text-[10px] text-ink-3">{p.linkedActorIds.length} actors</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
