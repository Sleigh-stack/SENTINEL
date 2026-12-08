import { useMemo } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, CalendarClock, Crosshair, Fingerprint, MapPin, Radar, Target } from "lucide-react";
import { useSentinelStore } from "@/store/useSentinelStore";
import { Card, CardBody, CardHeader, Separator } from "@/components/ui/core";
import { Badge, Tag } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/feedback";
import { Button } from "@/components/ui/button";
import { MOTIVATION_META } from "@/lib/meta";
import { formatRelative } from "@/lib/time";
import { cn } from "@/lib/utils";

const SOPH_COLOR: Record<string, string> = { low: "#94a0b4", moderate: "#ffcd5c", high: "#ff9f43", advanced: "#ff5266" };

export function ThreatDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const store = useSentinelStore();
  const actor = store.actors.find((a) => a.id === id);

  const { ttpList, indicators, detections, incidentLinks } = useMemo(() => {
    if (!actor) return { ttpList: [], indicators: [], detections: [], incidentLinks: [] };
    const ttpList = store.patterns.filter((p) => actor.ttpIds.includes(p.id));
    const indicators = store.indicators.filter((i) => actor.indicatorIds.includes(i.id));
    const detections = store.detections.filter((d) => d.indicators.some((ind) => actor.indicatorIds.includes(ind)));
    const incidentLinks = store.incidents.filter((i) => i.attacker?.toLowerCase().includes(actor.name.toLowerCase().split(" ")[0].toLowerCase()) || i.attacker?.includes(actor.name));
    return { ttpList, indicators, detections, incidentLinks };
  }, [actor, store]);

  if (!actor) {
    return (
      <Card className="mx-auto mt-16 max-w-md">
        <EmptyState title="Actor not found" description="This actor profile is not in the intelligence graph." action={<Button variant="secondary" onClick={() => navigate("/threats")}><ArrowLeft className="h-3.5 w-3.5" /> Back to threats</Button>} />
      </Card>
    );
  }

  const mot = MOTIVATION_META[actor.motivation];

  return (
    <div>
      <button onClick={() => navigate("/threats")} className="mb-3 inline-flex items-center gap-1 text-xs text-ink-3 transition-colors hover:text-ink">
        <ArrowLeft className="h-3.5 w-3.5" /> Threat Intelligence
      </button>

      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-edge bg-surface-2 text-critical">
            <Crosshair className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-ink">{actor.name}</h1>
              <Badge tone="critical">{actor.sophistication} sophistication</Badge>
              <Badge tone="neutral">active since {actor.activeSince}</Badge>
            </div>
            <p className="mt-1 text-xs text-ink-3">
              {actor.aliases.map((a) => `“${a}”`).join(" · ")} · last observed {formatRelative(actor.lastObserved)}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="rounded-lg border border-edge bg-surface-2 px-3.5 py-2 text-center">
            <p className="font-mono text-lg font-semibold leading-none tabular text-critical">{detections.length + actor.observedDetections}</p>
            <p className="mt-1 text-[9.5px] uppercase tracking-wider text-ink-3">detections</p>
          </div>
          <div className="rounded-lg border border-edge bg-surface-2 px-3.5 py-2 text-center">
            <p className="font-mono text-lg font-semibold leading-none tabular text-ink">{actor.indicatorIds.length}</p>
            <p className="mt-1 text-[9.5px] uppercase tracking-wider text-ink-3">IOCs</p>
          </div>
        </div>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <InfoTile icon={MapPin} label="Attribution" value={actor.origin} />
        <InfoTile icon={Target} label="Motivation" value={mot?.label ?? actor.motivation} color={mot?.color} />
        <InfoTile icon={CalendarClock} label="Active since" value={actor.activeSince} mono />
        <InfoTile icon={Fingerprint} label="Sophistication" value={actor.sophistication} color={SOPH_COLOR[actor.sophistication]} mono />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <CardHeader title="Campaigns" subtitle="Observed operations" />
            <CardBody>
              <div className="space-y-2.5">
                {actor.campaigns.map((c) => (
                  <div key={c.name} className="flex items-center gap-3 rounded-lg border border-edge bg-surface-2/40 px-3.5 py-3">
                    <span className={cn("h-2 w-2 shrink-0 rounded-full", c.status === "active" ? "animate-pulse-dot bg-critical" : "bg-ink-3")} />
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-semibold text-ink">{c.name}</p>
                      <p className="truncate text-xs text-ink-3">Targeting {c.target}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-mono text-[10.5px] text-ink-2">{c.timeframe}</p>
                      <p className={cn("text-[10px] font-medium uppercase", c.status === "active" ? "text-critical" : "text-ink-3")}>{c.status}</p>
                    </div>
                  </div>
                ))}
              </div>
              <Separator className="my-4" />
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-ink-3">Targeting profile</p>
              <div className="flex flex-wrap gap-1.5">
                {actor.targeting.map((t) => <Tag key={t}>{t}</Tag>)}
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Indicators of compromise" subtitle={`${indicators.length} attributed IOCs`} />
            <CardBody className="p-0">
              <div className="divide-y divide-edge">
                {indicators.length === 0 ? (
                  <p className="px-5 py-6 text-center text-xs text-ink-3">No attributed indicators.</p>
                ) : (
                  indicators.map((i) => (
                    <div key={i.id} className="flex items-center gap-3 px-5 py-2.5">
                      <span className={cn("h-1.5 w-1.5 rounded-full", i.threatLevel === "malicious" ? "bg-critical" : "bg-warn")} />
                      <span className="min-w-0 flex-1 truncate font-mono text-[11.5px] text-ink">{i.value}</span>
                      <Tag>{i.type}</Tag>
                      <span className="w-14 text-right font-mono text-[10.5px] text-ink-3 tabular">{i.confidence}%</span>
                    </div>
                  ))
                )}
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Tactics, techniques & procedures" subtitle="MITRE ATT&CK mapping" />
            <CardBody className="p-0">
              <div className="divide-y divide-edge">
                {ttpList.map((t) => (
                  <div key={t.id} className="flex items-center gap-3 px-5 py-2.5">
                    <span className="font-mono text-[11px] font-semibold text-signal">{t.mitreId}</span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-ink">{t.name}</p>
                      <p className="truncate text-[10.5px] text-ink-3">{t.tactic}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardBody>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Observed activity" subtitle="Correlated in SENTINEL" />
            <CardBody className="p-0">
              <div className="divide-y divide-edge">
                {detections.slice(0, 5).map((d) => (
                  <Link key={d.id} to={`/detections/${d.id}`} className="block px-4 py-2.5 transition-colors hover:bg-surface-2/50">
                    <p className="truncate text-xs font-medium text-ink hover:text-signal">{d.title}</p>
                    <p className="font-mono text-[10px] text-ink-3">{d.id} · {formatRelative(d.timestamp)}</p>
                  </Link>
                ))}
                {detections.length === 0 ? <p className="px-4 py-5 text-center text-xs text-ink-3">No live correlations.</p> : null}
              </div>
            </CardBody>
          </Card>
          {incidentLinks.length > 0 ? (
            <Card>
              <CardHeader title="Linked incidents" />
              <CardBody className="p-0">
                <div className="divide-y divide-edge">
                  {incidentLinks.map((i) => (
                    <Link key={i.id} to={`/incidents/${i.id}`} className="block px-4 py-2.5 transition-colors hover:bg-surface-2/50">
                      <p className="truncate text-xs font-medium text-ink hover:text-signal">{i.title}</p>
                      <p className="font-mono text-[10px] text-ink-3">{i.id} · {i.status}</p>
                    </Link>
                  ))}
                </div>
              </CardBody>
            </Card>
          ) : null}
          <Card>
            <CardHeader title="Assessment" />
            <CardBody>
              <p className="text-xs leading-relaxed text-ink-2">
                <span className="font-semibold text-ink">{actor.name}</span> operates with {actor.sophistication} sophistication and a {mot?.label.toLowerCase()} mandate.
                {detections.length > 0
                  ? ` Recent correlation with ${detections.length} detection${detections.length > 1 ? "s" : ""} suggests active presence in the environment — maintain indicator blocking and review hunt queries.`
                  : " No live detections currently correlate; continue monitoring attributed infrastructure."}
              </p>
              <Button variant="primary" size="sm" className="mt-3 w-full" onClick={() => navigate(`/analyst?ask=${encodeURIComponent(`What do we know about ${actor.name} and how should we defend?`)}`)}>
                <Radar className="h-3.5 w-3.5" /> Ask the analyst
              </Button>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}

function InfoTile({ icon: Icon, label, value, mono, color }: { icon: typeof MapPin; label: string; value: string; mono?: boolean; color?: string }) {
  return (
    <Card className="px-4 py-3.5">
      <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-ink-3"><Icon className="h-3 w-3" /> {label}</p>
      <p className={cn("mt-1.5 truncate text-[13px] font-medium capitalize", mono && "font-mono text-xs", color ? "" : "text-ink")} style={color ? { color } : undefined}>{value}</p>
    </Card>
  );
}
