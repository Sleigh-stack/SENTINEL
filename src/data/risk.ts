import type { AttackPath, RiskCategory, RiskSeriesPoint, SystemComponent, AnalystUser } from "@/types";
import { mulberry32, int, round1 } from "@/lib/rng";
import { ago, DAY, isoAt } from "@/lib/time";

/** 90-day risk series. Rises as KEVs pile up and the MOVEit incident unfolds, then settles. */
export function generateRiskSeries(): RiskSeriesPoint[] {
  const rng = mulberry32(0x8151);
  const points: RiskSeriesPoint[] = [];
  const base = [58, 57, 59, 56, 57, 58, 55, 56, 54, 55, 53, 52, 53, 51, 52, 50, 51, 49, 50, 52, 53, 54, 56, 58, 57, 59, 61, 62, 64, 63, 65, 66, 68, 67, 69, 70, 72, 71, 73, 72, 74, 76, 75, 77, 76, 78, 79, 78, 80, 79, 81, 80, 82, 83, 82, 84, 85, 84, 86, 87, 86, 88, 87, 89, 88, 87, 88, 86, 85, 86, 84, 85, 83, 82, 81, 80, 79, 78, 77, 76, 75, 74, 74, 73, 74, 73, 74, 73, 74, 73];
  for (let i = 0; i < 90; i++) {
    const score = Math.round(base[i] + (rng() - 0.5) * 1.6);
    const critical = Math.max(0, Math.round((score - 48) * (0.28 + rng() * 0.1)));
    const high = Math.max(0, Math.round((score - 42) * (0.5 + rng() * 0.12)));
    points.push({
      date: isoAt((89 - i) * DAY),
      score,
      critical: Math.min(critical, 30),
      high: Math.min(high, 40),
    });
  }
  return points;
}

export const RISK_CATEGORIES: RiskCategory[] = [
  {
    key: "vulnerability-exposure",
    label: "Vulnerability Exposure",
    score: 82,
    trend: 9,
    description: "Open critical and high findings, KEV coverage and patch latency across the estate.",
    drivers: [
      { label: "Open critical findings", value: 14 },
      { label: "KEV items unpatched", value: 11 },
      { label: "Mean patch latency", value: 38 },
    ],
  },
  {
    key: "attack-surface",
    label: "Attack Surface",
    score: 74,
    trend: 6,
    description: "Internet-facing exposure, open ports and externally reachable services.",
    drivers: [
      { label: "Internet-exposed hosts", value: 12 },
      { label: "Exposed crown-jewel assets", value: 3 },
      { label: "Unmanaged services", value: 8 },
    ],
  },
  {
    key: "data-exposure",
    label: "Data Exposure",
    score: 71,
    trend: 5,
    description: "Risk to sensitive data stores, access breadth and exfiltration readiness.",
    drivers: [
      { label: "Crown-jewel data stores", value: 6 },
      { label: "Broad share permissions", value: 4 },
      { label: "Exfil paths open", value: 3 },
    ],
  },
  {
    key: "identity",
    label: "Identity Risk",
    score: 56,
    trend: -3,
    description: "Privileged account hygiene, MFA coverage and credential exposure.",
    drivers: [
      { label: "MFA coverage", value: 88 },
      { label: "Privileged accounts", value: 42 },
      { label: "Stale credentials", value: 17 },
    ],
  },
  {
    key: "third-party",
    label: "Third-Party & Supply Chain",
    score: 48,
    trend: -4,
    description: "Vendor risk, software provenance and dependency exposure.",
    drivers: [
      { label: "High-risk vendors", value: 5 },
      { label: "Unverified images", value: 11 },
      { label: "EOL dependencies", value: 23 },
    ],
  },
  {
    key: "compliance",
    label: "Compliance Posture",
    score: 63,
    trend: 1,
    description: "Coverage against PCI DSS, SOC 2 and ISO 27001 controls.",
    drivers: [
      { label: "PCI DSS coverage", value: 71 },
      { label: "SOC 2 coverage", value: 84 },
      { label: "Control failures", value: 9 },
    ],
  },
];

export const SYSTEM_COMPONENTS: SystemComponent[] = [
  { id: "sys-siem", name: "SIEM Pipeline", kind: "Log ingestion", status: "degraded", uptime: 99.2, latencyMs: 1870, lastIncident: ago(6 * DAY), region: "us-east-1" },
  { id: "sys-edr", name: "EDR Fleet", kind: "Endpoint telemetry", status: "operational", uptime: 99.97, latencyMs: 120, region: "global" },
  { id: "sys-vuln", name: "Vulnerability Scanner", kind: "Discovery & assessment", status: "degraded", uptime: 97.4, latencyMs: 2400, lastIncident: ago(2 * DAY), region: "us-east-1" },
  { id: "sys-ti", name: "Threat Intel Feed", kind: "Indicator ingestion", status: "operational", uptime: 99.9, latencyMs: 210, region: "us-east-1" },
  { id: "sys-idp", name: "Identity Provider", kind: "SSO / MFA", status: "operational", uptime: 99.99, latencyMs: 84, region: "global" },
  { id: "sys-mail", name: "Mail Gateway", kind: "Attachment sandboxing", status: "operational", uptime: 99.85, latencyMs: 190, region: "us-east-1" },
  { id: "sys-dl", name: "Data Lake", kind: "Telemetry storage", status: "operational", uptime: 99.8, latencyMs: 260, region: "us-east-2" },
  { id: "sys-fw", name: "Firewall Cluster", kind: "Edge enforcement", status: "operational", uptime: 99.95, latencyMs: 40, region: "us-east-1" },
  { id: "sys-backup", name: "Backup Infrastructure", kind: "Immutable backups", status: "operational", uptime: 99.9, latencyMs: 150, region: "us-east-2" },
  { id: "sys-triage", name: "Alert Triage Engine", kind: "Correlation & dedupe", status: "operational", uptime: 99.6, latencyMs: 320, region: "us-east-1" },
];

