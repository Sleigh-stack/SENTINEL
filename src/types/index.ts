/* ------------------------------------------------------------------ */
/*  SENTINEL domain types                                               */
/* ------------------------------------------------------------------ */

export type Severity = "critical" | "high" | "medium" | "low" | "info";

export type AssetCategory =
  | "server"
  | "endpoint"
  | "network"
  | "container"
  | "cloud"
  | "database"
  | "service";

export type AssetStatus = "online" | "degraded" | "offline" | "unknown";
export type AssetCriticality = "crown-jewel" | "high" | "medium" | "low";
export type Exposure = "internet" | "internal" | "isolated";
export type Environment = "production" | "staging" | "development";

export interface AssetService {
  name: string;
  port: number;
  protocol: "tcp" | "udp";
  version?: string;
  exposed: boolean;
}

export interface AssetSoftware {
  name: string;
  version: string;
  vendor: string;
  endOfLife?: boolean;
}

export interface Compliance {
  framework: string;
  score: number; // 0-100
}

export interface Asset {
  id: string;
  name: string;
  hostname: string;
  ip: string;
  category: AssetCategory;
  os?: string;
  criticality: AssetCriticality;
  owner: string;
  region: string;
  environment: Environment;
  tags: string[];
  status: AssetStatus;
  firstSeen: string;
  lastSeen: string;
  exposure: Exposure;
  openPorts: number;
  services: AssetService[];
  software: AssetSoftware[];
  vulnerabilityIds: string[];
  incidentIds: string[];
  detectionIds: string[];
  riskScore: number; // 0-100
  compliance: Compliance[];
  lastPatchAt?: string;
}

/* ------------------------------------------------------------------ */

export type VulnerabilityStatus =
  | "open"
  | "in-progress"
  | "mitigated"
  | "risk-accepted"
  | "false-positive";

export interface Vulnerability {
  id: string; // VULN-0001
  cveId: string;
  title: string;
  description: string;
  severity: Severity;
  cvss: number; // 0-10
  epss: number; // 0-1
  hasPublicExploit: boolean;
  exploitedInWild: boolean; // KEV
  assetIds: string[];
  status: VulnerabilityStatus;
  discoveredAt: string;
  patchAvailable: boolean;
  remediation: string[];
  category: string;
  vector: string;
  kv: number; // key risk value 0-10
}

/* ------------------------------------------------------------------ */

export type DetectionType =
  | "suspicious-login"
  | "malware"
  | "privilege-escalation"
  | "port-scan"
  | "credential-abuse"
  | "anomalous-traffic"
  | "suspicious-process"
  | "impossible-travel"
  | "unauthorized-access"
  | "data-exfiltration"
  | "recon";

export type DetectionStatus =
  | "new"
  | "triaged"
  | "investigating"
  | "resolved"
  | "false-positive";

export interface Detection {
  id: string;
  type: DetectionType;
  title: string;
  description: string;
  severity: Severity;
  status: DetectionStatus;
  timestamp: string;
  source: string;
  assetId?: string;
  mitreTactic: string;
  mitreTechnique: string;
  mitreId: string;
  confidence: number; // 0-100
  indicators: string[];
  relatedDetectionIds: string[];
  incidentId?: string;
  userAccount?: string;
}

/* ------------------------------------------------------------------ */

export type IncidentStatus = "active" | "investigating" | "contained" | "resolved";
export type IncidentConfidence = "confirmed" | "suspected" | "unsubstantiated";

export interface TimelineEvent {
  id: string;
  timestamp: string;
  kind: "detection" | "action" | "note" | "intel" | "system";
  actor: string;
  message: string;
}

export interface Ioc {
  type: "ip" | "domain" | "hash" | "email";
  value: string;
  context: string;
}

export interface IncidentNote {
  author: string;
  role: string;
  timestamp: string;
  body: string;
}

export interface IncidentAction {
  timestamp: string;
  action: string;
  performedBy: string;
}

export interface IncidentImpact {
  scope: string;
  dataAffected?: string;
  downtimeHours?: number;
  systemsAffected: number;
}

export interface Incident {
  id: string;
  title: string;
  severity: Severity;
  status: IncidentStatus;
  openedAt: string;
  updatedAt: string;
  summary: string;
  attackVector: string;
  attacker?: string;
  assetIds: string[];
  detectionIds: string[];
  timeline: TimelineEvent[];
  iocs: Ioc[];
  notes: IncidentNote[];
  actionsTaken: IncidentAction[];
  nextSteps: string[];
  confidence: IncidentConfidence;
  impact: IncidentImpact;
  mitre: { tactic: string; technique: string; id: string }[];
}

/* ------------------------------------------------------------------ */

export interface Campaign {
  name: string;
  timeframe: string;
  target: string;
  status: "active" | "concluded";
}

export interface ThreatActor {
  id: string;
  name: string;
  aliases: string[];
  motivation: string;
  sophistication: "low" | "moderate" | "high" | "advanced";
  origin: string;
  activeSince: string;
  campaigns: Campaign[];
  ttpIds: string[];
  indicatorIds: string[];
  lastObserved: string;
  observedDetections: number;
  targeting: string[];
}

export interface AttackPattern {
  id: string;
  name: string;
  mitreId: string;
  tactic: string;
  description: string;
  linkedActorIds: string[];
}

export interface Indicator {
  id: string;
  type: "ipv4" | "ipv6" | "domain" | "hash" | "url" | "email";
  value: string;
  confidence: number;
  firstSeen: string;
  lastSeen: string;
  tags: string[];
  threatLevel: "malicious" | "suspicious" | "benign";
  source: string;
  relatedActorId?: string;
}

/* ------------------------------------------------------------------ */

export interface RiskSeriesPoint {
  date: string;
  score: number;
  critical: number;
  high: number;
}

export interface RiskCategory {
  key: string;
  label: string;
  score: number;
  trend: number; // delta vs previous period
  description: string;
  drivers: { label: string; value: number }[];
}

export interface SystemComponent {
  id: string;
  name: string;
  kind: string;
  status: "operational" | "degraded" | "outage" | "maintenance";
  uptime: number; // %
  latencyMs: number;
  lastIncident?: string;
  region: string;
}

/* ------------------------------------------------------------------ */

export interface AttackPathNode {
  id: string;
  label: string;
  kind: "internet" | "entry" | "internal" | "identity" | "crown";
  assetId?: string;
  vulnId?: string;
}

export interface AttackPathEdge {
  from: string;
  to: string;
  label?: string;
  severity?: Severity;
}

export interface AttackPath {
  id: string;
  name: string;
  risk: number; // 0-100
  nodes: AttackPathNode[];
  edges: AttackPathEdge[];
  summary: string;
}

/* ------------------------------------------------------------------ */

export interface AnalystUser {
  id: string;
  name: string;
  handle: string;
  role: string;
  color: string;
}

export interface TrendPoint {
  label: string;
  value: number;
}

export type SystemHealth = {
  score: number; // 0-100 posture
  risk: number; // 0-100 risk
  criticalOpen: number;
  highOpen: number;
  kevOpen: number;
  activeIncidents: number;
  exposedAssets: number;
  crownJewelExposed: number;
  meanTimeToRemediateHours: number;
  remediationRate: number; // %
  coverage: number; // % asset coverage
  newDetections: number;
};
