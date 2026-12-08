import { useMemo } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ChevronRight, Globe, Network, Server, ShieldCheck, Wrench } from "lucide-react";
import { useSentinelStore, selectAsset } from "@/store/useSentinelStore";
import { Card, CardBody, CardHeader, StatusDot } from "@/components/ui/core";
import { Tabs } from "@/components/ui/tabs";
import { SeverityBadge, StatusChip, Tag } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/feedback";
import { Progress } from "@/components/ui/feedback";
import { ASSET_CATEGORY_META, ASSET_STATUS_META, CRITICALITY_META, EXPOSURE_META, VULN_STATUS_META, severityHex, riskColor } from "@/lib/meta";
import { formatDate, formatRelative } from "@/lib/time";
import { toast } from "@/store/useUiStore";
import { cn } from "@/lib/utils";
import { DETECTION_TYPE_META } from "@/lib/meta";

export function AssetDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const store = useSentinelStore();
  const asset = id ? selectAsset(store, id) : undefined;

  const { vulns, incidents, detections } = useMemo(() => {
    if (!asset) return { vulns: [], incidents: [], detections: [] };
    return {
      vulns: store.vulnerabilities.filter((v) => v.assetIds.includes(asset.id)),
      incidents: store.incidents.filter((i) => i.assetIds.includes(asset.id)),
      detections: store.detections.filter((d) => d.assetId === asset.id).sort((a, b) => b.timestamp.localeCompare(a.timestamp)),
    };
  }, [asset, store]);

  if (!asset) {
    return (
      <Card className="mx-auto mt-16 max-w-md">
        <EmptyState title="Asset not found" description="The asset may have been removed from inventory." action={<Button variant="secondary" onClick={() => navigate("/assets")}><ArrowLeft className="h-3.5 w-3.5" /> Back to assets</Button>} />
      </Card>
    );
  }

  const Cat = ASSET_CATEGORY_META[asset.category].icon;
  const openVulns = vulns.filter((v) => v.status === "open" || v.status === "in-progress");
  const criticalVulns = openVulns.filter((v) => v.severity === "critical");

  return (
    <div>
      <button onClick={() => navigate("/assets")} className="mb-3 inline-flex items-center gap-1 text-xs text-ink-3 transition-colors hover:text-ink">
        <ArrowLeft className="h-3.5 w-3.5" /> Asset Intelligence
      </button>

      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-edge bg-surface-2" style={{ color: ASSET_CATEGORY_META[asset.category].color }}>
            <Cat className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-ink">{asset.name}</h1>
              <StatusChip {...ASSET_STATUS_META[asset.status]} label={ASSET_STATUS_META[asset.status].label} />
              <StatusChip {...CRITICALITY_META[asset.criticality]} label={CRITICALITY_META[asset.criticality].label} />
            </div>
            <p className="mt-1 font-mono text-xs text-ink-3">
              {asset.hostname} · {asset.ip} · {asset.region} · {asset.environment}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="rounded-lg border border-edge bg-surface-2 px-3.5 py-2 text-center">
            <p className="font-mono text-lg font-semibold leading-none tabular" style={{ color: riskColor(asset.riskScore) }}>{asset.riskScore}</p>
            <p className="mt-1 text-[9.5px] uppercase tracking-wider text-ink-3">Risk</p>
          </div>
          <Button
            variant="secondary"
            onClick={() => {
              store.markAssetPatched(asset.id);
              toast.success("Patch recorded", `${asset.name} marked as patched — findings unchanged until CVE statuses are updated.`);
            }}
          >
            <Wrench className="h-3.5 w-3.5" /> Record patch
          </Button>
        </div>
      </div>

      {/* Alert strip when critical vulns exist */}
      {criticalVulns.length > 0 ? (
        <div className="mb-4 flex flex-wrap items-center gap-2.5 rounded-xl border border-critical/25 bg-critical/6 px-4 py-2.5">
          <ShieldCheck className="h-4 w-4 text-critical" />
          <p className="text-xs text-ink-2">
            <span className="font-semibold text-critical">{criticalVulns.length} critical finding{criticalVulns.length > 1 ? "s" : ""} open</span>
            {" — "}{criticalVulns[0].cveId} · {criticalVulns[0].title}
          </p>
          <Link to={`/vulnerabilities/${criticalVulns[0].id}`} className="ml-auto inline-flex items-center gap-0.5 text-xs font-medium text-signal hover:text-[#8ad9ff]">
            Remediate <ChevronRight className="h-3 w-3" />
          </Link>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <Tabs
            defaultKey="overview"
            className="h-full"
            tabs={[
              {
                key: "overview",
                label: "Overview",
                content: (
                  <div className="space-y-5 p-5">
                    <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                      {[
                        { label: "OS", value: asset.os ?? "—", mono: true },
                        { label: "Owner", value: asset.owner },
                        { label: "First seen", value: formatDate(asset.firstSeen) },
                        { label: "Last seen", value: formatRelative(asset.lastSeen) },
                        { label: "Exposure", value: EXPOSURE_META[asset.exposure].label },
                        { label: "Open ports", value: String(asset.openPorts), mono: true },
                        { label: "Last patch", value: asset.lastPatchAt ? formatRelative(asset.lastPatchAt) : "Never", mono: true },
                        { label: "Status", value: asset.status, mono: true },
                      ].map((f) => (
                        <div key={f.label} className="rounded-lg border border-edge bg-surface-2/50 px-3 py-2.5">
                          <p className="text-[10px] uppercase tracking-wider text-ink-3">{f.label}</p>
                          <p className={cn("mt-1 truncate text-[13px] font-medium text-ink", f.mono && "font-mono text-xs")}>{f.value}</p>
                        </div>
                      ))}
                    </div>

                    <div>
                      <h4 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-ink-3">Tags</h4>
                      <div className="flex flex-wrap gap-1.5">
                        {asset.tags.map((t) => <Tag key={t}>{t}</Tag>)}
                      </div>
                    </div>

                    <div>
                      <h4 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-ink-3">Exposed services</h4>
                      <div className="overflow-hidden rounded-lg border border-edge">
                        <table className="w-full text-left">
                          <thead className="bg-surface-2/70">
                            <tr>
                              <th className="px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-ink-3">Service</th>
                              <th className="px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-ink-3">Port</th>
                              <th className="px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-ink-3">Version</th>
                              <th className="px-3 py-2 text-right text-[10px] font-semibold uppercase tracking-wider text-ink-3">Exposed</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-edge">
                            {asset.services.map((s, i) => (
                              <tr key={i}>
                                <td className="px-3 py-2 font-mono text-xs text-ink">{s.name}</td>
                                <td className="px-3 py-2 font-mono text-xs text-ink-2">{s.port}/{s.protocol}</td>
                                <td className="px-3 py-2 font-mono text-[11px] text-ink-3">{s.version ?? "—"}</td>
                                <td className="px-3 py-2 text-right">
                                  {s.exposed ? <span className="font-mono text-[10px] font-semibold uppercase text-critical">● Internet</span> : <span className="font-mono text-[10px] text-ink-3">internal</span>}
                                </td>
                              </tr>
                            ))}
                            {asset.services.length === 0 ? (
                              <tr><td colSpan={4} className="px-3 py-4 text-center text-xs text-ink-3">No active services detected</td></tr>
                            ) : null}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    <div>
                      <h4 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-ink-3">Software inventory</h4>
                      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                        {asset.software.map((sw, i) => (
                          <div key={i} className="flex items-center justify-between rounded-md border border-edge bg-surface-2/50 px-3 py-2">
                            <div className="min-w-0">
                              <p className="truncate text-xs font-medium text-ink">{sw.name}</p>
                              <p className="text-[10px] text-ink-3">{sw.vendor}</p>
                            </div>
                            <span className={cn("font-mono text-[10.5px]", sw.endOfLife ? "text-critical" : "text-ink-2")}>{sw.version}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <h4 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-ink-3">Compliance</h4>
                      <div className="space-y-2.5">
                        {asset.compliance.map((c) => (
                          <div key={c.framework}>
                            <div className="mb-1 flex justify-between text-xs">
                              <span className="text-ink-2">{c.framework}</span>
                              <span className="font-mono text-ink">{c.score}%</span>
                            </div>
                            <Progress value={c.score} color={c.score >= 80 ? "#4ed694" : c.score >= 60 ? "#4cc2ff" : "#ff9f43"} />
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ),
              },
              {
                key: "findings",
                label: "Findings",
                badge: vulns.length,
                content: (
                  <div className="divide-y divide-edge">
                    {vulns.length === 0 ? (
                      <EmptyState icon={<ShieldCheck className="h-5 w-5" />} title="No open findings" description="This asset has no known vulnerabilities in inventory." />
                    ) : (
                      vulns.map((v) => (
                        <Link key={v.id} to={`/vulnerabilities/${v.id}`} className="group flex items-center gap-3 px-5 py-3 transition-colors hover:bg-surface-2/50">
                          <span className="w-1 self-stretch rounded-full" style={{ background: severityHex(v.severity) }} />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[13px] font-medium text-ink group-hover:text-signal">{v.title}</p>
                            <p className="mt-0.5 font-mono text-[10.5px] text-ink-3">{v.cveId} · CVSS {v.cvss} · EPSS {v.epss.toFixed(3)}</p>
                          </div>
                          <SeverityBadge severity={v.severity} />
                          <StatusChip {...VULN_STATUS_META[v.status]} label={VULN_STATUS_META[v.status].label} />
                        </Link>
                      ))
                    )}
                  </div>
                ),
              },
              {
                key: "incidents",
                label: "Incidents",
                badge: incidents.length,
                content: (
                  <div className="divide-y divide-edge">
                    {incidents.length === 0 ? (
                      <EmptyState icon={<Server className="h-5 w-5" />} title="No incidents" description="No incidents have referenced this asset." />
                    ) : (
                      incidents.map((i) => (
                        <Link key={i.id} to={`/incidents/${i.id}`} className="group flex items-center gap-3 px-5 py-3 transition-colors hover:bg-surface-2/50">
                          <span className="w-1 self-stretch rounded-full" style={{ background: severityHex(i.severity) }} />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[13px] font-medium text-ink group-hover:text-signal">{i.title}</p>
                            <p className="mt-0.5 font-mono text-[10.5px] text-ink-3">{i.id} · {i.confidence} · {formatRelative(i.updatedAt)}</p>
                          </div>
                          <StatusChip {...VULN_STATUS_META[i.status]} label={i.status} />
                        </Link>
                      ))
                    )}
                  </div>
                ),
              },
              {
                key: "detections",
                label: "Detections",
                badge: detections.length,
                content: (
                  <div className="divide-y divide-edge">
                    {detections.length === 0 ? (
                      <EmptyState icon={<Network className="h-5 w-5" />} title="No detections" description="No telemetry events have fired against this asset." />
                    ) : (
                      detections.map((d) => {
                        const T = DETECTION_TYPE_META[d.type];
                        return (
                          <Link key={d.id} to={`/detections/${d.id}`} className="group flex items-center gap-3 px-5 py-3 transition-colors hover:bg-surface-2/50">
                            <T.icon className="h-4 w-4 shrink-0" style={{ color: T.color }} />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-[13px] font-medium text-ink group-hover:text-signal">{d.title}</p>
                              <p className="mt-0.5 font-mono text-[10.5px] text-ink-3">{d.id} · {d.source} · {formatRelative(d.timestamp)}</p>
                            </div>
                            <SeverityBadge severity={d.severity} />
                          </Link>
                        );
                      })
                    )}
                  </div>
                ),
              },
            ]}
          />
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Context" subtitle="Risk drivers" />
            <CardBody>
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-ink-2">Asset risk</span>
                  <span className="font-mono font-semibold tabular" style={{ color: riskColor(asset.riskScore) }}>{asset.riskScore} / 100</span>
                </div>
                <Progress value={asset.riskScore} color={riskColor(asset.riskScore)} />
                <div className="flex items-center justify-between text-xs">
                  <span className="text-ink-2">Open findings</span>
                  <span className="font-mono text-ink tabular">{openVulns.length}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-ink-2">Critical / high</span>
                  <span className="font-mono tabular text-critical">{criticalVulns.length} / {openVulns.filter((v) => v.severity === "high").length}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-ink-2">Associated incidents</span>
                  <span className="font-mono text-ink tabular">{incidents.length}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-ink-2">Detections (all time)</span>
                  <span className="font-mono text-ink tabular">{detections.length}</span>
                </div>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Ownership" />
            <CardBody className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-ink-3">Owner</span>
                <span className="font-medium text-ink">{asset.owner}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-ink-3">Region</span>
                <span className="font-mono text-ink">{asset.region}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-ink-3">Environment</span>
                <span className="capitalize text-ink">{asset.environment}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-ink-3">Open ports</span>
                <span className="font-mono text-ink">{asset.openPorts}</span>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Recommendation" />
            <CardBody>
              {criticalVulns.length > 0 ? (
                <p className="text-xs leading-relaxed text-ink-2">
                  <StatusDot className="mr-1.5 bg-critical" pulse /> Prioritize remediation of {criticalVulns[0].cveId} — actively exploited, {asset.exposure === "internet" ? "internet-exposed" : "internal"} asset. Apply vendor patch, then verify via rescan.
                </p>
              ) : openVulns.length > 0 ? (
                <p className="text-xs leading-relaxed text-ink-2">
                  <StatusDot className="mr-1.5 bg-warn" pulse /> {openVulns.length} open findings remain. Schedule remediation for the highest-CVSS items and re-run the vulnerability scan.
                </p>
              ) : (
                <p className="flex items-center gap-1.5 text-xs leading-relaxed text-ink-2">
                  <ShieldCheck className="h-3.5 w-3.5 text-ok" /> No open findings. Maintain patch cadence and keep the asset within the scanning schedule.
                </p>
              )}
              <Button variant="primary" size="sm" className="mt-3 w-full" onClick={() => navigate("/analyst")}>
                <Globe className="h-3.5 w-3.5" /> Ask the analyst about this asset
              </Button>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
