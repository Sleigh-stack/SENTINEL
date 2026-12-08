import { useEffect, useMemo, useState } from "react";
import { NavLink, Outlet, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { Bell, BrainCircuit, ChevronRight, Menu, Search, ShieldAlert, ShieldCheck, X } from "lucide-react";
import { useSentinelStore } from "@/store/useSentinelStore";
import { useUiStore } from "@/store/useUiStore";
import { cn } from "@/lib/utils";
import { NAV_ITEMS, TITLES } from "./nav";
import { CommandPalette } from "./CommandPalette";
import { ToastHost } from "@/components/ui/toast";
import { formatTime } from "@/lib/time";
import { COMPONENT_STATUS_META } from "@/lib/meta";
import { Kbd } from "@/components/ui/core";
import { AnimatePresence, motion } from "framer-motion";
import { BootScreen } from "./BootScreen";
import { ErrorState } from "@/components/ui/feedback";

import { OverviewPage } from "@/pages/OverviewPage";
import { AssetsPage } from "@/pages/AssetsPage";
import { AssetDetailPage } from "@/pages/AssetDetailPage";
import { VulnerabilitiesPage } from "@/pages/VulnerabilitiesPage";
import { VulnerabilityDetailPage } from "@/pages/VulnerabilityDetailPage";
import { ThreatsPage } from "@/pages/ThreatsPage";
import { ThreatDetailPage } from "@/pages/ThreatDetailPage";
import { IncidentsPage } from "@/pages/IncidentsPage";
import { IncidentDetailPage } from "@/pages/IncidentDetailPage";
import { DetectionsPage } from "@/pages/DetectionsPage";
import { DetectionDetailPage } from "@/pages/DetectionDetailPage";
import { RiskPage } from "@/pages/RiskPage";
import { AnalystPage } from "@/pages/AnalystPage";

export function AppShell() {
  const init = useSentinelStore((s) => s.init);
  const loadState = useSentinelStore((s) => s.loadState);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    init();
  }, [init, retry]);

  if (loadState === "loading") return <BootScreen />;
  if (loadState === "error") {
    return (
      <div className="flex h-full items-center justify-center">
        <ErrorState onRetry={() => setRetry((r) => r + 1)} />
      </div>
    );
  }

  return (
    <div className="flex h-full">
      <Sidebar />
      <div className="relative flex min-w-0 flex-1 flex-col">
        <Topbar />
        <main className="relative min-h-0 flex-1 overflow-y-auto thin-scroll">
          <div className="tech-grid pointer-events-none absolute inset-0" />
          <div className="relative mx-auto max-w-[1500px] px-4 pb-10 pt-5 lg:px-6">
            <Routes>
              <Route path="/" element={<OverviewPage />} />
              <Route path="/assets" element={<AssetsPage />} />
              <Route path="/assets/:id" element={<AssetDetailPage />} />
              <Route path="/vulnerabilities" element={<VulnerabilitiesPage />} />
              <Route path="/vulnerabilities/:id" element={<VulnerabilityDetailPage />} />
              <Route path="/threats" element={<ThreatsPage />} />
              <Route path="/threats/:id" element={<ThreatDetailPage />} />
              <Route path="/incidents" element={<IncidentsPage />} />
              <Route path="/incidents/:id" element={<IncidentDetailPage />} />
              <Route path="/detections" element={<DetectionsPage />} />
              <Route path="/detections/:id" element={<DetectionDetailPage />} />
              <Route path="/risk" element={<RiskPage />} />
              <Route path="/analyst" element={<AnalystPage />} />
              <Route path="*" element={<OverviewPage />} />
            </Routes>
            <Outlet />
          </div>
        </main>
      </div>
      <CommandPalette />
      <ToastHost />
    </div>
  );
}

/* ------------------------------------------------------------------ */

function usePageTitle() {
  const loc = useLocation();
  const segment = loc.pathname.split("/")[1];
  const detail = loc.pathname.split("/").length > 2;
  const base = TITLES[`/${segment}`];
  if (!base) return { title: "SENTINEL", sub: "" };
  if (detail) {
    const entity = loc.pathname.split("/")[2].toUpperCase();
    return { title: base.title, sub: `${entity} · detail view`, crumb: entity };
  }
  return { ...base, crumb: undefined };
}

