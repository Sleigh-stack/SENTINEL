import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, CheckCircle2, FileText, Fingerprint, FlaskConical, MessageSquarePlus, Radar, Send, ShieldCheck, StickyNote, User, Wrench } from "lucide-react";
import { useSentinelStore, selectIncident } from "@/store/useSentinelStore";
import type { IncidentStatus } from "@/types";
import { Card, CardBody, CardHeader, Separator, StatusDot } from "@/components/ui/core";
import { SeverityBadge, StatusChip, Tag } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/inputs";
import { EmptyState } from "@/components/ui/feedback";
import { INCIDENT_STATUS_META, severityHex } from "@/lib/meta";
import { formatDateTime, formatRelative } from "@/lib/time";
import { toast } from "@/store/useUiStore";

const KIND_META = {
  detection: { icon: Radar, color: "#ff5266" },
  action: { icon: Wrench, color: "#4cc2ff" },
  note: { icon: StickyNote, color: "#ffcd5c" },
  intel: { icon: Fingerprint, color: "#a18aff" },
  system: { icon: FlaskConical, color: "#4ed694" },
} as const;

export function IncidentDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const store = useSentinelStore();
  const incident = id ? selectIncident(store, id) : undefined;
  const [note, setNote] = useState("");

  const { assets, detections } = useMemo(() => {
    if (!incident) return { assets: [], detections: [] };
    return {
      assets: incident.assetIds.map((aid) => store.assets.find((a) => a.id === aid)).filter(Boolean),
      detections: incident.detectionIds.map((did) => store.detections.find((d) => d.id === did)).filter(Boolean),
    };
  }, [incident, store]);

  if (!incident) {
    return (
      <Card className="mx-auto mt-16 max-w-md">
        <EmptyState title="Incident not found" description="This incident is not in the workspace." action={<Button variant="secondary" onClick={() => navigate("/incidents")}><ArrowLeft className="h-3.5 w-3.5" /> Back to incidents</Button>} />
      </Card>
    );
  }

  const open = incident.status === "active" || incident.status === "investigating";

  function advance(status: IncidentStatus) {
    store.setIncidentStatus(incident!.id, status);
    const actor = "me";
    const message =
      status === "contained"
        ? "Incident marked contained — containment measures in place, monitoring for recurrence."
        : status === "resolved"
          ? "Incident marked resolved — closure report attached."
          : "Incident reopened for further investigation.";
    store.addTimelineEvent(incident!.id, { kind: "action", actor, message });
    toast.success(`Incident ${status}`, `${incident!.id} moved to ${status}.`);
  }

  function postNote() {
    const body = note.trim();
    if (!body) return;
    store.addIncidentNote(incident!.id, body);
    store.addTimelineEvent(incident!.id, { kind: "note", actor: "me", message: body });
    setNote("");
    toast.success("Note added", "Timeline and investigation notes updated.");
  }

  const user = store.users[0];

  return (
    <div>
      <button onClick={() => navigate("/incidents")} className="mb-3 inline-flex items-center gap-1 text-xs text-ink-3 transition-colors hover:text-ink">
        <ArrowLeft className="h-3.5 w-3.5" /> Incidents
      </button>

      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-ink">{incident.title}</h1>
            <SeverityBadge severity={incident.severity} />
            <StatusChip {...INCIDENT_STATUS_META[incident.status]} label={INCIDENT_STATUS_META[incident.status].label} />
          </div>
          <p className="mt-1.5 font-mono text-[11px] text-ink-3">
            {incident.id} · opened {formatRelative(incident.openedAt)} · updated {formatRelative(incident.updatedAt)} · confidence: {incident.confidence}
            {incident.attacker ? ` · attributed: ${incident.attacker}` : ""}
          </p>
        </div>
        {open ? (
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="danger" size="sm" onClick={() => advance("contained")}><ShieldCheck className="h-3.5 w-3.5" /> Mark contained</Button>
            <Button variant="primary" size="sm" onClick={() => advance("resolved")}><CheckCircle2 className="h-3.5 w-3.5" /> Mark resolved</Button>
          </div>
        ) : (
          <Button variant="outline" size="sm" onClick={() => advance("active")}><ShieldCheck className="h-3.5 w-3.5" /> Reopen</Button>
        )}
      </div>

      <Card className="mb-4 border-l-2" style={{ borderLeftColor: severityHex(incident.severity) }}>
        <CardBody className="py-3.5">
          <p className="text-[13px] leading-relaxed text-ink-2">{incident.summary}</p>
        </CardBody>
      </Card>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        {/* Timeline */}
        <Card className="xl:col-span-2">
          <CardHeader title="Investigation timeline" subtitle="Chronological events, actions and intel" right={<span className="font-mono text-[10px] text-ink-3">{incident.timeline.length} events</span>} />
          <div className="relative px-5 pb-2">
            <div className="absolute bottom-2 left-[27px] top-2 w-px bg-edge" />
            <div className="space-y-4">
              {incident.timeline.map((ev) => {
                const K = KIND_META[ev.kind];
                return (
                  <div key={ev.id} className="relative flex gap-3">
                    <span className="relative z-10 mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-edge bg-surface-2" style={{ color: K.color }}>
                      <K.icon className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0 flex-1 pt-0.5">
                      <div className="flex flex-wrap items-baseline gap-x-2">
                        <p className="text-[13px] font-medium text-ink">{ev.message}</p>
                      </div>
                      <p className="mt-0.5 font-mono text-[10px] text-ink-3">
                        {ev.actor} · {formatDateTime(ev.timestamp)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="border-t border-edge p-4">
            <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-3">
              <MessageSquarePlus className="h-3.5 w-3.5" /> Add timeline entry
            </p>
            <div className="flex items-start gap-2">
              <Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Record an action, note or observation…" className="min-h-16 flex-1" />
              <Button variant="primary" size="md" onClick={postNote} disabled={!note.trim()} className="h-16">
                <Send className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </Card>

        {/* Right column */}
        <div className="space-y-4">
          <Card>
            <CardHeader title="Overview" />
            <CardBody className="space-y-3 text-xs">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-ink-3">Attack vector</p>
                <p className="mt-0.5 text-[12.5px] text-ink-2">{incident.attackVector}</p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-lg border border-edge bg-surface-2/50 px-2.5 py-2">
                  <p className="text-[10px] uppercase tracking-wider text-ink-3">Scope</p>
                  <p className="mt-0.5 truncate text-[12px] text-ink">{incident.impact.scope}</p>
                </div>
                <div className="rounded-lg border border-edge bg-surface-2/50 px-2.5 py-2">
                  <p className="text-[10px] uppercase tracking-wider text-ink-3">Systems</p>
                  <p className="mt-0.5 font-mono text-[12px] text-ink">{incident.impact.systemsAffected}</p>
                </div>
              </div>
              {incident.impact.dataAffected ? (
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-ink-3">Data affected</p>
                  <p className="mt-0.5 text-[12.5px] text-warn">{incident.impact.dataAffected}</p>
                </div>
              ) : null}
              <Separator />
              <p className="text-[10px] uppercase tracking-wider text-ink-3">MITRE ATT&CK</p>
              <div className="space-y-1.5">
                {incident.mitre.map((m) => (
                  <div key={m.id} className="flex items-center gap-2">
                    <span className="w-14 font-mono text-[10.5px] text-signal">{m.id}</span>
                    <span className="min-w-0 flex-1 truncate text-[11.5px] text-ink-2">{m.technique}</span>
                  </div>
                ))}
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Indicators of compromise" subtitle={`${incident.iocs.length} IOCs`} />
            <CardBody className="p-0">
              <div className="divide-y divide-edge">
                {incident.iocs.map((ioc, i) => (
                  <div key={i} className="px-4 py-2.5">
                    <div className="flex items-center gap-2">
                      <Tag>{ioc.type}</Tag>
                      <span className="truncate font-mono text-[11px] text-ink">{ioc.value}</span>
                    </div>
                    <p className="mt-0.5 text-[10.5px] text-ink-3">{ioc.context}</p>
                  </div>
                ))}
                {incident.iocs.length === 0 ? <p className="px-4 py-5 text-center text-xs text-ink-3">No IOCs recorded.</p> : null}
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Affected assets" subtitle={`${assets.length} systems`} />
            <CardBody className="p-0">
              <div className="divide-y divide-edge">
                {assets.map((a) => (
                  <Link key={a!.id} to={`/assets/${a!.id}`} className="flex items-center gap-2.5 px-4 py-2.5 transition-colors hover:bg-surface-2/50">
                    <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: severityHex(a!.criticality === "crown-jewel" ? "critical" : a!.riskScore >= 60 ? "high" : "low") }} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium text-ink">{a!.name}</p>
                      <p className="font-mono text-[10px] text-ink-3">{a!.hostname}</p>
                    </div>
                    <span className="font-mono text-[10px] text-ink-3">{a!.riskScore}</span>
                  </Link>
                ))}
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Linked detections" subtitle={`${detections.length} telemetry events`} />
            <CardBody className="p-0">
              <div className="divide-y divide-edge">
                {detections.map((d) => (
                  <Link key={d!.id} to={`/detections/${d!.id}`} className="flex items-center gap-2.5 px-4 py-2.5 transition-colors hover:bg-surface-2/50">
                    <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: severityHex(d!.severity) }} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium text-ink">{d!.title}</p>
                      <p className="font-mono text-[10px] text-ink-3">{d!.id} · {d!.source}</p>
                    </div>
                    <span className="shrink-0 font-mono text-[10px] text-ink-3">{formatRelative(d!.timestamp)}</span>
                  </Link>
                ))}
                {detections.length === 0 ? <p className="px-4 py-5 text-center text-xs text-ink-3">No linked detections.</p> : null}
              </div>
            </CardBody>
          </Card>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Actions taken" subtitle={`${incident.actionsTaken.length} recorded`} />
          <CardBody className="p-0">
            <div className="divide-y divide-edge">
              {incident.actionsTaken.map((a, i) => (
                <div key={i} className="flex items-start gap-3 px-4 py-2.5">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-edge bg-surface-2 text-ink-3"><Wrench className="h-3 w-3" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-ink">{a.action}</p>
                    <p className="mt-0.5 font-mono text-[10px] text-ink-3">{a.performedBy} · {formatDateTime(a.timestamp)}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Next steps" subtitle="Recommended path forward" />
          <CardBody className="p-0">
            <div className="divide-y divide-edge">
              {incident.nextSteps.map((s, i) => (
                <div key={i} className="flex items-start gap-3 px-4 py-2.5">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-edge bg-surface-2 font-mono text-[10px] text-ink-3">{i + 1}</span>
                  <p className="flex-1 text-xs leading-relaxed text-ink-2">{s}</p>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader title="Investigation notes" subtitle={`${incident.notes.length} analyst entries`} right={<FileText className="h-4 w-4 text-ink-3" />} />
        <CardBody className="p-0">
          <div className="divide-y divide-edge">
            {incident.notes.map((n, i) => (
              <div key={i} className="px-5 py-3.5">
                <div className="flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-md bg-signal/10 text-signal"><User className="h-3 w-3" /></span>
                  <span className="text-xs font-semibold text-ink">{n.author}</span>
                  <span className="text-[10px] text-ink-3">{n.role}</span>
                  <span className="ml-auto font-mono text-[10px] text-ink-3">{formatRelative(n.timestamp)}</span>
                </div>
                <p className="mt-2 text-[13px] leading-relaxed text-ink-2">{n.body}</p>
              </div>
            ))}
          </div>
        </CardBody>
      </Card>

      <div className="mt-4 flex items-center gap-2 rounded-xl border border-edge bg-surface-2/50 px-4 py-2.5 text-[11px] text-ink-3">
        <StatusDot className="bg-signal" />
        Working as {user?.name} ({user?.role}) — timeline entries are attributed to this analyst.
      </div>
    </div>
  );
}
