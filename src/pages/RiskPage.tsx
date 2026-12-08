import { useMemo } from "react";
import { Link } from "react-router-dom";
import { Activity, ArrowRight, Clock, Crosshair, ShieldAlert, TrendingDown, TrendingUp } from "lucide-react";
import { useSentinelStore } from "@/store/useSentinelStore";
import { Card, CardBody, CardHeader, StatusDot } from "@/components/ui/core";
import { PageHeader, SectionShell, StatCard } from "@/components/shared/PageBits";
import { Gauge } from "@/components/charts/Gauge";
import { AreaChart } from "@/components/charts/AreaChart";
import { SeverityBadge, StatusChip, Tag } from "@/components/ui/badge";
import { NetworkGraph } from "@/components/charts/NetworkGraph";
import { riskColor, severityHex, COMPONENT_STATUS_META } from "@/lib/meta";
import { cn } from "@/lib/utils";
import { formatRelative } from "@/lib/time";
import { NOW } from "@/lib/time";

export function RiskPage() {
  const store = useSentinelStore();
  const health = store.health!;
  const series = store.riskSeries;

  const { openBySev, inProgress, debt, topAssets, topVulns, exposureBreakdown } = useMemo(() => {
    const open = store.vulnerabilities.filter((v) => v.status === "open");
    const openBySev = {
      critical: open.filter((v) => v.severity === "critical").length,
      high: open.filter((v) => v.severity === "high").length,
      medium: open.filter((v) => v.severity === "medium").length,
      low: open.filter((v) => v.severity === "low").length,
    };
    const inProgress = store.vulnerabilities.filter((v) => v.status === "in-progress").length;
    const kevOpen = open.filter((v) => v.exploitedInWild);
    const riskAccepted = store.vulnerabilities.filter((v) => v.status === "risk-accepted").length;
    const mitigated30d = store.vulnerabilities.filter((v) => v.status === "mitigated" && NOW - new Date(v.discoveredAt).getTime() < 30 * 86_400_000).length;
    const topAssets = [...store.assets].sort((a, b) => b.riskScore - a.riskScore).slice(0, 6);
    const topVulns = [...open].sort((a, b) => b.kv - a.kv).slice(0, 6);
    const exposureBreakdown = {
      internet: store.assets.filter((a) => a.exposure === "internet").length,
      internal: store.assets.filter((a) => a.exposure === "internal").length,
      isolated: store.assets.filter((a) => a.exposure === "isolated").length,
    };
    return { openBySev, inProgress, debt: { kevOpen, riskAccepted, mitigated30d }, topAssets, topVulns, exposureBreakdown };
  }, [store]);

  const trend = useMemo(() => {
    const recent = series.slice(-7).reduce((a, p) => a + p.score, 0) / 7;
    const prior = series.slice(-21, -7).reduce((a, p) => a + p.score, 0) / 14;
    return Math.round((recent - prior) * 10) / 10;
  }, [series]);

  const seriesLabels = series.map((p) => new Date(p.date).toLocaleDateString(undefined, { month: "short", day: "numeric" }));

  return (
    <div>
      <PageHeader title="Risk Intelligence" sub="Exposure, posture and trend across the estate" right={<div className="hidden items-center gap-2 rounded-lg border border-edge bg-surface-2 px-3 py-1.5 font-mono text-xs text-ink-2 md:flex"><Activity className="h-3.5 w-3.5 text-signal" /> 90-day risk window</div>} />

      {/* Row A */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <Card className="xl:col-span-3">
          <CardHeader title="Current risk" />
          <CardBody className="flex flex-col items-center">
            <Gauge value={health.risk} color={riskColor(health.risk)} label="Risk score" size={170} glow />
            <div className="mt-1 flex items-center gap-2 text-xs">
              {trend > 0 ? <TrendingUp className="h-3.5 w-3.5 text-critical" /> : <TrendingDown className="h-3.5 w-3.5 text-ok" />}
              <span className={cn("font-mono font-semibold tabular", trend > 0 ? "text-critical" : "text-ok")}>{trend > 0 ? "+" : ""}{trend}</span>
              <span className="text-ink-3">vs 14-day avg</span>
            </div>
            <div className="mt-4 grid w-full grid-cols-2 gap-2 text-center">
              {[
                { label: "Posture", value: health.score, color: "#4ed694" },
                { label: "KEV open", value: debt.kevOpen.length, color: "#ff5266" },
                { label: "Exposed", value: health.exposedAssets, color: "#ff9f43" },
                { label: "Incidents", value: health.activeIncidents, color: "#4cc2ff" },
              ].map((m) => (
                <div key={m.label} className="rounded-lg border border-edge bg-surface-2/50 px-2 py-2">
                  <p className="font-mono text-lg font-semibold tabular" style={{ color: m.color }}>{m.value}</p>
                  <p className="text-[9.5px] uppercase tracking-wider text-ink-3">{m.label}</p>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>

        <Card className="xl:col-span-6">
          <CardHeader
            title="Risk trend"
            subtitle="Composite score · last 90 days"
            right={
              <div className="flex items-center gap-3 font-mono text-[10px] text-ink-3">
                <span className="flex items-center gap-1"><span className="h-1.5 w-3 rounded-full bg-[#4cc2ff]" /> score</span>
                <span className="flex items-center gap-1"><span className="h-1.5 w-3 rounded-full bg-[#ff5266]" /> critical</span>
              </div>
            }
          />
          <CardBody className="pt-3">
            <AreaChart
              labels={seriesLabels}
              series={[
                { name: "Risk", color: "#4cc2ff", points: series.map((p) => p.score) },
                { name: "Critical", color: "#ff5266", points: series.map((p) => p.critical * 2.6) },
              ]}
              height={230}
              xTickCount={9}
              yFormat={(v) => String(v)}
            />
            <div className="mt-1 flex items-center justify-between border-t border-edge pt-2.5 text-[10.5px] text-ink-3">
              <span>90 days ago: <span className="font-mono text-ink-2">{series[0]?.score}</span></span>
              <span>14d avg: <span className="font-mono text-ink-2">{Math.round(series.slice(-14).reduce((a, p) => a + p.score, 0) / 14)}</span></span>
              <span>Current: <span className="font-mono font-semibold text-ink">{health.risk}</span></span>
            </div>
          </CardBody>
        </Card>

        <Card className="xl:col-span-3">
          <CardHeader title="Risk categories" subtitle="Weighted drivers" />
          <CardBody className="space-y-3">
            {store.riskCategories.map((c) => (
              <div key={c.key}>
                <div className="flex items-center justify-between text-xs">
                  <span className="truncate font-medium text-ink-2">{c.label}</span>
                  <span className="flex items-center gap-1.5">
                    <span className={cn("font-mono text-[10px] tabular", c.trend > 0 ? "text-critical" : "text-ok")}>{c.trend > 0 ? "▲" : "▼"} {Math.abs(c.trend)}</span>
                    <span className="w-8 text-right font-mono font-semibold tabular text-ink">{c.score}</span>
                  </span>
                </div>
                <div className="mt-1 h-1 overflow-hidden rounded-full bg-elevated">
                  <div className="h-full rounded-full transition-all duration-700" style={{ width: `${c.score}%`, background: riskColor(c.score) }} />
                </div>
              </div>
            ))}
            <Link to="/analyst?ask=Why did our risk score increase?" className="mt-1 inline-flex items-center gap-0.5 text-xs font-medium text-signal hover:text-[#8ad9ff]">
              Ask why risk increased <ArrowRight className="h-3 w-3" />
            </Link>
          </CardBody>
        </Card>
      </div>

      {/* Row B — top risks */}
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Highest-risk assets" subtitle="Composite of findings × exposure × criticality" right={<Link to="/assets" className="text-xs text-signal hover:text-[#8ad9ff]">All assets →</Link>} />
          <CardBody className="p-0">
            <div className="divide-y divide-edge">
              {topAssets.map((a) => (
                <Link key={a.id} to={`/assets/${a.id}`} className="group flex items-center gap-3 px-5 py-2.5 transition-colors hover:bg-surface-2/50">
                  <span className="w-9 text-right font-mono text-sm font-semibold tabular" style={{ color: riskColor(a.riskScore) }}>{a.riskScore}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-medium text-ink group-hover:text-signal">{a.name}</p>
                    <p className="font-mono text-[10px] text-ink-3">{a.hostname} · {a.exposure} · {a.criticality}</p>
                  </div>
                  <Tag>{a.category}</Tag>
                  <span className="font-mono text-[10.5px] text-ink-3">{a.vulnerabilityIds.length} findings</span>
                </Link>
              ))}
            </div>
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Highest-risk vulnerabilities" subtitle="Ranked by key value (KV)" right={<Link to="/vulnerabilities" className="text-xs text-signal hover:text-[#8ad9ff]">All findings →</Link>} />
          <CardBody className="p-0">
            <div className="divide-y divide-edge">
              {topVulns.map((v) => (
                <Link key={v.id} to={`/vulnerabilities/${v.id}`} className="group flex items-center gap-3 px-5 py-2.5 transition-colors hover:bg-surface-2/50">
                  <span className="w-9 text-right font-mono text-sm font-semibold tabular" style={{ color: v.kv >= 8 ? "#ff5266" : "#ff9f43" }}>{v.kv.toFixed(1)}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-medium text-ink group-hover:text-signal">{v.cveId} — {v.title}</p>
                    <p className="font-mono text-[10px] text-ink-3">EPSS {(v.epss * 100).toFixed(1)}% · {v.assetIds.length} assets · {v.category}</p>
                  </div>
                  <SeverityBadge severity={v.severity} />
                  {v.exploitedInWild ? <Tag>KEV</Tag> : null}
                </Link>
              ))}
            </div>
          </CardBody>
        </Card>
      </div>

      {/* Row C — debt + exposure */}
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-4">
        <Card className="lg:col-span-1">
          <CardHeader title="Security debt" subtitle="Backlog of unhandled risk" />
          <CardBody className="space-y-3">
            {[
              { label: "KEV items unpatched", value: debt.kevOpen.length, color: "#ff5266" },
              { label: "Open critical findings", value: openBySev.critical, color: "#ff5266" },
              { label: "Open high findings", value: openBySev.high, color: "#ff9f43" },
              { label: "In remediation", value: inProgress, color: "#4cc2ff" },
              { label: "Risk-accepted findings", value: debt.riskAccepted, color: "#ffcd5c" },
              { label: "Mitigated (30d)", value: debt.mitigated30d, color: "#4ed694" },
            ].map((r) => (
              <div key={r.label} className="flex items-center justify-between">
                <span className="text-xs text-ink-2">{r.label}</span>
                <span className="font-mono text-sm font-semibold tabular" style={{ color: r.color }}>{r.value}</span>
              </div>
            ))}
            <div className="rounded-lg border border-edge bg-surface-2/50 px-3 py-2.5">
              <p className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-ink-3"><Clock className="h-3 w-3" /> Mean time to remediate</p>
              <p className="mt-1 font-mono text-lg font-semibold tabular text-ink">{health.meanTimeToRemediateHours}h</p>
            </div>
          </CardBody>
        </Card>

        <Card className="lg:col-span-1">
          <CardHeader title="Exposure" subtitle="Attack surface by reachability" />
          <CardBody className="space-y-3">
            {(["internet", "internal", "isolated"] as const).map((e) => (
              <div key={e}>
                <div className="flex items-center justify-between text-xs">
                  <span className="capitalize text-ink-2">{e}</span>
                  <span className="font-mono font-semibold tabular text-ink">{exposureBreakdown[e]}</span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-elevated">
                  <div className="h-full rounded-full" style={{ width: `${(exposureBreakdown[e] / store.assets.length) * 100}%`, background: e === "internet" ? "#ff5266" : e === "internal" ? "#4cc2ff" : "#4ed694" }} />
                </div>
              </div>
            ))}
            <div className="rounded-lg border border-critical/25 bg-critical/6 px-3 py-2.5">
              <p className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-critical"><ShieldAlert className="h-3 w-3" /> Crown jewels exposed</p>
              <p className="mt-1 font-mono text-lg font-semibold tabular text-ink">{health.crownJewelExposed}</p>
            </div>
          </CardBody>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader title="Attack paths" subtitle="Most concerning paths to crown jewels" right={<Crosshair className="h-4 w-4 text-ink-3" />} />
          <CardBody className="space-y-3">
            {store.attackPaths.slice(0, 2).map((p) => (
              <div key={p.id} className="overflow-hidden rounded-lg border border-edge">
                <div className="flex items-center justify-between gap-2 bg-surface-2/60 px-3 py-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10.5px] font-semibold text-signal">{p.id}</span>
                    <span className="truncate text-xs font-medium text-ink">{p.name}</span>
                  </div>
                  <span className="flex shrink-0 items-center gap-1 font-mono text-[11px] font-semibold tabular" style={{ color: riskColor(p.risk) }}>
                    {p.risk} <span className="text-[9px] text-ink-3">risk</span>
                  </span>
                </div>
                <div className="border-t border-edge bg-surface-2/25 px-2 py-1.5">
                  <NetworkGraph path={p} className="max-h-44" />
                </div>
              </div>
            ))}
            <Link to="/analyst?ask=What attack path is most concerning?" className="inline-flex items-center gap-0.5 text-xs font-medium text-signal hover:text-[#8ad9ff]">
              Ask the analyst to assess these paths <ArrowRight className="h-3 w-3" />
            </Link>
          </CardBody>
        </Card>
      </div>

      {/* System status */}
      <SectionShell title="System status" subtitle="Platform health feeding this intelligence" className="mt-4" bodyClassName="p-4">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-5">
          {store.components.map((c) => {
            const meta = COMPONENT_STATUS_META[c.status];
            return (
              <div key={c.id} className={cn("rounded-lg border p-3", c.status === "degraded" ? "border-warn/30 bg-warn/5" : "border-edge bg-surface-2/40")}>
                <div className="flex items-center gap-2">
                  <StatusDot className={meta.dot} pulse={c.status === "degraded"} />
                  <p className="truncate text-xs font-semibold text-ink">{c.name}</p>
                </div>
                <p className="mt-0.5 text-[10px] text-ink-3">{c.kind} · {c.region}</p>
                <div className="mt-2 flex items-center justify-between text-[10.5px]">
                  <span className={cn("font-mono capitalize", c.status === "degraded" ? "text-warn" : "text-ok")}>{meta.label}</span>
                  <span className="font-mono text-ink-3">{c.latencyMs}ms</span>
                </div>
                <div className="mt-1 flex items-center justify-between text-[10px] text-ink-3">
                  <span>uptime {c.uptime}%</span>
                  {c.lastIncident ? <span>incident {formatRelative(c.lastIncident)}</span> : <span>stable</span>}
                </div>
              </div>
            );
          })}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-[11px] text-ink-3">
          <span className="flex items-center gap-1.5"><StatusDot className="bg-ok" /> operational</span>
          <span className="flex items-center gap-1.5"><StatusDot className="animate-pulse-dot bg-warn" /> degraded</span>
          <span className="ml-auto font-mono text-[10px]">SIEM ingestion backlog: <span className="text-warn">2h 12m</span> · scanner window: <span className="text-warn">6h behind</span></span>
        </div>
      </SectionShell>
    </div>
  );
}
