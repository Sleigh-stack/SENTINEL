import { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { HardDrive, Server, ShieldCheck } from "lucide-react";
import { useSentinelStore } from "@/store/useSentinelStore";
import type { Asset, AssetCategory, AssetStatus, Exposure } from "@/types";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/core";
import { PageHeader, StatCard } from "@/components/shared/PageBits";
import { SearchInput, Select, ToggleChip } from "@/components/ui/inputs";
import { DataTable, sortRows, type Column, type SortDir, type SortSpec } from "@/components/ui/table";
import { StatusChip, Tag } from "@/components/ui/badge";
import { ASSET_CATEGORY_META, ASSET_STATUS_META, CRITICALITY_META, EXPOSURE_META, riskColor } from "@/lib/meta";
import { formatRelative } from "@/lib/time";

const CATEGORIES: (AssetCategory | "all")[] = ["all", "server", "endpoint", "network", "database", "container", "cloud", "service"];

export function AssetsPage() {
  const assets = useSentinelStore((s) => s.assets);
  const vulnerabilities = useSentinelStore((s) => s.vulnerabilities);
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const [q, setQ] = useState("");
  const [cat, setCat] = useState<AssetCategory | "all">((params.get("category") as AssetCategory) ?? "all");
  const [env, setEnv] = useState("all");
  const [exp, setExp] = useState<Exposure | "all">((params.get("exposure") as Exposure) ?? "all");
  const [status, setStatus] = useState<AssetStatus | "all">("all");
  const [sortKey, setSortKey] = useState<string | null>("riskScore");
  const [sortDir, setSortDir] = useState<SortDir>("desc");

  const vulnCount = useMemo(() => {
    const m = new Map<string, number>();
    for (const v of vulnerabilities) if (v.status === "open" || v.status === "in-progress") for (const a of v.assetIds) m.set(a, (m.get(a) ?? 0) + 1);
    return m;
  }, [vulnerabilities]);

  const rows = useMemo(() => {
    const ql = q.trim().toLowerCase();
    const filtered = assets.filter((a) => {
      if (cat !== "all" && a.category !== cat) return false;
      if (env !== "all" && a.environment !== env) return false;
      if (exp !== "all" && a.exposure !== exp) return false;
      if (status !== "all" && a.status !== status) return false;
      if (ql && !`${a.name} ${a.hostname} ${a.ip} ${a.owner} ${a.tags.join(" ")} ${a.os}`.toLowerCase().includes(ql)) return false;
      return true;
    });
    const cols: SortSpec<Asset>[] = [
      { key: "riskScore", sortValue: (r) => r.riskScore },
      { key: "name", sortValue: (r) => r.name },
      { key: "category", sortValue: (r) => r.category },
      { key: "exposure", sortValue: (r) => r.exposure },
      { key: "status", sortValue: (r) => r.status },
    ];
    return sortRows(filtered, cols, sortKey, sortDir);
  }, [assets, q, cat, env, exp, status, sortKey, sortDir]);

  const columns: Column<Asset>[] = [
    {
      key: "riskScore",
      header: "Risk",
      sortValue: (r) => r.riskScore,
      cell: (a) => (
        <span className="font-mono text-[13px] font-semibold tabular" style={{ color: riskColor(a.riskScore) }}>
          {a.riskScore}
        </span>
      ),
    },
    {
      key: "name",
      header: "Asset",
      sortValue: (r) => r.name,
      cell: (a) => (
        <div className="flex items-center gap-2.5">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-edge bg-surface-2" style={{ color: ASSET_CATEGORY_META[a.category].color }}>
            {(() => { const I = ASSET_CATEGORY_META[a.category].icon; return <I className="h-3.5 w-3.5" />; })()}
          </span>
          <div className="min-w-0 leading-tight">
            <p className="truncate text-[13px] font-medium text-ink">{a.name}</p>
            <p className="truncate font-mono text-[10px] text-ink-3">{a.hostname}</p>
          </div>
        </div>
      ),
    },
    {
      key: "ip",
      header: "Address",
      sortValue: (r) => r.ip,
      cell: (a) => <span className="font-mono text-[12px] text-ink-2">{a.ip}</span>,
      hideBelow: "lg",
    },
    {
      key: "category",
      header: "Type",
      sortValue: (r) => r.category,
      cell: (a) => <span className="text-[12.5px] text-ink-2 capitalize">{a.category}</span>,
      hideBelow: "md",
    },
    {
      key: "criticality",
      header: "Criticality",
      sortValue: (r) => r.criticality,
      cell: (a) => <StatusChip {...CRITICALITY_META[a.criticality]} label={CRITICALITY_META[a.criticality].label} />,
      hideBelow: "md",
    },
    {
      key: "exposure",
      header: "Exposure",
      sortValue: (r) => r.exposure,
      cell: (a) => <StatusChip {...EXPOSURE_META[a.exposure]} label={EXPOSURE_META[a.exposure].label} />,
      hideBelow: "md",
    },
    {
      key: "vulns",
      header: "Findings",
      sortValue: (r) => vulnCount.get(r.id) ?? 0,
      cell: (a) => {
        const n = vulnCount.get(a.id) ?? 0;
        return <span className={cn("font-mono text-xs tabular", n > 0 ? "text-warn" : "text-ink-3")}>{n}</span>;
      },
    },
    {
      key: "status",
      header: "Status",
      sortValue: (r) => r.status,
      cell: (a) => <StatusChip {...ASSET_STATUS_META[a.status]} label={ASSET_STATUS_META[a.status].label} />,
    },
    {
      key: "lastSeen",
      header: "Last seen",
      sortValue: (r) => r.lastSeen,
      cell: (a) => <span className="font-mono text-[11px] text-ink-3">{formatRelative(a.lastSeen)}</span>,
      hideBelow: "xl",
    },
  ];

  const counts = useMemo(() => ({
    total: assets.length,
    exposed: assets.filter((a) => a.exposure === "internet").length,
    crown: assets.filter((a) => a.criticality === "crown-jewel").length,
    highRisk: assets.filter((a) => a.riskScore >= 60).length,
    offline: assets.filter((a) => a.status === "offline").length,
  }), [assets]);

  return (
    <div>
      <PageHeader title="Asset Intelligence" sub="Inventory, exposure and risk across the estate" right={<div className="hidden items-center gap-2 rounded-lg border border-edge bg-surface-2 px-3 py-1.5 font-mono text-xs text-ink-2 md:flex"><ShieldCheck className="h-3.5 w-3.5 text-ok" /> {counts.total} assets tracked</div>} />

      <div className="mb-4 grid grid-cols-2 gap-3 xl:grid-cols-5">
        <StatCard label="Total Assets" value={counts.total} icon={<Server className="h-4 w-4" />} tone="signal" />
        <StatCard label="Internet Exposed" value={counts.exposed} icon={<HardDrive className="h-4 w-4" />} tone="warn" footer={`${counts.crown} crown jewels exposed`} to="/assets?exposure=internet" />
        <StatCard label="High Risk" value={counts.highRisk} icon={<ShieldCheck className="h-4 w-4" />} tone="danger" footer="risk score ≥ 60" />
        <StatCard label="Crown Jewels" value={counts.crown} icon={<ShieldCheck className="h-4 w-4" />} tone="violet" />
        <div className="hidden xl:block"><StatCard label="Offline" value={counts.offline} icon={<HardDrive className="h-4 w-4" />} tone="warn" /></div>
      </div>

      <Card>
        <div className="flex flex-wrap items-center gap-2 border-b border-edge px-4 py-3">
          <SearchInput value={q} onChange={setQ} placeholder="Search name, hostname, IP, owner, tag…" className="w-full sm:w-72" />
          <div className="ml-auto flex flex-wrap items-center gap-1.5">
            <Select value={cat} onChange={(e) => setCat(e.target.value as AssetCategory | "all")} className="h-7.5 w-32 text-xs">
              <option value="all">All types</option>
              {CATEGORIES.filter((c) => c !== "all").map((c) => <option key={c} value={c}>{c}</option>)}
            </Select>
            <Select value={env} onChange={(e) => setEnv(e.target.value)} className="h-7.5 w-32 text-xs">
              <option value="all">All environments</option>
              <option value="production">Production</option>
              <option value="staging">Staging</option>
              <option value="development">Development</option>
            </Select>
            <Select value={exp} onChange={(e) => setExp(e.target.value as Exposure | "all")} className="h-7.5 w-32 text-xs">
              <option value="all">All exposure</option>
              <option value="internet">Internet</option>
              <option value="internal">Internal</option>
              <option value="isolated">Isolated</option>
            </Select>
            <Select value={status} onChange={(e) => setStatus(e.target.value as AssetStatus | "all")} className="h-7.5 w-32 text-xs">
              <option value="all">All status</option>
              <option value="online">Online</option>
              <option value="degraded">Degraded</option>
              <option value="offline">Offline</option>
              <option value="unknown">Unknown</option>
            </Select>
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5 px-4 py-2.5">
          {CATEGORIES.map((c) => (
            <ToggleChip key={c} active={cat === c} onClick={() => setCat(c)} className="text-[11px]">
              {c === "all" ? "All" : c}
            </ToggleChip>
          ))}
          {q ? <span className="ml-auto self-center font-mono text-[10px] text-ink-3">{rows.length} results</span> : null}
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
          onRowClick={(a) => navigate(`/assets/${a.id}`)}
          empty={<span className="text-sm text-ink-3">No assets match the current filters.</span>}
        />
      </Card>
    </div>
  );
}