export const ANALYSTS: AnalystUser[] = [
  { id: "u-aurora", name: "Aria Kaur", handle: "a.kaur", role: "Tier 2 Analyst", color: "#4cc2ff" },
  { id: "u-mina", name: "Mina Chen", handle: "m.chen", role: "Tier 3 Analyst", color: "#a18aff" },
  { id: "u-daniel", name: "Daniel Osei", handle: "d.osei", role: "Threat Intelligence", color: "#4ed694" },
  { id: "u-jules", name: "Jules Whitmore", handle: "j.whitmore", role: "Incident Commander", color: "#ff9f43" },
  { id: "u-petra", name: "Petra Novak", handle: "p.novak", role: "SOC Lead", color: "#ff5266" },
];

export const ATTACK_PATHS: AttackPath[] = [
  {
    id: "path-001",
    name: "MOVEit → AD → Customer Database",
    risk: 94,
    summary:
      "An internet-exposed MOVEit node (CVE-2023-34362, actively exploited) provides unauthenticated RCE. The node had domain-joined credentials with read access toward the Active Directory estate and staged data targeting the customer database.",
    nodes: [
      { id: "n0", label: "Internet", kind: "internet" },
      { id: "n1", label: "MOVEit Transfer", kind: "entry", assetId: "moveit-01", vulnId: "CVE-2023-34362" },
      { id: "n2", label: "Active Directory", kind: "identity", assetId: "ad-01" },
      { id: "n3", label: "Customer Database", kind: "crown", assetId: "srv-db-01" },
    ],
    edges: [
      { from: "n0", to: "n1", label: "Exploit · T1190", severity: "critical" },
      { from: "n1", to: "n2", label: "Valid accounts · T1078", severity: "high" },
      { from: "n2", to: "n3", label: "Data access · T1003", severity: "high" },
    ],
  },
  {
    id: "path-002",
    name: "NetScaler → API → Secrets Vault",
    risk: 86,
    summary:
      "An unpatched NetScaler ADC (CVE-2023-3519) fronts the API tier. A compromised API host running vulnerable Log4j could reach the secrets vault with a service account whose token grants read access.",
    nodes: [
      { id: "n0", label: "Internet", kind: "internet" },
      { id: "n1", label: "NetScaler ADC", kind: "entry", assetId: "lb-ns-01", vulnId: "CVE-2023-3519" },
      { id: "n2", label: "API Gateway", kind: "internal", assetId: "app-api-01", vulnId: "CVE-2021-44228" },
      { id: "n3", label: "Secrets Vault", kind: "crown", assetId: "vault-01" },
    ],
    edges: [
      { from: "n0", to: "n1", label: "Exploit · T1190", severity: "critical" },
      { from: "n1", to: "n2", label: "Log4Shell · T1190", severity: "critical" },
      { from: "n2", to: "n3", label: "Token access · T1078", severity: "high" },
    ],
  },
  {
    id: "path-003",
    name: "Edge Firewall → VPN → Payments",
    risk: 78,
    summary:
      "Edge firewalls running a version exposed to CVE-2024-3400 sit in front of the VPN concentrator. VPN credential abuse (observed this week) combined with the payments service's exposed internal API forms a realistic path to PCI-scoped systems.",
    nodes: [
      { id: "n0", label: "Internet", kind: "internet" },
      { id: "n1", label: "Edge Firewall", kind: "entry", assetId: "fw-edge-01", vulnId: "CVE-2024-3400" },
      { id: "n2", label: "VPN Concentrator", kind: "internal", assetId: "vpn-conc-01" },
      { id: "n3", label: "Payments Service", kind: "crown", assetId: "svc-payments-01" },
    ],
    edges: [
      { from: "n0", to: "n1", label: "Exploit · T1190", severity: "critical" },
      { from: "n1", to: "n2", label: "VPN access · T1133", severity: "high" },
      { from: "n2", to: "n3", label: "Internal API · T1078", severity: "medium" },
    ],
  },
];

/** Normalize score into an even number for gauge symmetry */
export function niceScore(n: number): number {
  return round1(Math.max(0, Math.min(100, n)));
}

export function trendFromSeries(series: RiskSeriesPoint[]): number {
  if (series.length < 14) return 0;
  const recent = series.slice(-7).reduce((a, p) => a + p.score, 0) / 7;
  const prior = series.slice(-21, -7).reduce((a, p) => a + p.score, 0) / 14;
  return Math.round(recent - prior);
}
