import {
  AlertTriangle,
  Bug,
  CreditCard,
  Database,
  Fingerprint,
  Globe,
  HardDrive,
  KeyRound,
  Mail,
  Network,
  Radar,
  ScanSearch,
  Server,
  ShieldAlert,
  ShieldCheck,
  Siren,
  UserX,
  Webhook,
  type LucideIcon,
} from "lucide-react";
import type { Severity, DetectionType, AssetCategory } from "@/types";

export const SEVERITY_META: Record<
  Severity,
  { label: string; color: string; text: string; bg: string; border: string; order: number; hex: string }
> = {
  critical: { label: "Critical", color: "text-critical", text: "text-critical", bg: "bg-critical/10", border: "border-critical/30", order: 0, hex: "#ff5266" },
  high: { label: "High", color: "text-high", text: "text-high", bg: "bg-high/10", border: "border-high/30", order: 1, hex: "#ff9f43" },
  medium: { label: "Medium", color: "text-medium", text: "text-medium", bg: "bg-medium/10", border: "border-medium/30", order: 2, hex: "#ffcd5c" },
  low: { label: "Low", color: "text-low", text: "text-low", bg: "bg-low/10", border: "border-low/30", order: 3, hex: "#5ea9ff" },
  info: { label: "Info", color: "text-ink-2", text: "text-ink-2", bg: "bg-ink-3/15", border: "border-ink-3/30", order: 4, hex: "#94a0b4" },
};

export const SEVERITY_ORDER: Severity[] = ["critical", "high", "medium", "low", "info"];

export function severityMeta(s: Severity) {
  return SEVERITY_META[s] ?? SEVERITY_META.info;
}

export const DETECTION_TYPE_META: Record<DetectionType, { label: string; icon: LucideIcon; color: string }> = {
  "suspicious-login": { label: "Suspicious Login", icon: Fingerprint, color: "#ff9f43" },
  malware: { label: "Malware", icon: Bug, color: "#ff5266" },
  "privilege-escalation": { label: "Privilege Escalation", icon: ShieldAlert, color: "#ff9f43" },
  "port-scan": { label: "Port Scan", icon: ScanSearch, color: "#5ea9ff" },
  "credential-abuse": { label: "Credential Abuse", icon: KeyRound, color: "#ffcd5c" },
  "anomalous-traffic": { label: "Anomalous Traffic", icon: Network, color: "#4cc2ff" },
  "suspicious-process": { label: "Suspicious Process", icon: Siren, color: "#ff5266" },
  "impossible-travel": { label: "Impossible Travel", icon: Globe, color: "#a18aff" },
  "unauthorized-access": { label: "Unauthorized Access", icon: UserX, color: "#ff9f43" },
  "data-exfiltration": { label: "Data Exfiltration", icon: Database, color: "#ff5266" },
  recon: { label: "Reconnaissance", icon: Radar, color: "#4ed694" },
};

export const ASSET_CATEGORY_META: Record<AssetCategory, { label: string; icon: LucideIcon; color: string }> = {
  server: { label: "Server", icon: Server, color: "#4cc2ff" },
  endpoint: { label: "Endpoint", icon: HardDrive, color: "#4ed694" },
  network: { label: "Network", icon: Network, color: "#a18aff" },
  container: { label: "Container", icon: Webhook, color: "#5ea9ff" },
  cloud: { label: "Cloud", icon: Globe, color: "#ffcd5c" },
  database: { label: "Database", icon: Database, color: "#ff9f43" },
  service: { label: "Service", icon: Mail, color: "#ff5266" },
};

export const ASSET_STATUS_META: Record<string, { label: string; dot: string; text: string }> = {
  online: { label: "Online", dot: "bg-ok", text: "text-ok" },
  degraded: { label: "Degraded", dot: "bg-warn", text: "text-warn" },
  offline: { label: "Offline", dot: "bg-critical", text: "text-critical" },
  unknown: { label: "Unknown", dot: "bg-ink-3", text: "text-ink-3" },
};

