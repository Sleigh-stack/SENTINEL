import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  AlertOctagon,
  ArrowRight,
  Boxes,
  CheckCircle2,
  ChevronRight,
  Crosshair,
  Eye,
  Flame,
  Gauge as GaugeIcon,
  HardDrive,
  Radar,
  Server,
  ShieldAlert,
  ShieldCheck,
  Siren,
  Wrench,
} from "lucide-react";
import { useSentinelStore } from "@/store/useSentinelStore";
import { cn } from "@/lib/utils";
import { Card, CardBody } from "@/components/ui/core";
import { SectionShell, StatCard, ViewAll } from "@/components/shared/PageBits";
import { Gauge } from "@/components/charts/Gauge";
import { AreaChart } from "@/components/charts/AreaChart";
import { Bars } from "@/components/charts/Bars";
import { Donut, Legend } from "@/components/charts/Donut";
import { ActivityHeatmap } from "@/components/charts/Heatmap";
import { SeverityBadge, StatusChip, Tag } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatRelative } from "@/lib/time";
import { DETECTION_TYPE_META, SEVERITY_ORDER, severityHex, riskColor } from "@/lib/meta";

const fade = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: [0.16, 1, 0.3, 1] as const } },
};

export function OverviewPage() {
  const store = useSentinelStore();
  const health = store.health!;
  const [window, setWindow] = useState<"24h" | "7d">("24h");

  const { detections24h, hours, days, byType, byTypeCounts, incidentsActive, priorityVulns, recentDetections, topRiskyAssets } = useMemo(() => {
    const now = Date.now();
    const d24 = store.detections.filter((d) => now - new Date(d.timestamp).getTime() < 24 * 3_600_000);
    const d7 = store.detections.filter((d) => now - new Date(d.timestamp).getTime() < 7 * 86_400_000);

    const hours = Array.from({ length: 24 }, (_, i) => {
      const start = now - (23 - i) * 3_600_000;
      const end = start + 3_600_000;
      const count = d24.filter((d) => {
        const t = new Date(d.timestamp).getTime();
        return t >= start && t < end;
      }).length;
      const sev = d24.filter((d) => {
        const t = new Date(d.timestamp).getTime();
        return t >= start && t < end && (d.severity === "critical" || d.severity === "high");
      }).length;
      return { count, sev };
    });
    const days = Array.from({ length: 7 }, (_, i) => {
      const start = now - (6 - i) * 86_400_000;
      return d7.filter((d) => {
        const t = new Date(d.timestamp).getTime();
        return t >= start && t < start + 86_400_000;
      }).length;
    });

    const byType = SEVERITY_ORDER.map((s) => ({
      severity: s,
      count: d24.filter((d) => d.severity === s).length,
    }));
    const typeCounts = (["recon", "suspicious-login", "credential-abuse", "malware", "suspicious-process", "anomalous-traffic", "privilege-escalation", "impossible-travel", "data-exfiltration", "unauthorized-access"] as const)
      .map((t) => ({ label: DETECTION_TYPE_META[t].label.replace(" ", "\n"), value: d24.filter((d) => d.type === t).length, color: DETECTION_TYPE_META[t].color }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 8);

    const incidentsActive = store.incidents.filter((i) => i.status === "active" || i.status === "investigating");

    const priorityVulns = store.vulnerabilities
      .filter((v) => v.status === "open" || v.status === "in-progress")
      .map((v) => ({ v, score: v.kv * (v.exploitedInWild ? 1.25 : 1) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);

    const recentDetections = [...store.detections].sort((a, b) => b.timestamp.localeCompare(a.timestamp)).slice(0, 7);

    const topRiskyAssets = [...store.assets].sort((a, b) => b.riskScore - a.riskScore).slice(0, 4);

    return { detections24h: d24, hours, days, byType, byTypeCounts: typeCounts, incidentsActive, priorityVulns, recentDetections, topRiskyAssets };
  }, [store]);

  const hasActiveCritical = incidentsActive.some((i) => i.severity === "critical");
  const flagship = incidentsActive.find((i) => i.severity === "critical") ?? incidentsActive[0];
  const trend = useMemo(() => {
    const ser = store.riskSeries;
    if (ser.length < 14) return 0;
    const recent = ser.slice(-7).reduce((a, p) => a + p.score, 0) / 7;
    const prior = ser.slice(-21, -7).reduce((a, p) => a + p.score, 0) / 14;
    return Math.round((recent - prior) * 10) / 10;
  }, [store.riskSeries]);

  return (
    <div className="space-y-4">
      {/* Alert banner */}
      {hasActiveCritical && flagship ? (
        <motion.div initial={fade.hidden} animate={fade.show} className="flex flex-wrap items-center gap-3 rounded-xl border border-critical/30 bg-critical/8 px-4 py-3">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-critical opacity-60" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-critical" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-semibold text-ink">
              Active critical incident: <Link to={`/incidents/${flagship.id}`} className="text-critical hover:underline">{flagship.title}</Link>
            </p>
            <p className="truncate text-xs text-ink-2">{flagship.attackVector} · {flagship.impact.systemsAffected} systems affected · opened {formatRelative(flagship.openedAt)}</p>
          </div>
          <Link to={`/incidents/${flagship.id}`}>
            <Button size="sm" variant="danger">Open incident <ArrowRight className="h-3.5 w-3.5" /></Button>
          </Link>
        </motion.div>
      ) : null}

      {/* Row A — posture + KPIs */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-12">
        <motion.div initial={fade.hidden} animate={fade.show} className="xl:col-span-4">
          <Card className="h-full">
            <div className="flex flex-col items-center gap-2 px-4 pb-4 pt-5 sm:flex-row sm:justify-center sm:gap-6">
              <Gauge value={health.risk} color={riskColor(health.risk)} label="Risk Score" size={178} glow />
              <div className="w-full min-w-0 sm:w-auto">
                <div className="mb-2 flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-ok" />
                  <span className="text-[13px] font-semibold text-ink">Posture {health.score}/100</span>
                  {trend < 0 ? (
                    <span className="rounded bg-ok/10 px-1.5 py-0.5 font-mono text-[10px] text-ok">▲ {Math.abs(trend)} wk</span>
                  ) : (
                    <span className="rounded bg-critical/10 px-1.5 py-0.5 font-mono text-[10px] text-critical">▼ {Math.abs(trend)} wk</span>
                  )}
                </div>
                <div className="space-y-1.5">
                  {[
                    { label: "Critical findings open", value: health.criticalOpen, color: severityHex("critical") },
                    { label: "High findings open", value: health.highOpen, color: severityHex("high") },
                    { label: "KEV items unpatched", value: health.kevOpen, color: severityHex("medium") },
                    { label: "Exposed assets", value: health.exposedAssets, color: "#94a0b4" },
                  ].map((r) => (
                    <div key={r.label} className="flex items-center gap-2">
                      <span className="w-40 truncate text-xs text-ink-2">{r.label}</span>
                      <div className="h-1 flex-1 overflow-hidden rounded-full bg-elevated">
                        <div className="h-full rounded-full" style={{ width: `${Math.min(100, r.value * 6)}%`, background: r.color }} />
                      </div>
                      <span className="w-6 text-right font-mono text-xs text-ink tabular">{r.value}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex items-center gap-3 border-t border-edge pt-2.5 text-[11px] text-ink-3">
                  <span>MTTR <span className="font-mono text-ink-2">{health.meanTimeToRemediateHours}h</span></span>
                  <span>Coverage <span className="font-mono text-ink-2">{health.coverage}%</span></span>
                  <span className="ml-auto"><Link to="/risk" className="inline-flex items-center gap-0.5 text-signal hover:text-[#8ad9ff]">Risk detail <ChevronRight className="h-3 w-3" /></Link></span>
                </div>
              </div>
            </div>
          </Card>
        </motion.div>

        <motion.div initial={fade.hidden} animate={fade.show} transition={{ delay: 0.04 }} className="xl:col-span-2">
          <StatCard
            label="Critical Findings"
            value={health.criticalOpen}
            icon={<Flame className="h-4 w-4" />}
            tone="danger"
            delta={2}
            spark={store.riskSeries.slice(-21).map((p) => p.critical)}
            sparkColor="#ff5266"
            footer={`${health.kevOpen} KEV unpatched`}
            to="/vulnerabilities?severity=critical"
          />
        </motion.div>
        <motion.div initial={fade.hidden} animate={fade.show} transition={{ delay: 0.08 }} className="xl:col-span-2">
          <StatCard
            label="Active Incidents"
            value={health.activeIncidents}
            icon={<Siren className="h-4 w-4" />}
            tone="danger"
            delta={1}
            spark={store.riskSeries.slice(-21).map((p) => p.high)}
            sparkColor="#ff9f43"
            footer={`${incidentsActive.filter((i) => i.severity === "critical").length} critical`}
            to="/incidents"
          />
        </motion.div>
        <motion.div initial={fade.hidden} animate={fade.show} transition={{ delay: 0.12 }} className="xl:col-span-2">
          <StatCard
            label="Vulnerable Assets"
            value={store.assets.filter((a) => a.vulnerabilityIds.length > 0 && a.status !== "offline").length}
            icon={<Server className="h-4 w-4" />}
            tone="warn"
            delta={3}
            deltaInvert
            spark={store.assets.map((a) => a.riskScore).slice(0, 21)}
            sparkColor="#ffcd5c"
            footer={`${health.crownJewelExposed} crown jewels exposed`}
            to="/assets?exposure=internet"
          />
        </motion.div>
        <motion.div initial={fade.hidden} animate={fade.show} transition={{ delay: 0.16 }} className="xl:col-span-2">
          <StatCard
            label="Detections · 24h"
            value={detections24h.length}
            icon={<Radar className="h-4 w-4" />}
            tone="signal"
            delta={detections24h.length > 90 ? 12 : -4}
            spark={days}
            sparkColor="#4cc2ff"
            footer={`${detections24h.filter((d) => d.status === "new").length} awaiting triage`}
            to="/detections"
          />
        </motion.div>
      </div>

      {/* Row B — threat activity */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <motion.div initial={fade.hidden} animate={fade.show} transition={{ delay: 0.1 }} className="xl:col-span-8">
          <SectionShell
            title="Threat Activity"
            subtitle="Detection volume · last 24 hours"
            right={
              <div className="flex gap-1 rounded-lg border border-edge bg-surface-2 p-0.5">
                {(["24h", "7d"] as const).map((w) => (
                  <button
                    key={w}
                    onClick={() => setWindow(w)}
                    className={cn(
                      "rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors",
                      window === w ? "bg-signal/15 text-signal" : "text-ink-3 hover:text-ink-2",
                    )}
                  >
                    {w}
                  </button>
                ))}
              </div>
            }
          >
            <div className="px-4 pb-2 pt-4">
              <AreaChart
                labels={Array.from({ length: 24 }, (_, i) => `${String((24 - i) % 24 === 0 ? 0 : 24 - i).padStart(2, "0")}h`)}
                series={[
                  { name: "Detections", color: "#4cc2ff", points: hours.map((h) => h.count) },
                  { name: "Critical / High", color: "#ff5266", points: hours.map((h) => h.sev) },
                ]}
                height={196}
                xTickCount={6}
              />
            </div>
          </SectionShell>
        </motion.div>

        <motion.div initial={fade.hidden} animate={fade.show} transition={{ delay: 0.14 }} className="xl:col-span-4">
          <SectionShell title="Detection Mix · 24h" subtitle="By detection type" bodyClassName="p-4">
            <Bars data={byTypeCounts} height={130} />
            <div className="mt-2 space-y-1.5 border-t border-edge pt-3">
              {byType.slice(0, 3).map((b) => (
                <div key={b.severity} className="flex items-center justify-between text-xs">
                  <SeverityBadge severity={b.severity} />
                  <span className="font-mono text-ink tabular">{b.count}</span>
                </div>
              ))}
            </div>
          </SectionShell>
        </motion.div>
      </div>

      {/* Row C — incidents, actions, recent detections */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <motion.div initial={fade.hidden} animate={fade.show} transition={{ delay: 0.16 }} className="xl:col-span-5">
          <SectionShell
            title="Active Incidents"
            subtitle={`${incidentsActive.length} requiring attention`}
            right={<ViewAll to="/incidents">All incidents</ViewAll>}
            bodyClassName="divide-y divide-edge"
          >
            {incidentsActive.slice(0, 5).map((i) => (
              <Link key={i.id} to={`/incidents/${i.id}`} className="group flex items-center gap-3 px-5 py-3 transition-colors hover:bg-surface-2/50">
                <span className="w-1 self-stretch rounded-full" style={{ background: severityHex(i.severity) }} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-medium text-ink group-hover:text-signal">{i.title}</p>
                  <p className="mt-0.5 font-mono text-[10.5px] text-ink-3">
                    {i.id} · {i.assetIds.length} assets · {i.detectionIds.length} detections · {formatRelative(i.updatedAt)}
                  </p>
                </div>
                <StatusChip {...{ chip: i.status === "active" ? "bg-critical/10 text-critical border-critical/30" : "bg-low/10 text-low border-low/30", dot: i.status === "active" ? "bg-critical" : "bg-low", label: i.status }} />
              </Link>
            ))}
          </SectionShell>
        </motion.div>

        <motion.div initial={fade.hidden} animate={fade.show} transition={{ delay: 0.2 }} className="xl:col-span-4">
          <SectionShell
            title="Priority Actions"
            subtitle="Highest-leverage next steps"
            right={<Wrench className="h-4 w-4 text-ink-3" />}
            bodyClassName="divide-y divide-edge"
          >
            {priorityVulns.map(({ v }, i) => (
              <Link key={v.id} to={`/vulnerabilities/${v.id}`} className="group flex items-start gap-3 px-5 py-3 transition-colors hover:bg-surface-2/50">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-edge bg-surface-2 font-mono text-[10px] text-ink-3">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-medium leading-snug text-ink group-hover:text-signal">
                    Remediate <span className="font-mono text-[12px]">{v.cveId}</span>
                  </p>
                  <p className="mt-0.5 line-clamp-2 text-xs text-ink-2">{v.title}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    <SeverityBadge severity={v.severity} />
                    {v.exploitedInWild ? <Tag>KEV</Tag> : null}
                    <span className="font-mono text-[10px] text-ink-3">{v.assetIds.length} assets</span>
                  </div>
                </div>
                <ChevronRight className="mt-1.5 h-4 w-4 shrink-0 text-ink-3 transition-transform group-hover:translate-x-0.5 group-hover:text-signal" />
              </Link>
            ))}
            {flagship ? (
              <Link to={`/incidents/${flagship.id}`} className="group flex items-start gap-3 px-5 py-3 transition-colors hover:bg-surface-2/50">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-edge bg-surface-2 font-mono text-[10px] text-ink-3">4</span>
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-medium leading-snug text-ink group-hover:text-signal">Contain {flagship.id}</p>
                  <p className="mt-0.5 line-clamp-2 text-xs text-ink-2">{flagship.title}</p>
                  <div className="mt-1 flex items-center gap-1.5">
                    <SeverityBadge severity={flagship.severity} />
                    <span className="font-mono text-[10px] text-ink-3">{flagship.impact.systemsAffected} systems</span>
                  </div>
                </div>
                <ChevronRight className="mt-1.5 h-4 w-4 shrink-0 text-ink-3 transition-transform group-hover:translate-x-0.5 group-hover:text-signal" />
              </Link>
            ) : null}
            <Link to="/analyst" className="group flex items-center gap-3 px-5 py-3 transition-colors hover:bg-signal/5">
              <BrainPrompt />
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-medium text-ink group-hover:text-signal">Ask the analyst what to do first</p>
                <p className="mt-0.5 text-xs text-ink-2">Reasoning-backed prioritization across findings, exposure and incidents</p>
              </div>
              <ChevronRight className="h-4 w-4 text-ink-3 group-hover:text-signal" />
            </Link>
          </SectionShell>
        </motion.div>

        <motion.div initial={fade.hidden} animate={fade.show} transition={{ delay: 0.24 }} className="xl:col-span-3">
          <SectionShell
            title="Recent Detections"
            subtitle="Live feed"
            right={<ViewAll to="/detections">Feed</ViewAll>}
            bodyClassName="divide-y divide-edge"
          >
            {recentDetections.map((d) => {
              const T = DETECTION_TYPE_META[d.type];
              return (
                <Link key={d.id} to={`/detections/${d.id}`} className="group flex items-center gap-2.5 px-4 py-2.5 transition-colors hover:bg-surface-2/50">
                  <span className="relative flex h-2 w-2 shrink-0">
                    {d.status === "new" ? <span className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-50" style={{ background: severityHex(d.severity) }} /> : null}
                    <span className="relative inline-flex h-2 w-2 rounded-full" style={{ background: severityHex(d.severity) }} />
                  </span>
                  <T.icon className="h-3.5 w-3.5 shrink-0" style={{ color: T.color }} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium text-ink group-hover:text-signal">{d.title}</p>
                    <p className="font-mono text-[9.5px] text-ink-3">{d.id} · {formatRelative(d.timestamp)}</p>
                  </div>
                </Link>
              );
            })}
          </SectionShell>
        </motion.div>
      </div>

      {/* Row D — asset health, vuln exposure, systems */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <motion.div initial={fade.hidden} animate={fade.show} transition={{ delay: 0.26 }} className="xl:col-span-4">
          <SectionShell title="Asset Health" subtitle="Inventory posture" right={<ViewAll to="/assets">Assets</ViewAll>} bodyClassName="p-4">
            <div className="flex flex-col items-center gap-3 sm:flex-row">
              <Donut
                segments={[
                  { label: "Online", value: store.assets.filter((a) => a.status === "online").length, color: "#4ed694" },
                  { label: "Degraded", value: store.assets.filter((a) => a.status === "degraded").length, color: "#ffcd5c" },
                  { label: "Offline", value: store.assets.filter((a) => a.status === "offline").length, color: "#ff5266" },
                  { label: "Unknown", value: store.assets.filter((a) => a.status === "unknown").length, color: "#94a0b4" },
                ]}
                size={132}
                centerLabel={String(store.assets.length)}
                centerSub="assets"
              />
              <div className="w-full min-w-0">
                <Legend segments={[
                  { label: "Online", value: store.assets.filter((a) => a.status === "online").length, color: "#4ed694" },
                  { label: "Degraded", value: store.assets.filter((a) => a.status === "degraded").length, color: "#ffcd5c" },
                  { label: "Offline", value: store.assets.filter((a) => a.status === "offline").length, color: "#ff5266" },
                  { label: "Unknown", value: store.assets.filter((a) => a.status === "unknown").length, color: "#94a0b4" },
                ]} />
              </div>
            </div>
            <div className="mt-4 border-t border-edge pt-3">
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-ink-3">Highest risk assets</p>
              {topRiskyAssets.map((a) => (
                <Link key={a.id} to={`/assets/${a.id}`} className="group flex items-center gap-2.5 rounded-md px-1 py-1.5 hover:bg-surface-2/60">
                  <HardDrive className="h-3.5 w-3.5 shrink-0 text-ink-3" />
                  <span className="min-w-0 flex-1 truncate text-xs text-ink-2 group-hover:text-signal">{a.name}</span>
                  <span className="font-mono text-[10px] text-ink-3">{a.vulnerabilityIds.length} vulns</span>
                  <span className="w-9 text-right font-mono text-xs tabular" style={{ color: riskColor(a.riskScore) }}>{a.riskScore}</span>
                </Link>
              ))}
            </div>
          </SectionShell>
        </motion.div>

        <motion.div initial={fade.hidden} animate={fade.show} transition={{ delay: 0.3 }} className="xl:col-span-4">
          <SectionShell
            title="Vulnerability Exposure"
            subtitle="Open findings by severity"
            right={<ViewAll to="/vulnerabilities">Manage</ViewAll>}
            bodyClassName="p-4"
          >
            <div className="space-y-3.5">
              {SEVERITY_ORDER.filter((s) => s !== "info").map((s) => {
                const count = store.vulnerabilities.filter((v) => v.severity === s && v.status === "open").length;
                const pct = count === 0 ? 0 : Math.min(100, count * 7);
                return (
                  <div key={s}>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="flex items-center gap-1.5 font-medium text-ink-2">
                        <span className="h-2 w-2 rounded-sm" style={{ background: severityHex(s) }} />
                        {s[0].toUpperCase() + s.slice(1)}
                      </span>
                      <span className="font-mono text-ink tabular">{count}</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-elevated">
                      <motion.div
                        className="h-full rounded-full"
                        style={{ background: severityHex(s) }}
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1], delay: 0.2 }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="mt-5 grid grid-cols-2 gap-2 border-t border-edge pt-4 text-center">
              {[
                { label: "Remediation rate", value: `${health.remediationRate}%`, icon: CheckCircle2, color: "text-ok" },
                { label: "Mean time to remediate", value: `${health.meanTimeToRemediateHours}h`, icon: GaugeIcon, color: "text-signal" },
                { label: "Exposed crown jewels", value: health.crownJewelExposed, icon: Eye, color: "text-critical" },
                { label: "Asset coverage", value: `${health.coverage}%`, icon: Boxes, color: "text-violet" },
              ].map((m) => (
                <div key={m.label} className="rounded-lg border border-edge bg-surface-2/60 px-2 py-2.5">
                  <m.icon className={cn("mx-auto mb-1 h-3.5 w-3.5", m.color)} />
                  <p className="font-mono text-base font-semibold tabular text-ink">{m.value}</p>
                  <p className="text-[10px] text-ink-3">{m.label}</p>
                </div>
              ))}
            </div>
          </SectionShell>
        </motion.div>

        <motion.div initial={fade.hidden} animate={fade.show} transition={{ delay: 0.34 }} className="xl:col-span-4">
          <SectionShell title="Detection Activity" subtitle="7-day heatmap · hourly" bodyClassName="p-4">
            <ActivityHeatmap detections={store.detections} />
            <div className="mt-4 border-t border-edge pt-3">
              <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-3">
                <Crosshair className="h-3 w-3" /> System status
              </p>
              <div className="space-y-1">
                {store.components.slice(0, 5).map((c) => (
                  <div key={c.id} className="flex items-center gap-2 text-xs">
                    <span className={cn("h-1.5 w-1.5 rounded-full", c.status === "operational" ? "bg-ok" : "animate-pulse-dot bg-warn")} />
                    <span className="flex-1 truncate text-ink-2">{c.name}</span>
                    {c.status !== "operational" ? (
                      <span className="font-mono text-[10px] uppercase text-warn">{c.status}</span>
                    ) : (
                      <span className="font-mono text-[10px] text-ink-3">{c.latencyMs}ms</span>
                    )}
                  </div>
                ))}
              </div>
              <Link to="/risk" className="mt-2.5 inline-flex items-center gap-0.5 text-xs font-medium text-signal hover:text-[#8ad9ff]">
                Full system status <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </SectionShell>
        </motion.div>
      </div>
    </div>
  );
}

function BrainPrompt() {
  return (
    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-signal/30 bg-signal/10 text-signal">
      <AlertOctagon className="h-3.5 w-3.5" />
    </span>
  );
}
