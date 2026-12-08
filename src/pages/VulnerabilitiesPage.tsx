import { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Bug, Flame, ShieldAlert, Siren } from "lucide-react";
import { useSentinelStore } from "@/store/useSentinelStore";
import type { Severity, Vulnerability, VulnerabilityStatus } from "@/types";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/core";
import { PageHeader, StatCard } from "@/components/shared/PageBits";
import { SearchInput, Select, ToggleChip } from "@/components/ui/inputs";
import { DataTable, sortRows, type Column, type SortDir, type SortSpec } from "@/components/ui/table";
import { SeverityBadge, StatusChip, Tag } from "@/components/ui/badge";
import { SEVERITY_ORDER } from "@/lib/meta";

export function VulnerabilitiesPage() {
  const vulnerabilities = useSentinelStore((s) => s.vulnerabilities);
  const assets = useSentinelStore((s) => s.assets);
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const [q, setQ] = useState("");
  const [sev, setSev] = useState<Severity | "all">((params.get("severity") as Severity) ?? "all");
  const [status, setStatus] = useState<VulnerabilityStatus | "all">("all");
  const [kevOnly, setKevOnly] = useState(false);
  const [exploitOnly, setExploitOnly] = useState(false);
  const [sortKey, setSortKey] = useState<string | null>("kv");
  const [sortDir, setSortDir] = useState<SortDir>("desc");

  const assetNames = useMemo(() => new Map(assets.map((a) => [a.id, a.name])), [assets]);

  const rows = useMemo(() => {
    const ql = q.trim().toLowerCase();
    const filtered = vulnerabilities.filter((v) => {
      if (sev !== "all" && v.severity !== sev) return false;
      if (status !== "all" && v.status !== status) return false;
      if (kevOnly && !v.exploitedInWild) return false;
      if (exploitOnly && !v.hasPublicExploit) return false;
      if (ql && !`${v.cveId} ${v.title} ${v.id} ${v.category} ${v.assetIds.map((a) => assetNames.get(a)).join(" ")}`.toLowerCase().includes(ql)) return false;
      return true;
    });
    const cols: SortSpec<Vulnerability>[] = [
      { key: "kv", sortValue: (r) => r.kv },
      { key: "cveId", sortValue: (r) => r.cveId },
      { key: "cvss", sortValue: (r) => r.cvss },
      { key: "epss", sortValue: (r) => r.epss },
      { key: "discoveredAt", sortValue: (r) => r.discoveredAt },
      { key: "status", sortValue: (r) => r.status },
    ];
    return sortRows(filtered, cols, sortKey, sortDir);
  }, [vulnerabilities, assets, q, sev, status, kevOnly, exploitOnly, sortKey, sortDir, assetNames]);

  const counts = useMemo(() => ({
    open: vulnerabilities.filter((v) => v.status === "open" || v.status === "in-progress").length,
    critical: vulnerabilities.filter((v) => v.severity === "critical" && v.status !== "false-positive").length,
    kev: vulnerabilities.filter((v) => v.exploitedInWild && (v.status === "open" || v.status === "in-progress")).length,
    exploited: vulnerabilities.filter((v) => v.hasPublicExploit && v.status === "open").length,
    mitigated: vulnerabilities.filter((v) => v.status === "mitigated").length,
  }), [vulnerabilities]);

  const columns: Column<Vulnerability>[] = [
    {
      key: "kv",
      header: "KV",
      sortValue: (r) => r.kv,
      cell: (v) => (
        <span className={cn("font-mono text-[13px] font-semibold tabular", v.kv >= 8 ? "text-critical" : v.kv >= 6 ? "text-high" : v.kv >= 4 ? "text-medium" : "text-ink-2")}>
          {v.kv.toFixed(1)}
        </span>
      ),
    },
    {
      key: "severity",
      header: "Severity",
      sortValue: (r) => SEVERITY_ORDER.indexOf(r.severity),
      cell: (v) => <SeverityBadge severity={v.severity} />,
    },
    {
      key: "cveId",
      header: "CVE",
      sortValue: (r) => r.cveId,
      cell: (v) => (
        <div className="flex items-center gap-1.5">
          <span className="font-mono text-[12px] font-medium text-signal">{v.cveId}</span>
          {v.exploitedInWild ? <Tag>KEV</Tag> : null}
        </div>
      ),
    },
    {
      key: "title",
      header: "Finding",
      sortValue: (r) => r.title,
      cell: (v) => (
        <div className="max-w-[340px]">
          <p className="truncate text-[13px] font-medium text-ink">{v.title}</p>
          <p className="truncate text-[10.5px] text-ink-3">{v.category}</p>
        </div>
      ),
    },
    {
      key: "assets",
      header: "Affected",
      sortValue: (r) => r.assetIds.length,
      cell: (v) => (
        <span className="font-mono text-xs text-ink-2 tabular">
          {v.assetIds.length}
          <span className="ml-1 text-ink-3">assets</span>
        </span>
      ),
    },
    {
      key: "cvss",
      header: "CVSS",
      sortValue: (r) => r.cvss,
      cell: (v) => <span className="font-mono text-xs text-ink tabular">{v.cvss.toFixed(1)}</span>,
      hideBelow: "md",
    },
    {
      key: "epss",
      header: "EPSS",
      sortValue: (r) => r.epss,
      cell: (v) => (
        <span className="font-mono text-xs tabular" style={{ color: v.epss > 0.7 ? "#ff5266" : v.epss > 0.4 ? "#ff9f43" : "#94a0b4" }}>
          {(v.epss * 100).toFixed(1)}%
        </span>
      ),
      hideBelow: "md",
    },
    {
      key: "exploit",
      header: "Exploit",
      sortValue: (r) => (r.hasPublicExploit ? 1 : 0),
      cell: (v) => (v.hasPublicExploit ? <span className="text-[11px] font-medium text-critical">Public</span> : <span className="text-[11px] text-ink-3">—</span>),
      hideBelow: "lg",
    },
    {
      key: "discoveredAt",
      header: "Discovered",
      sortValue: (r) => r.discoveredAt,
      cell: (v) => <span className="font-mono text-[11px] text-ink-3">{new Date(v.discoveredAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</span>,
      hideBelow: "xl",
    },
    {
      key: "status",
      header: "Status",
      sortValue: (r) => r.status,
      cell: (v) => <StatusChip {...({ chip: v.status === "open" ? "bg-critical/10 text-critical border-critical/30" : v.status === "in-progress" ? "bg-high/10 text-high border-high/30" : v.status === "mitigated" ? "bg-ok/10 text-ok border-ok/30" : v.status === "risk-accepted" ? "bg-medium/10 text-medium border-medium/30" : "bg-ink-3/10 text-ink-2 border-ink-3/30", dot: v.status === "open" ? "bg-critical" : v.status === "in-progress" ? "bg-high" : v.status === "mitigated" ? "bg-ok" : v.status === "risk-accepted" ? "bg-medium" : "bg-ink-3" })} label={v.status} />,
    },
  ];

  return (
    <div>
      <PageHeader title="Vulnerability Management" sub="Prioritized findings across the estate" right={<div className="hidden items-center gap-2 rounded-lg border border-edge bg-surface-2 px-3 py-1.5 font-mono text-xs text-ink-2 md:flex"><ShieldAlert className="h-3.5 w-3.5 text-signal" /> {vulnerabilities.length} findings tracked</div>} />

      <div className="mb-4 grid grid-cols-2 gap-3 xl:grid-cols-5">
        <StatCard label="Open Findings" value={counts.open} icon={<Bug className="h-4 w-4" />} tone="warn" footer={`${counts.mitigated} mitigated`} />
        <StatCard label="Critical" value={counts.critical} icon={<Flame className="h-4 w-4" />} tone="danger" to="/vulnerabilities?severity=critical" />
        <StatCard label="KEV Unpatched" value={counts.kev} icon={<Siren className="h-4 w-4" />} tone="danger" footer="known exploited vulnerabilities" />
        <StatCard label="With Public Exploit" value={counts.exploited} icon={<ShieldAlert className="h-4 w-4" />} tone="warn" />
        <div className="hidden xl:block"><StatCard label="Mitigated" value={counts.mitigated} icon={<Bug className="h-4 w-4" />} tone="ok" /></div>
      </div>

      <Card>
        <div className="flex flex-wrap items-center gap-2 border-b border-edge px-4 py-3">
          <SearchInput value={q} onChange={setQ} placeholder="Search CVE, title, affected asset…" className="w-full sm:w-80" />
          <div className="ml-auto flex flex-wrap items-center gap-1.5">
            <Select value={sev} onChange={(e) => setSev(e.target.value as Severity | "all")} className="h-7.5 w-32 text-xs">
              <option value="all">All severities</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </Select>
            <Select value={status} onChange={(e) => setStatus(e.target.value as VulnerabilityStatus | "all")} className="h-7.5 w-36 text-xs">
              <option value="all">All statuses</option>
              <option value="open">Open</option>
              <option value="in-progress">In progress</option>
              <option value="mitigated">Mitigated</option>
              <option value="risk-accepted">Risk accepted</option>
              <option value="false-positive">False positive</option>
            </Select>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 px-4 py-2.5">
          <ToggleChip active={kevOnly} onClick={() => setKevOnly(!kevOnly)} className="text-[11px]">
            <Siren className="h-3 w-3" /> KEV only
          </ToggleChip>
          <ToggleChip active={exploitOnly} onClick={() => setExploitOnly(!exploitOnly)} className="text-[11px]">
            <Bug className="h-3 w-3" /> Public exploit
          </ToggleChip>
          <span className="ml-auto self-center font-mono text-[10px] text-ink-3">{rows.length} results</span>
        </div>
        <DataTable
          columns={columns}
          rows={rows}
          sortKey={sortKey}
          sortDir={sortDir}
          onSort={(k) => {
            if (sortKey === k) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
            else { setSortKey(k); setSortDir("desc"); }
          }}
          onRowClick={(v) => navigate(`/vulnerabilities/${v.id}`)}
          empty={<span className="text-sm text-ink-3">No findings match the current filters.</span>}
        />
      </Card>
    </div>
  );
}
