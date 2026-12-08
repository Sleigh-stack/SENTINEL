import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Clock, ShieldAlert, Siren } from "lucide-react";
import { useSentinelStore } from "@/store/useSentinelStore";
import type { Incident, IncidentStatus, Severity } from "@/types";
import { Card } from "@/components/ui/core";
import { PageHeader, StatCard } from "@/components/shared/PageBits";
import { SearchInput, Select, ToggleChip } from "@/components/ui/inputs";
import { DataTable, sortRows, type Column, type SortDir, type SortSpec } from "@/components/ui/table";
import { SeverityBadge, StatusChip } from "@/components/ui/badge";
import { INCIDENT_STATUS_META, SEVERITY_ORDER, severityHex } from "@/lib/meta";
import { formatRelative } from "@/lib/time";

export function IncidentsPage() {
  const incidents = useSentinelStore((s) => s.incidents);
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<IncidentStatus | "all">("all");
  const [sev, setSev] = useState<Severity | "all">("all");
  const [sortKey, setSortKey] = useState<string | null>("updatedAt");
  const [sortDir, setSortDir] = useState<SortDir>("desc");

  const rows = useMemo(() => {
    const ql = q.toLowerCase();
    const filtered = incidents.filter((i) => {
      if (status !== "all" && i.status !== status) return false;
      if (sev !== "all" && i.severity !== sev) return false;
      if (ql && !`${i.id} ${i.title} ${i.attackVector} ${i.attacker ?? ""}`.toLowerCase().includes(ql)) return false;
      return true;
    });
    const cols: SortSpec<Incident>[] = [
      { key: "severity", sortValue: (r) => SEVERITY_ORDER.indexOf(r.severity) },
      { key: "status", sortValue: (r) => r.status },
      { key: "updatedAt", sortValue: (r) => r.updatedAt },
      { key: "openedAt", sortValue: (r) => r.openedAt },
    ];
    return sortRows(filtered, cols, sortKey, sortDir);
  }, [incidents, q, status, sev, sortKey, sortDir]);

  const counts = useMemo(() => ({
    active: incidents.filter((i) => i.status === "active" || i.status === "investigating").length,
    critical: incidents.filter((i) => i.severity === "critical" && i.status !== "resolved").length,
    contained: incidents.filter((i) => i.status === "contained").length,
    resolved: incidents.filter((i) => i.status === "resolved").length,
    confirmed: incidents.filter((i) => i.confidence === "confirmed").length,
  }), [incidents]);

  const columns: Column<Incident>[] = [
    {
      key: "severity",
      header: "Severity",
      sortValue: (r) => SEVERITY_ORDER.indexOf(r.severity),
      cell: (i) => <SeverityBadge severity={i.severity} />,
    },
    {
      key: "id",
      header: "ID",
      sortValue: (r) => r.id,
      cell: (i) => <span className="font-mono text-[11.5px] text-signal">{i.id}</span>,
    },
    {
      key: "title",
      header: "Incident",
      sortValue: (r) => r.title,
      cell: (i) => (
        <div className="flex max-w-[420px] items-center gap-2.5">
          <span className="h-9 w-1 shrink-0 rounded-full" style={{ background: severityHex(i.severity) }} />
          <div className="min-w-0">
            <p className="truncate text-[13px] font-medium text-ink">{i.title}</p>
            <p className="truncate font-mono text-[10px] text-ink-3">{i.attackVector}</p>
          </div>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      sortValue: (r) => r.status,
      cell: (i) => <StatusChip {...INCIDENT_STATUS_META[i.status]} label={INCIDENT_STATUS_META[i.status].label} />,
    },
    {
      key: "confidence",
      header: "Confidence",
      sortValue: (r) => r.confidence,
      cell: (i) => (
        <span className={`text-[11px] font-medium capitalize ${i.confidence === "confirmed" ? "text-critical" : i.confidence === "suspected" ? "text-warn" : "text-ink-3"}`}>{i.confidence}</span>
      ),
      hideBelow: "md",
    },
    {
      key: "assets",
      header: "Systems",
      sortValue: (r) => r.assetIds.length,
      cell: (i) => <span className="font-mono text-xs text-ink-2 tabular">{i.assetIds.length}</span>,
      hideBelow: "md",
    },
    {
      key: "detections",
      header: "Detections",
      sortValue: (r) => r.detectionIds.length,
      cell: (i) => <span className="font-mono text-xs text-ink-2 tabular">{i.detectionIds.length}</span>,
      hideBelow: "lg",
    },
    {
      key: "attacker",
      header: "Attribution",
      sortValue: (r) => r.attacker ?? "",
      cell: (i) => <span className="text-xs text-ink-2">{i.attacker ?? "unattributed"}</span>,
      hideBelow: "xl",
    },
    {
      key: "updatedAt",
      header: "Updated",
      sortValue: (r) => r.updatedAt,
      cell: (i) => (
        <span className="flex items-center gap-1 font-mono text-[11px] text-ink-3">
          <Clock className="h-3 w-3" /> {formatRelative(i.updatedAt)}
        </span>
      ),
    },
  ];

  return (
    <div>
      <PageHeader title="Incidents" sub="Incident response workspace" right={<div className="hidden items-center gap-2 rounded-lg border border-edge bg-surface-2 px-3 py-1.5 font-mono text-xs text-ink-2 md:flex"><Siren className="h-3.5 w-3.5 text-critical" /> {counts.active} open</div>} />

      <div className="mb-4 grid grid-cols-2 gap-3 xl:grid-cols-5">
        <StatCard label="Active" value={counts.active} icon={<Siren className="h-4 w-4" />} tone="danger" footer={`${counts.critical} critical`} />
        <StatCard label="Critical" value={counts.critical} icon={<ShieldAlert className="h-4 w-4" />} tone="danger" />
        <StatCard label="Contained" value={counts.contained} icon={<ShieldAlert className="h-4 w-4" />} tone="warn" />
        <StatCard label="Resolved" value={counts.resolved} icon={<ShieldAlert className="h-4 w-4" />} tone="ok" />
        <div className="hidden xl:block"><StatCard label="Confirmed" value={counts.confirmed} icon={<ShieldAlert className="h-4 w-4" />} tone="signal" /></div>
      </div>

      <Card>
        <div className="flex flex-wrap items-center gap-2 border-b border-edge px-4 py-3">
          <SearchInput value={q} onChange={setQ} placeholder="Search ID, title, vector, attacker…" className="w-full sm:w-80" />
          <div className="ml-auto flex flex-wrap items-center gap-1.5">
            <Select value={status} onChange={(e) => setStatus(e.target.value as IncidentStatus | "all")} className="h-7.5 w-36 text-xs">
              <option value="all">All statuses</option>
              <option value="active">Active</option>
              <option value="investigating">Investigating</option>
              <option value="contained">Contained</option>
              <option value="resolved">Resolved</option>
            </Select>
            <Select value={sev} onChange={(e) => setSev(e.target.value as Severity | "all")} className="h-7.5 w-32 text-xs">
              <option value="all">All severities</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </Select>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 px-4 py-2.5">
          {(["all", "active", "investigating", "contained", "resolved"] as const).map((s) => (
            <ToggleChip key={s} active={status === s} onClick={() => setStatus(s)} className="text-[11px] capitalize">
              {s === "all" ? "All" : s}
            </ToggleChip>
          ))}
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
          onRowClick={(i) => navigate(`/incidents/${i.id}`)}
          empty={<span className="text-sm text-ink-3">No incidents match the current filters.</span>}
          rowClassName={(i) => (i.severity === "critical" && i.status !== "resolved" ? "bg-critical/4" : "")}
        />
      </Card>
    </div>
  );
}
