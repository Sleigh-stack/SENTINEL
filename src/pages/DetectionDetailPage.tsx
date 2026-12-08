import { useMemo } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, CheckCircle2, Fingerprint, Radar, XCircle } from "lucide-react";
import { useSentinelStore, selectDetection } from "@/store/useSentinelStore";
import type { DetectionStatus } from "@/types";
import { Card, CardBody, CardHeader, Separator } from "@/components/ui/core";
import { SeverityBadge, StatusChip, Tag } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState, Progress } from "@/components/ui/feedback";
import { DETECTION_STATUS_META, DETECTION_TYPE_META, severityHex } from "@/lib/meta";
import { formatDateTime, formatRelative } from "@/lib/time";
import { toast } from "@/store/useUiStore";

const STATUS_FLOW: { status: DetectionStatus; label: string; variant: "primary" | "secondary" | "outline" | "danger" }[] = [
  { status: "triaged", label: "Triage", variant: "secondary" },
  { status: "investigating", label: "Investigate", variant: "primary" },
  { status: "resolved", label: "Resolve", variant: "outline" },
];

export function DetectionDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const store = useSentinelStore();
  const d = id ? selectDetection(store, id) : undefined;

  const { asset, incident, related } = useMemo(() => {
    if (!d) return { asset: undefined, incident: undefined, related: [] as typeof store.detections };
    return {
      asset: d.assetId ? store.assets.find((a) => a.id === d.assetId) : undefined,
      incident: d.incidentId ? store.incidents.find((i) => i.id === d.incidentId) : undefined,
      related: d.relatedDetectionIds.map((rid) => store.detections.find((x) => x.id === rid)).filter(Boolean),
    };
  }, [d, store]);

  if (!d) {
    return (
      <Card className="mx-auto mt-16 max-w-md">
        <EmptyState title="Detection not found" description="This telemetry event is not in the feed." action={<Button variant="secondary" onClick={() => navigate("/detections")}><ArrowLeft className="h-3.5 w-3.5" /> Back to detections</Button>} />
      </Card>
    );
  }

  const T = DETECTION_TYPE_META[d.type];

  function changeStatus(status: DetectionStatus) {
    store.setDetectionStatus(d!.id, status);
    toast.success(`Detection ${status}`, `${d!.id} moved to ${status}.`);
  }

  return (
    <div>
      <button onClick={() => navigate("/detections")} className="mb-3 inline-flex items-center gap-1 text-xs text-ink-3 transition-colors hover:text-ink">
        <ArrowLeft className="h-3.5 w-3.5" /> Detections
      </button>

      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3.5">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-edge bg-surface-2" style={{ color: T.color }}>
            <T.icon className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-bold tracking-tight text-ink">{d.title}</h1>
              <SeverityBadge severity={d.severity} />
              <StatusChip {...DETECTION_STATUS_META[d.status]} label={DETECTION_STATUS_META[d.status].label} />
            </div>
            <p className="mt-1 font-mono text-[11px] text-ink-3">
              {d.id} · {T.label} · {d.source} · {formatDateTime(d.timestamp)} ({formatRelative(d.timestamp)})
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {STATUS_FLOW.map((a) => (
            <Button key={a.status} variant={a.variant} size="sm" onClick={() => changeStatus(a.status)}>
              {a.status === "resolved" ? <CheckCircle2 className="h-3.5 w-3.5" /> : null}
              {a.label}
            </Button>
          ))}
          <Button variant="danger" size="sm" onClick={() => changeStatus("false-positive")}>
            <XCircle className="h-3.5 w-3.5" /> False positive
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <CardHeader title="Details" subtitle="What the telemetry shows" />
            <CardBody>
              <p className="text-[13px] leading-relaxed text-ink-2">{d.description}</p>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  { label: "Confidence", value: `${d.confidence}%`, color: d.confidence > 90 ? "#4ed694" : d.confidence > 75 ? "#ffcd5c" : "#94a0b4" },
                  { label: "Source", value: d.source },
                  { label: "Account", value: d.userAccount ?? "—" },
                  { label: "Severity", value: d.severity, color: severityHex(d.severity) },
                ].map((f) => (
                  <div key={f.label} className="rounded-lg border border-edge bg-surface-2/50 px-3 py-2.5">
                    <p className="text-[10px] uppercase tracking-wider text-ink-3">{f.label}</p>
                    <p className="mt-1 truncate font-mono text-[12.5px] font-medium" style={f.color ? { color: f.color } : { color: "rgb(var(--c-ink))" }}>{f.value}</p>
                  </div>
                ))}
              </div>
              <div className="mt-4">
                <p className="mb-1.5 text-[10px] uppercase tracking-wider text-ink-3">Confidence</p>
                <Progress value={d.confidence} color={d.confidence > 90 ? "#4ed694" : d.confidence > 75 ? "#ffcd5c" : "#4cc2ff"} />
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Indicators" subtitle={`${d.indicators.length} observed`} />
            <CardBody>
              {d.indicators.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {d.indicators.map((ind) => (
                    <span key={ind} className="rounded-md border border-signal/25 bg-signal/8 px-2.5 py-1.5 font-mono text-[11.5px] text-signal">{ind}</span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-ink-3">No indicators attached to this event.</p>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="MITRE ATT&CK" subtitle="Technique mapping" />
            <CardBody>
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-edge bg-surface-2 text-signal"><Fingerprint className="h-4 w-4" /></span>
                <div>
                  <p className="font-mono text-[13px] font-semibold text-ink">{d.mitreId} — {d.mitreTechnique}</p>
                  <p className="text-xs text-ink-3">Tactic: {d.mitreTactic}</p>
                </div>
              </div>
            </CardBody>
          </Card>

          {related.length > 0 ? (
            <Card>
              <CardHeader title="Related events" subtitle="Correlated by asset and time window" />
              <CardBody className="p-0">
                <div className="divide-y divide-edge">
                  {related.map((r) => (
                    <Link key={r!.id} to={`/detections/${r!.id}`} className="flex items-center gap-3 px-5 py-2.5 transition-colors hover:bg-surface-2/50">
                      <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: severityHex(r!.severity) }} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-medium text-ink">{r!.title}</p>
                        <p className="font-mono text-[10px] text-ink-3">{r!.id} · {formatRelative(r!.timestamp)}</p>
                      </div>
                      <SeverityBadge severity={r!.severity} />
                    </Link>
                  ))}
                </div>
              </CardBody>
            </Card>
          ) : null}
        </div>

        <div className="space-y-4">
          {asset ? (
            <Card>
              <CardHeader title="Affected asset" />
              <CardBody>
                <Link to={`/assets/${asset.id}`} className="group flex items-center gap-3 rounded-lg border border-edge bg-surface-2/50 p-3 transition-colors hover:border-edge-strong">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-edge bg-surface text-ink-3"><Radar className="h-4 w-4" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-medium text-ink group-hover:text-signal">{asset.name}</p>
                    <p className="truncate font-mono text-[10px] text-ink-3">{asset.hostname} · {asset.ip}</p>
                  </div>
                </Link>
                <div className="mt-3 space-y-1.5 text-xs">
                  <div className="flex justify-between"><span className="text-ink-3">Exposure</span><span className="capitalize text-ink-2">{asset.exposure}</span></div>
                  <div className="flex justify-between"><span className="text-ink-3">Risk score</span><span className="font-mono text-ink">{asset.riskScore}</span></div>
                </div>
              </CardBody>
            </Card>
          ) : null}

          {incident ? (
            <Card className="border-critical/25">
              <CardHeader title="Linked incident" subtitle="Correlated by analyst" />
              <CardBody>
                <Link to={`/incidents/${incident.id}`} className="flex items-start gap-2.5 rounded-lg border border-critical/25 bg-critical/6 p-3 transition-colors hover:bg-critical/10">
                  <span className="mt-0.5 h-2 w-2 shrink-0 rounded-full bg-critical" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-medium leading-snug text-ink hover:text-critical">{incident.title}</p>
                    <p className="mt-1 font-mono text-[10px] text-ink-3">{incident.id} · {incident.status} · {formatRelative(incident.updatedAt)}</p>
                  </div>
                </Link>
              </CardBody>
            </Card>
          ) : null}

          <Card>
            <CardHeader title="Context" />
            <CardBody className="space-y-2 text-xs">
              <div className="flex justify-between"><span className="text-ink-3">Detection type</span><span style={{ color: T.color }}>{T.label}</span></div>
              <div className="flex justify-between"><span className="text-ink-3">Severity</span><SeverityBadge severity={d.severity} /></div>
              <div className="flex justify-between"><span className="text-ink-3">Status</span><span className="text-ink-2">{d.status}</span></div>
              <Separator />
              <p className="leading-relaxed text-ink-3">
                {d.status === "new"
                  ? "Awaiting triage. Review the event, correlate with the affected asset, and move it to an investigation state if warranted."
                  : d.status === "investigating"
                    ? "Under active investigation. Link it to an incident to unify the response timeline."
                    : "No further action required for this event."}
              </p>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
