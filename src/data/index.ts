import type {
  AnalystUser,
  Asset,
  AttackPath,
  AttackPattern,
  Detection,
  Incident,
  Indicator,
  RiskCategory,
  RiskSeriesPoint,
  Severity,
  SystemComponent,
  SystemHealth,
  ThreatActor,
  Vulnerability,
} from "@/types";
import { generateAssets } from "./assets";
import { generateVulnerabilities, assetRisk } from "./vulnerabilities";
import { generateDetections } from "./detections";
import { generateIncidents } from "./incidents";
import { generateThreats } from "./threats";
import { ANALYSTS, ATTACK_PATHS, generateRiskSeries, RISK_CATEGORIES, SYSTEM_COMPONENTS } from "./risk";
import { ATTACK_PATTERNS } from "./catalog";
import { clamp } from "@/lib/utils";

export interface SentinelSnapshot {
  assets: Asset[];
  vulnerabilities: Vulnerability[];
  detections: Detection[];
  incidents: Incident[];
  actors: ThreatActor[];
  indicators: Indicator[];
  patterns: AttackPattern[];
  riskSeries: RiskSeriesPoint[];
  riskCategories: RiskCategory[];
  components: SystemComponent[];
  users: AnalystUser[];
  attackPaths: AttackPath[];
}

export function buildSnapshot(): SentinelSnapshot {
  const assets = generateAssets();
  const vulnerabilities = generateVulnerabilities(assets);

  // seed detection → asset back-links
  const detections = generateDetections(assets.map((a) => a.id));
  const assetById = new Map(assets.map((a) => [a.id, a]));
  for (const d of detections) {
    if (d.assetId) assetById.get(d.assetId)?.detectionIds.push(d.id);
  }

  const incidents = generateIncidents(detections);
  for (const inc of incidents) {
    for (const assetId of inc.assetIds) {
      const asset = assetById.get(assetId);
      if (asset && !asset.incidentIds.includes(inc.id)) asset.incidentIds.push(inc.id);
    }
  }

  // recompute asset risk with incident involvement
  for (const asset of assets) {
    const incs = incidents.filter((i) => i.assetIds.includes(asset.id));
    const related = vulnerabilities.filter((v) => v.assetIds.includes(asset.id));
    asset.riskScore = assetRisk(asset, related, incs);
  }

  const { actors, indicators } = generateThreats();

  // keep detection incident links coherent with incident detection ids
  for (const inc of incidents) {
    for (const dId of inc.detectionIds) {
      const d = detections.find((x) => x.id === dId);
      if (d && !d.incidentId) d.incidentId = inc.id;
    }
  }

  return {
    assets,
    vulnerabilities,
    detections,
    incidents,
    actors,
    indicators,
    patterns: ATTACK_PATTERNS,
    riskSeries: generateRiskSeries(),
    riskCategories: RISK_CATEGORIES,
    components: SYSTEM_COMPONENTS,
    users: ANALYSTS,
    attackPaths: ATTACK_PATHS,
  };
}

/* ------------------------------------------------------------------ */
/*  Live health / risk computation                                     */
/* ------------------------------------------------------------------ */

const OPEN_STATUSES = new Set(["open", "in-progress"]);
const OPEN_ONLY = new Set(["open"]);

export interface LiveHealthInput {
  assets: Asset[];
  vulnerabilities: Vulnerability[];
  incidents: Incident[];
  detections: Detection[];
}

export function computeHealth(s: LiveHealthInput): SystemHealth {
  const openVulns = s.vulnerabilities.filter((v) => OPEN_STATUSES.has(v.status));
  const activeVulns = s.vulnerabilities.filter((v) => OPEN_ONLY.has(v.status));
  const inProgress = openVulns.filter((v) => v.status === "in-progress").length;
  const bySeverity = (sev: Severity) => activeVulns.filter((v) => v.severity === sev);
  const criticalOpen = bySeverity("critical").length;
  const highOpen = bySeverity("high").length;
  const kevOpen = activeVulns.filter((v) => v.exploitedInWild).length;

  const activeIncidents = s.incidents.filter((i) => i.status === "active" || i.status === "investigating");
  const activeCritical = activeIncidents.filter((i) => i.severity === "critical" || i.severity === "high");
  const exposedAssets = s.assets.filter((a) => a.exposure === "internet");
  const crownJewelExposed = s.assets.filter((a) => a.exposure === "internet" && a.criticality === "crown-jewel");
  const compromised = s.assets.filter((a) => a.incidentIds.some((iid) => activeIncidents.some((i) => i.id === iid)));

  const mitigated = s.vulnerabilities.filter((v) => v.status === "mitigated").length;
  const risk = Math.round(
    clamp(
      26 +
        criticalOpen * 1.7 +
        highOpen * 0.6 +
        kevOpen * 0.8 +
        inProgress * 0.35 +
        activeCritical.length * 5 +
        crownJewelExposed.length * 3.2 +
        compromised.length * 1.3 -
        Math.min(12, mitigated * 0.4),
      0,
      100,
    ),
  );

  // posture is the inverse of risk, scaled so an elevated-but-manageable estate reads mid-60s
  const posture = Math.round(clamp(100 - risk * 0.45, 0, 100));
  const newDetections = s.detections.filter((d) => d.status === "new").length;

  return {
    score: posture,
    risk,
    criticalOpen,
    highOpen,
    kevOpen,
    activeIncidents: activeIncidents.length,
    exposedAssets: exposedAssets.length,
    crownJewelExposed: crownJewelExposed.length,
    meanTimeToRemediateHours: 96,
    remediationRate: 78,
    coverage: 96,
    newDetections,
  };
}