export const VULN_STATUS_META: Record<string, { label: string; chip: string; dot: string }> = {
  open: { label: "Open", chip: "bg-critical/10 text-critical border-critical/30", dot: "bg-critical" },
  "in-progress": { label: "In Progress", chip: "bg-high/10 text-high border-high/30", dot: "bg-high" },
  mitigated: { label: "Mitigated", chip: "bg-ok/10 text-ok border-ok/30", dot: "bg-ok" },
  "risk-accepted": { label: "Risk Accepted", chip: "bg-medium/10 text-medium border-medium/30", dot: "bg-medium" },
  "false-positive": { label: "False Positive", chip: "bg-ink-3/10 text-ink-2 border-ink-3/30", dot: "bg-ink-3" },
};

export const DETECTION_STATUS_META: Record<string, { label: string; chip: string; dot: string }> = {
  new: { label: "New", chip: "bg-critical/10 text-critical border-critical/30", dot: "bg-critical" },
  triaged: { label: "Triaged", chip: "bg-high/10 text-high border-high/30", dot: "bg-high" },
  investigating: { label: "Investigating", chip: "bg-low/10 text-low border-low/30", dot: "bg-low" },
  resolved: { label: "Resolved", chip: "bg-ok/10 text-ok border-ok/30", dot: "bg-ok" },
  "false-positive": { label: "False Positive", chip: "bg-ink-3/10 text-ink-2 border-ink-3/30", dot: "bg-ink-3" },
};

export const INCIDENT_STATUS_META: Record<string, { label: string; chip: string; dot: string }> = {
  active: { label: "Active", chip: "bg-critical/10 text-critical border-critical/30", dot: "bg-critical" },
  investigating: { label: "Investigating", chip: "bg-low/10 text-low border-low/30", dot: "bg-low" },
  contained: { label: "Contained", chip: "bg-medium/10 text-medium border-medium/30", dot: "bg-medium" },
  resolved: { label: "Resolved", chip: "bg-ok/10 text-ok border-ok/30", dot: "bg-ok" },
};

export const COMPONENT_STATUS_META: Record<string, { label: string; dot: string }> = {
  operational: { label: "Operational", dot: "bg-ok" },
  degraded: { label: "Degraded", dot: "bg-warn" },
  outage: { label: "Outage", dot: "bg-critical" },
  maintenance: { label: "Maintenance", dot: "bg-low" },
};

export const CRITICALITY_META: Record<string, { label: string; chip: string }> = {
  "crown-jewel": { label: "Crown Jewel", chip: "bg-violet/10 text-violet border-violet/30" },
  high: { label: "High", chip: "bg-high/10 text-high border-high/30" },
  medium: { label: "Medium", chip: "bg-low/10 text-low border-low/30" },
  low: { label: "Low", chip: "bg-ink-3/10 text-ink-2 border-ink-3/30" },
};

export const EXPOSURE_META: Record<string, { label: string; chip: string }> = {
  internet: { label: "Internet", chip: "bg-critical/10 text-critical border-critical/30" },
  internal: { label: "Internal", chip: "bg-low/10 text-low border-low/30" },
  isolated: { label: "Isolated", chip: "bg-ok/10 text-ok border-ok/30" },
};

export const MOTIVATION_META: Record<string, { label: string; color: string }> = {
  financial: { label: "Financial", color: "#ff9f43" },
  espionage: { label: "Espionage", color: "#a18aff" },
  hacktivism: { label: "Hacktivism", color: "#4ed694" },
  destructive: { label: "Destructive", color: "#ff5266" },
  "state-sponsored": { label: "State-sponsored", color: "#4cc2ff" },
};

export function riskColor(risk: number): string {
  if (risk >= 75) return "#ff5266";
  if (risk >= 50) return "#ff9f43";
  if (risk >= 30) return "#ffcd5c";
  return "#4ed694";
}

export function pctColor(p: number): string {
  if (p >= 80) return "#4ed694";
  if (p >= 60) return "#4cc2ff";
  if (p >= 40) return "#ffcd5c";
  return "#ff5266";
}

export const severityHex = (s: Severity) => severityMeta(s).hex;

export const ICON_FALLBACK = ShieldCheck;
export const LOGO_MARK = ShieldCheck;
export const CARD_ICON = CreditCard;