function Topbar() {
  const setPaletteOpen = useUiStore((s) => s.setPaletteOpen);
  const [mobileNav, setMobileNav] = useState(false);
  const [clock, setClock] = useState(() => new Date());
  const components = useSentinelStore((s) => s.components);
  const activeIncidents = useSentinelStore((s) => s.incidents.filter((i) => i.status === "active" || i.status === "investigating").length);

  useEffect(() => {
    const t = setInterval(() => setClock(new Date()), 30_000);
    return () => clearInterval(t);
  }, []);

  const { title, sub } = usePageTitle();
  const degraded = components.filter((c) => c.status !== "operational").length;

  return (
    <header className="relative z-20 flex h-14 shrink-0 items-center gap-3 border-b border-edge bg-base/80 px-4 backdrop-blur-md lg:px-6">
      <button className="rounded-md p-1.5 text-ink-2 hover:bg-surface-2 lg:hidden" onClick={() => setMobileNav(true)} aria-label="Open navigation">
        <Menu className="h-4.5 w-4.5" />
      </button>
      <div className="min-w-0">
        <div className="flex items-center gap-1.5 text-[13px] font-semibold tracking-tight text-ink">
          {sub ? <span className="hidden text-ink-3 sm:inline">{title}</span> : <span>{title}</span>}
          {sub ? (
            <>
              <ChevronRight className="h-3 w-3 text-ink-3" />
              <span className="truncate font-mono text-xs text-signal">{sub}</span>
            </>
          ) : null}
        </div>
      </div>
      <div className="ml-auto flex items-center gap-2.5">
        <button
          onClick={() => setPaletteOpen(true)}
          className="hidden h-8 items-center gap-2 rounded-lg border border-edge-strong bg-surface-2 px-3 text-xs text-ink-3 transition-colors hover:border-ink-3 hover:text-ink-2 md:flex"
        >
          <Search className="h-3.5 w-3.5" />
          <span>Search intelligence…</span>
          <Kbd className="ml-2">⌘K</Kbd>
        </button>
        <button onClick={() => setPaletteOpen(true)} className="rounded-lg border border-edge-strong bg-surface-2 p-2 text-ink-3 md:hidden" aria-label="Search">
          <Search className="h-4 w-4" />
        </button>

        <div className="hidden items-center gap-1.5 rounded-lg border border-edge-strong bg-surface-2 px-2.5 py-1.5 lg:flex" title={`${degraded} component(s) degraded`}>
          <span className={cn("h-1.5 w-1.5 rounded-full", degraded > 0 ? "animate-pulse-dot bg-warn" : "bg-ok")} />
          <span className="font-mono text-[11px] text-ink-2">{degraded > 0 ? `${degraded} degraded` : "systems nominal"}</span>
        </div>

        <NavLink to="/incidents" className="relative rounded-lg border border-edge-strong bg-surface-2 p-2 text-ink-3 transition-colors hover:text-ink" aria-label="Active incidents">
          <Bell className="h-4 w-4" />
          {activeIncidents > 0 ? (
            <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-critical px-1 font-mono text-[9px] font-bold text-white">
              {activeIncidents}
            </span>
          ) : null}
        </NavLink>

        <NavLink to="/analyst" className="hidden items-center gap-1.5 rounded-lg border border-signal/30 bg-signal/10 px-2.5 py-1.5 text-xs font-medium text-signal transition-colors hover:bg-signal/15 sm:flex" title="AI Security Analyst">
          <BrainCircuit className="h-3.5 w-3.5" />
          <span className="hidden xl:inline">Analyst</span>
        </NavLink>

        <div className="hidden h-8 items-center gap-2 rounded-lg border border-edge-strong bg-surface-2 px-2.5 font-mono text-[11px] text-ink-3 2xl:flex" title="Current time (UTC)">
          {formatTime(clock.toISOString())} <span className="text-ink-3/70">UTC</span>
        </div>

        <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-edge-strong bg-surface-2 text-xs font-semibold text-signal" title="Signed in as Analyst">
          AK
        </div>
      </div>

      <AnimatePresence>
        {mobileNav ? (
          <motion.div
            className="fixed inset-0 z-[70] lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div className="absolute inset-0 bg-black/60" onClick={() => setMobileNav(false)} />
            <motion.aside
              className="absolute inset-y-0 left-0 w-72 border-r border-edge bg-surface p-4"
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: "spring", stiffness: 400, damping: 40 }}
            >
              <div className="mb-4 flex items-center justify-between">
                <Brand />
                <button onClick={() => setMobileNav(false)} className="rounded p-1 text-ink-3 hover:text-ink" aria-label="Close">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <MobileNav onNavigate={() => setMobileNav(false)} />
            </motion.aside>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  );
}

function Brand() {
  return (
    <div className="flex items-center gap-2.5">
      <div className="relative flex h-8 w-8 items-center justify-center">
        <ShieldCheck className="h-7 w-7 text-signal" strokeWidth={1.6} />
        <span className="absolute h-1.5 w-1.5 rounded-full bg-signal text-glow-signal" />
      </div>
      <div className="leading-none">
        <p className="text-[15px] font-bold tracking-[0.18em] text-ink">SENTINEL</p>
        <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.3em] text-ink-3">Security Ops</p>
      </div>
    </div>
  );
}

