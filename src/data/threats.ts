import type { Indicator, ThreatActor } from "@/types";
import { mulberry32, int, pick } from "@/lib/rng";
import { ago, DAY } from "@/lib/time";
import { ATTACK_PATTERNS } from "./catalog";

const ACTORS: Omit<ThreatActor, "indicatorIds" | "lastObserved" | "observedDetections">[] = [
  {
    id: "act-obsidian",
    name: "Obsidian Fang",
    aliases: ["Black Crag", "TA-3112", "SABLEFALL operators"],
    motivation: "financial",
    sophistication: "advanced",
    origin: "Eastern Europe",
    activeSince: "2021",
    campaigns: [
      { name: "SABLEFALL", timeframe: "May 2026 — present", target: "File-transfer platforms, MFT vendors", status: "active" },
      { name: "GLASSROAD", timeframe: "Nov 2025 — Feb 2026", target: "Managed service providers", status: "concluded" },
      { name: "WINTERVEIL", timeframe: "2024", target: "Logistics and freight", status: "concluded" },
    ],
    ttpIds: ["ttp-004", "ttp-014", "ttp-015", "ttp-010", "ttp-016"],
    targeting: ["File-transfer platforms", "MSPs", "Logistics"],
  },
  {
    id: "act-sable",
    name: "SableStorm",
    aliases: ["Storm Nova", "TEMP.Sable"],
    motivation: "espionage",
    sophistication: "advanced",
    origin: "State-sponsored (suspected)",
    activeSince: "2019",
    campaigns: [
      { name: "NORTHBRIDGE", timeframe: "Jan 2026 — present", target: "Identity providers, cloud tenants", status: "active" },
      { name: "CLEARWATER", timeframe: "2025", target: "Telecom infrastructure", status: "concluded" },
    ],
    ttpIds: ["ttp-001", "ttp-003", "ttp-008", "ttp-010", "ttp-011", "ttp-012"],
    targeting: ["Cloud infrastructure", "Telecom", "Government contractors"],
  },
  {
    id: "act-grim",
    name: "GrimHollow",
    aliases: ["RansomHollow", "TEMP.Mire"],
    motivation: "financial",
    sophistication: "moderate",
    origin: "Commonwealth of Independent States",
    activeSince: "2022",
    campaigns: [
      { name: "PAYDAY LOOP", timeframe: "Mar 2026 — present", target: "Finance and insurance", status: "active" },
      { name: "HARVEST MOON", timeframe: "2025", target: "Healthcare billing", status: "concluded" },
    ],
    ttpIds: ["ttp-002", "ttp-003", "ttp-005", "ttp-007", "ttp-008", "ttp-013"],
    targeting: ["Finance", "Insurance", "Healthcare"],
  },
  {
    id: "act-vanta",
    name: "Vanta-9",
    aliases: ["VantaNine", "TEMP.Vanta"],
    motivation: "financial",
    sophistication: "moderate",
    origin: "South America",
    activeSince: "2023",
    campaigns: [
      { name: "REMOTE HOST", timeframe: "2026 — present", target: "Remote-access tooling, RDP estates", status: "active" },
      { name: "STATIC CHARGE", timeframe: "2024", target: "Retail point-of-sale", status: "concluded" },
    ],
    ttpIds: ["ttp-004", "ttp-006", "ttp-007", "ttp-009", "ttp-013"],
    targeting: ["Remote-access infrastructure", "Retail", "Hospitality"],
  },
  {
    id: "act-cobalt",
    name: "Cobalt Vex",
    aliases: ["Silicon Scythe"],
    motivation: "espionage",
    sophistication: "advanced",
    origin: "East Asia (suspected)",
    activeSince: "2020",
    campaigns: [
      { name: "LONG TETHER", timeframe: "Sep 2025 — present", target: "Semiconductor supply chain", status: "active" },
    ],
    ttpIds: ["ttp-001", "ttp-002", "ttp-005", "ttp-007", "ttp-014"],
    targeting: ["Semiconductors", "IP-heavy R&D"],
  },
  {
    id: "act-orb",
    name: "ORBWEAVER",
    aliases: ["Weaver", "TEMP.Weave"],
    motivation: "financial",
    sophistication: "high",
    origin: "Western Europe",
    activeSince: "2022",
    campaigns: [
      { name: "WEB VEIL", timeframe: "2026 — present", target: "Cryptocurrency exchanges", status: "active" },
    ],
    ttpIds: ["ttp-001", "ttp-003", "ttp-005", "ttp-008", "ttp-010", "ttp-012", "ttp-013", "ttp-014", "ttp-015"],
    targeting: ["Crypto exchanges", "Fintech"],
  },
];

