import type { Asset, Vulnerability, VulnerabilityStatus } from "@/types";
import { CVE_CATALOG } from "./catalog";
import { mulberry32, int, chance, round1, pick } from "@/lib/rng";
import { ago, DAY, isoAt } from "@/lib/time";
import { clamp } from "@/lib/utils";

const STATUS_BY_SEVERITY: Record<string, VulnerabilityStatus[]> = {
  critical: ["open", "open", "in-progress", "risk-accepted", "open"],
  high: ["open", "in-progress", "open", "risk-accepted", "mitigated"],
  medium: ["open", "in-progress", "mitigated", "risk-accepted", "false-positive"],
  low: ["mitigated", "risk-accepted", "false-positive", "open"],
};

/** Narrative-driven statuses: keep the flagship story coherent. */
const FORCED_STATUS: Record<string, VulnerabilityStatus> = {
  "CVE-2023-34362": "open", // MOVEit — active incident
  "CVE-2023-36934": "open", // MOVEit second SQLi — active incident
  "CVE-2024-0985": "open", // PostgreSQL — customer DB
  "CVE-2023-48795": "open", // Terrapin — partial SSH estate
  "CVE-2024-3400": "open", // edge firewalls
  "CVE-2023-3519": "open", // NetScaler
  "CVE-2023-27350": "open", // PaperCut
  "CVE-2024-4577": "open", // legacy PHP
  "CVE-2024-6387": "open", // OpenSSH
  "CVE-2024-38063": "open", // Windows IPv6
  "CVE-2024-1709": "in-progress", // ScreenConnect — incident contained
  "CVE-2024-21762": "in-progress", // FortiOS SSL VPN
  "CVE-2024-47575": "in-progress", // FortiManager
  "CVE-2024-3094": "in-progress", // xz backdoor — partial rollout
  "CVE-2023-36845-2": "in-progress", // Exim
  "CVE-2021-44228": "mitigated", // Log4j already patched
  "CVE-2023-20198": "mitigated", // IOS XE
  "CVE-2022-30190": "mitigated", // Follina
  "CVE-2023-32784": "risk-accepted", // KeePass
};

/** key-risk value 0-10 */
export function kvFor(cve: (typeof CVE_CATALOG)[number]): number {
  return round1(
    clamp(
      cve.cvss * (cve.kev ? 1.06 : 1) + cve.epss * 2.2 + (cve.hasPublicExploit ? 0.4 : 0) - 1.5,
      1,
      10,
    ),
  );
}

/** Per-asset risk score (0-100): findings × exploitation × exposure × criticality + incident involvement. */
export function assetRisk(asset: Asset, vulns: Vulnerability[], incidents: IncidentLike[] = []): number {
  const criticalityWeight: Record<string, number> = {
    "crown-jewel": 1.9,
    high: 1.3,
    medium: 1,
    low: 0.85,
  };
  const exposureWeight: Record<string, number> = {
    internet: 1.25,
    internal: 1,
    isolated: 0.8,
  };
  let risk = 0;
  for (const v of vulns) {
    if (v.status === "false-positive") continue;
    const statusWeight =
      v.status === "open" ? 1 : v.status === "in-progress" ? 0.55 : v.status === "risk-accepted" ? 0.4 : 0.08;
    const kevBoost = v.exploitedInWild ? 2.2 : 1;
    const exploitBoost = v.hasPublicExploit ? 1.15 : 1;
    risk += (v.cvss / 10) * statusWeight * kevBoost * exploitBoost * exposureWeight[asset.exposure] * criticalityWeight[asset.criticality];
  }
  let incidentBoost = 0;
  for (const inc of incidents) {
    const sev: "critical" | "high" | "other" = inc.severity === "critical" ? "critical" : inc.severity === "high" ? "high" : "other";
    if (inc.status === "active" || inc.status === "investigating") incidentBoost += sev === "critical" ? 26 : sev === "high" ? 20 : 14;
    else if (inc.status === "contained") incidentBoost += sev === "critical" ? 12 : 8;
  }
  const activityPenalty = asset.status === "offline" ? -2 : asset.status === "degraded" ? 3 : 0;
  return Math.round(clamp(risk * 8.5 + incidentBoost + activityPenalty, 0, 100));
}

interface IncidentLike {
  severity: string;
  status: string;
}

export function generateVulnerabilities(assets: Asset[]): Vulnerability[] {
  const rng = mulberry32(0xC0FFEE);
  const byId = new Map(assets.map((a) => [a.id, a]));
  const vulns: Vulnerability[] = [];
  const assetVulnMap = new Map<string, string[]>();
  assets.forEach((a) => assetVulnMap.set(a.id, []));

  CVE_CATALOG.forEach((cve, idx) => {
    const status = FORCED_STATUS[cve.cveId] ?? pick(rng, STATUS_BY_SEVERITY[cve.severity] ?? ["open"]);
    const daysAgo = cve.severity === "critical" ? int(rng, 4, 60) : cve.kev ? int(rng, 10, 90) : int(rng, 15, 160);
    const vuln: Vulnerability = {
      id: `VULN-${String(idx + 1).padStart(4, "0")}`,
      cveId: cve.cveId,
      title: cve.title,
      description: cve.description,
      severity: cve.severity,
      cvss: cve.cvss,
      epss: cve.epss,
      hasPublicExploit: cve.hasPublicExploit,
      exploitedInWild: cve.kev,
      assetIds: [],
      status,
      discoveredAt: isoAt(daysAgo * DAY + int(rng, 0, 20) * 3_600_000),
      patchAvailable: cve.patchAvailable,
      remediation: cve.remediation,
      category: cve.category,
      vector: cve.vector,
      kv: kvFor(cve),
    };
    // assign to affected assets
    const targets = cve.affects.filter((id) => byId.has(id));
    for (const assetId of targets) {
      vuln.assetIds.push(assetId);
      assetVulnMap.get(assetId)?.push(vuln.id);
    }
    // a small share of CVEs also hit similar category assets (not endpoints — they get enough)
    if (chance(rng, 0.14)) {
      const candidates = assets.filter(
        (a) =>
          !targets.includes(a.id) &&
          !a.id.startsWith("end-") &&
          !a.id.startsWith("s3-") &&
          !a.id.startsWith("lambda-"),
      );
      const extra = pick(rng, candidates);
      if (extra && !vuln.assetIds.includes(extra.id)) {
        vuln.assetIds.push(extra.id);
        assetVulnMap.get(extra.id)?.push(vuln.id);
      }
    }
    vulns.push(vuln);
  });

  // Backfill asset risk scores
  for (const asset of assets) {
    const related = vulns.filter((v) => v.assetIds.includes(asset.id));
    asset.vulnerabilityIds = assetVulnMap.get(asset.id) ?? [];
    asset.riskScore = assetRisk(asset, related);
  }

  return vulns;
}