function Sidebar() {
  const badges = useSidebarBadges();
  const loc = useLocation();
  const health = useSentinelStore((s) => s.health);
  const users = useSentinelStore((s) => s.users);

  return (
    <aside className="hidden w-60 shrink-0 flex-col border-r border-edge bg-surface/70 lg:flex">
      <div className="px-4 pb-5 pt-4">
        <Brand />
      </div>
      <nav className="flex-1 overflow-y-auto thin-scroll px-3">
        {(["Operations", "Intelligence", "Analyst"] as const).map((section) => (
          <div key={section} className="mb-4">
            <p className="mb-1.5 px-2 font-mono text-[9.5px] font-semibold uppercase tracking-[0.22em] text-ink-3">{section}</p>
            <div className="space-y-0.5">
              {NAV_ITEMS.filter((i) => i.section === section).map((item) => {
                const active = item.match === "/" ? loc.pathname === "/" : loc.pathname.startsWith(item.match!);
                const badge = badges[item.badgeKey ?? ""];
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={cn(
                      "group relative flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors",
                      active ? "bg-signal/10 text-signal" : "text-ink-2 hover:bg-surface-2 hover:text-ink",
                    )}
                  >
                    {active ? <span className="absolute left-0 top-1/2 h-4 w-0.5 -translate-y-1/2 rounded-full bg-signal" /> : null}
                    <item.icon className={cn("h-4 w-4", active ? "text-signal" : "text-ink-3 group-hover:text-ink-2")} />
                    <span className="flex-1">{item.label}</span>
                    {badge ? (
                      <span className={cn("rounded-full px-1.5 font-mono text-[10px] tabular", badge.tone === "danger" ? "bg-critical/15 text-critical" : "bg-surface-2 text-ink-2")}>
                        {badge.count}
                      </span>
                    ) : null}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-edge p-3">
        <div className="mb-2.5 flex items-center gap-2 rounded-lg border border-edge bg-surface-2 px-2.5 py-2">
          <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", health && health.risk >= 70 ? "animate-pulse-dot bg-critical" : "bg-ok")} />
          <div className="min-w-0 leading-tight">
            <p className="text-[11px] font-medium text-ink">Posture {health?.score}</p>
            <p className="font-mono text-[9.5px] text-ink-3">risk {health?.risk} · {health?.activeIncidents} incident{health?.activeIncidents === 1 ? "" : "s"} active</p>
          </div>
        </div>
        {users[0] ? (
          <div className="flex items-center gap-2.5 px-1">
            <div className="flex h-7 w-7 items-center justify-center rounded-md text-[11px] font-bold" style={{ background: `${users[0].color}1e`, color: users[0].color }}>
              {users[0].name.split(" ").map((p) => p[0]).join("")}
            </div>
            <div className="min-w-0 leading-tight">
              <p className="truncate text-xs font-medium text-ink">{users[0].name}</p>
              <p className="truncate text-[10px] text-ink-3">{users[0].role}</p>
            </div>
          </div>
        ) : null}
      </div>
    </aside>
  );
}

function MobileNav({ onNavigate }: { onNavigate: () => void }) {
  const navigate = useNavigate();
  const badges = useSidebarBadges();
  const loc = useLocation();
  return (
    <nav className="space-y-4">
      {(["Operations", "Intelligence", "Analyst"] as const).map((section) => (
        <div key={section}>
          <p className="mb-1.5 px-2 font-mono text-[9.5px] font-semibold uppercase tracking-[0.22em] text-ink-3">{section}</p>
          <div className="space-y-0.5">
            {NAV_ITEMS.filter((i) => i.section === section).map((item) => {
              const active = item.match === "/" ? loc.pathname === "/" : loc.pathname.startsWith(item.match!);
              const badge = badges[item.badgeKey ?? ""];
              return (
                <button
                  key={item.to}
                  onClick={() => {
                    onNavigate();
                    navigate(item.to);
                  }}
                  className={cn("flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium", active ? "bg-signal/10 text-signal" : "text-ink-2")}
                >
                  <item.icon className="h-4 w-4" />
                  {item.label}
                  {badge ? <span className="ml-auto rounded-full bg-critical/15 px-1.5 font-mono text-[10px] text-critical">{badge.count}</span> : null}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}

function useSidebarBadges(): Record<string, { count: number; tone: "danger" | "neutral" }> {
  const detections = useSentinelStore((s) => s.detections);
  const incidents = useSentinelStore((s) => s.incidents);
  const vulns = useSentinelStore((s) => s.vulnerabilities);
  return useMemo(() => {
    const newDet = detections.filter((d) => d.status === "new").length;
    const active = incidents.filter((i) => i.status === "active" || i.status === "investigating").length;
    const openCritical = vulns.filter((v) => v.severity === "critical" && (v.status === "open" || v.status === "in-progress")).length;
    return {
      detections: { count: newDet, tone: "danger" as const },
      incidents: { count: active, tone: "danger" as const },
      vulnerabilities: { count: openCritical, tone: "danger" as const },
    };
  }, [detections, incidents, vulns]);
}

export { COMPONENT_STATUS_META };