const INDICATOR_POOL: Omit<Indicator, "id" | "firstSeen" | "lastSeen">[] = [
  { type: "ipv4", value: "203.0.113.55", confidence: 98, tags: ["c2", "obsidian-fang"], threatLevel: "malicious", source: "Threat Intel", relatedActorId: "act-obsidian" },
  { type: "domain", value: "update-system-svc.com", confidence: 97, tags: ["c2", "obsidian-fang"], threatLevel: "malicious", source: "Threat Intel", relatedActorId: "act-obsidian" },
  { type: "ipv4", value: "198.51.100.23", confidence: 91, tags: ["vpn-abuse", "credential-theft"], threatLevel: "malicious", source: "Identity Analytics", relatedActorId: "act-grim" },
  { type: "ipv4", value: "203.0.113.134", confidence: 84, tags: ["credential-stuffing"], threatLevel: "suspicious", source: "Auth Gateway" },
  { type: "domain", value: "webcache-gate.net", confidence: 96, tags: ["c2", "vanta-9"], threatLevel: "malicious", source: "Threat Intel", relatedActorId: "act-vanta" },
  { type: "ipv4", value: "203.0.113.202", confidence: 94, tags: ["c2"], threatLevel: "malicious", source: "Network IDS", relatedActorId: "act-vanta" },
  { type: "domain", value: "portal-sync-cdn.com", confidence: 90, tags: ["phishing", "maldoc"], threatLevel: "malicious", source: "Mail Gateway" },
  { type: "domain", value: "cdn-metricpulse.net", confidence: 88, tags: ["exfiltration"], threatLevel: "malicious", source: "NetFlow Analytics" },
  { type: "ipv4", value: "198.51.100.71", confidence: 76, tags: ["scanning"], threatLevel: "suspicious", source: "Network IDS" },
  { type: "ipv4", value: "203.0.113.77", confidence: 82, tags: ["scanning"], threatLevel: "suspicious", source: "Network IDS" },
  { type: "hash", value: "9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08", confidence: 97, tags: ["implant", "obsidian-fang"], threatLevel: "malicious", source: "EDR", relatedActorId: "act-obsidian" },
  { type: "hash", value: "8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92", confidence: 89, tags: ["payload"], threatLevel: "malicious", source: "EDR" },
  { type: "email", value: "invoice@portal-sync-cdn.com", confidence: 92, tags: ["phishing"], threatLevel: "malicious", source: "Mail Gateway" },
  { type: "email", value: "security-alert@update-system-svc.com", confidence: 85, tags: ["phishing"], threatLevel: "suspicious", source: "Mail Gateway" },
  { type: "domain", value: "docs-sync-io.com", confidence: 79, tags: ["beaconing"], threatLevel: "suspicious", source: "DNS Analytics" },
  { type: "domain", value: "app-framework.dev", confidence: 74, tags: ["c2-candidate"], threatLevel: "suspicious", source: "DNS Analytics" },
  { type: "ipv4", value: "198.51.100.90", confidence: 70, tags: ["proxy"], threatLevel: "suspicious", source: "Threat Intel" },
  { type: "url", value: "hxxp://203.0.113.55:8080/hub", confidence: 95, tags: ["c2-panel"], threatLevel: "malicious", source: "Threat Intel", relatedActorId: "act-obsidian" },
];

export function generateThreats(): { actors: ThreatActor[]; indicators: Indicator[] } {
  const rng = mulberry32(0x7EAC7);
  const indicators: Indicator[] = INDICATOR_POOL.map((p, i) => ({
    id: `IOC-${String(i + 1).padStart(3, "0")}`,
    ...p,
    firstSeen: ago(int(rng, 2, 400) * DAY),
    lastSeen: ago(int(rng, 0, 3) * DAY),
  }));

  const actors: ThreatActor[] = ACTORS.map((a) => {
    const owned = indicators.filter((i) => i.relatedActorId === a.id);
    const extra = indicators
      .filter((i) => !i.relatedActorId && i.threatLevel === "malicious")
      .slice(0, int(rng, 0, 2));
    return {
      ...a,
      indicatorIds: [...owned.map((i) => i.id), ...extra.map((i) => i.id)],
      lastObserved: ago(int(rng, 0, 9) * DAY),
      observedDetections: int(rng, 4, 42),
    };
  });

  return { actors, indicators };
}

export function actorTtps(actorId: string): typeof ATTACK_PATTERNS {
  const actor = ACTORS.find((a) => a.id === actorId);
  if (!actor) return [];
  return ATTACK_PATTERNS.filter((t) => t.linkedActorIds.includes(actorId) || actor.ttpIds.includes(t.id));
}
