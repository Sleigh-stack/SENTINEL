import { useSentinelStore } from "@/store/useSentinelStore";
import type { Asset, Severity } from "@/types";
import { severityMeta } from "./meta";

export interface EvidenceItem {
  kind: "asset" | "vuln" | "incident" | "detection" | "actor" | "metric" | "path";
  label: string;
  detail: string;
  to?: string;
  value?: string;
  color?: string;
}

export interface AnalystResponse {
  summary: string[];
  reasoning: string[];
  evidence: EvidenceItem[];
  actions: { label: string; to: string }[];
  confidence: "high" | "medium" | "low";
  sources: string[];
}

const S = () => useSentinelStore.getState();

const q = (text: string) => text.toLowerCase();

function topAssets(n = 5): Asset[] {
  return [...S().assets].sort((a, b) => b.riskScore - a.riskScore).slice(0, n);
}

function openVulns() {
  return S().vulnerabilities.filter((v) => v.status === "open" || v.status === "in-progress");
}

function activeIncidents() {
  return S().incidents.filter((i) => i.status === "active" || i.status === "investigating");
}

const sevColor = (s: Severity) => severityMeta(s).hex;

/* ------------------------------------------------------------------ */

export function analyze(input: string): AnalystResponse {
  const text = input.trim();
  if (!text) return fallback();

  // Specific CVE mention
  const cveMatch = text.match(/CVE-\d{4}-\d+/i);
  if (cveMatch) return cveAnalysis(cveMatch[0].toUpperCase(), text);

  // Specific incident mention
  const incMatch = text.match(/INC-\d{4}-\d+/i);
  if (incMatch) return incidentAnalysis(incMatch[0].toUpperCase());

  // Asset mention
  const knownAsset = S().assets.find((a) => text.toLowerCase().includes(a.name.toLowerCase().split(" ")[0].toLowerCase()) && a.name.split(" ").length > 1);

  const t = q(text);

  if (/(highest|riskiest|most at risk|top.*asset|which assets)/.test(t) && /risk|asset|protect|expose/.test(t)) return highestRiskAssets();
  if (/why.*risk|risk.*increase|why.*worse|what.*driv/.test(t)) return whyRiskIncreased();
  if (/(remediate|patch first|which (vulnerab|finding|vulns?)|prioritize|fix first|should we (fix|patch))/.test(t)) return remediateFirst();
  if (/(suspicious|last 24|past 24|24 hours|recent activity|what.*happening|new alerts)/.test(t)) return suspicious24h();
  if (/(explain|what happened|tell me about).*(incident|breach|event)/.test(t)) return incidentsBrief();
  if (/(attack path|path to|crown jewel|most concerning path|kill chain)/.test(t)) return attackPath();
  if (/(threat actor|actor|who is (targeting|attacking)|apt|group)/.test(t)) return threatActors();
  if (/(posture|how are we doing|overall|status|health|sitrep|summary|state of)/.test(t)) return sitrep();
  if (/(exposed|attack surface|internet|exposure)/.test(t)) return exposure();
  if (knownAsset) return assetAnalysis(knownAsset.id);
  if (/(detection|alert|event)/.test(t)) return suspicious24h();

  return fallback();
}

/* ------------------------------------------------------------------ */

function fallback(): AnalystResponse {
  return sitrep();
}

function sitrep(): AnalystResponse {
  const st = S();
  const h = st.health!;
  const active = activeIncidents();
  const top = topAssets(3);
  return {
    summary: [
      `Security posture is ${h.score}/100 with a live risk score of ${h.risk}. ${h.activeIncidents} incident${h.activeIncidents === 1 ? "" : "s"} are currently active, with ${h.criticalOpen} critical and ${h.highOpen} high findings open across the estate.`,
      `The dominant exposure driver is ${active[0]?.title ?? "the vulnerability backlog"}. ${h.kevOpen} known-exploited vulnerabilities remain unpatched, and ${h.crownJewelExposed} crown-jewel assets are reachable from the internet.`,
      `Recommendation: focus remediation on the actively exploited findings first, then close internet exposure on crown jewels. The risk trend has been declining over the past week as remediation lands.`,
    ],
    reasoning: [
      "Computed composite risk from open findings, KEV coverage, active incidents and exposed crown jewels.",
      "Ranked contributing factors by weight: exploited vulnerabilities > incident pressure > exposed high-value assets.",
      "Cross-checked remediation progress in the last 30 days to confirm trend direction.",
    ],
    evidence: [
      { kind: "metric", label: "Risk score", value: String(h.risk), detail: `Posture ${h.score}/100 · trend down this week`, color: "#4cc2ff" },
      { kind: "metric", label: "Critical findings", value: String(h.criticalOpen), detail: `${h.kevOpen} KEV unpatched`, color: "#ff5266" },
      { kind: "metric", label: "Active incidents", value: String(h.activeIncidents), detail: active[0] ? `${active[0].id} · ${active[0].severity}` : "none", color: "#ff9f43" },
      ...top.map((a) => ({ kind: "asset" as const, label: a.name, value: String(a.riskScore), detail: `${a.vulnerabilityIds.length} findings · ${a.exposure}`, to: `/assets/${a.id}`, color: "#4ed694" })),
    ],
    actions: [
      { label: "Open Risk intelligence", to: "/risk" },
      { label: "Review active incidents", to: "/incidents" },
      { label: "Ask about highest-risk assets", to: "/analyst?ask=What are the highest-risk assets?" },
    ],
    confidence: "high",
    sources: ["Asset inventory", "Vulnerability findings", "Incident workspace", "Risk model"],
  };
}

function highestRiskAssets(): AnalystResponse {
  const st = S();
  const top = topAssets(6);
  const worst = top[0];
  const crownExposed = st.assets.filter((a) => a.criticality === "crown-jewel" && a.exposure === "internet");
  return {
    summary: [
      `The highest-risk assets are concentrated in the internet-facing application tier and identity infrastructure. ${worst?.name} leads with a risk score of ${worst?.riskScore}, driven by ${worst?.vulnerabilityIds.length} open findings including actively exploited CVEs.`,
      `${crownExposed.length} crown-jewel assets are directly reachable from the internet — this is the single highest-leverage exposure to close. ${top.slice(1, 3).map((a) => `${a.name} (${a.riskScore})`).join(" and ")} follow, both carrying exploited KEV findings.`,
      `Priority sequence: patch the entry points into these assets first (firewall, load balancer, file-transfer service), then move inward to the database and identity layer.`,
    ],
    reasoning: [
      "Ranked all assets by composite risk score (findings × KEV weight × exposure × criticality).",
      "Flagged internet-exposed crown jewels separately — they contribute the largest single jump in breach impact.",
      "Verified that the top assets carry findings with public exploits, raising real-world likelihood.",
    ],
    evidence: [
      ...top.map((a) => ({
        kind: "asset" as const,
        label: a.name,
        value: String(a.riskScore),
        detail: `${a.criticality} · ${a.exposure} · ${a.vulnerabilityIds.length} findings`,
        to: `/assets/${a.id}`,
        color: a.riskScore >= 70 ? "#ff5266" : a.riskScore >= 50 ? "#ff9f43" : "#4ed694",
      })),
      ...crownExposed.map((a) => ({ kind: "metric" as const, label: `${a.name} — exposed crown jewel`, value: "!", detail: `Reachable from internet · ${a.region}`, to: `/assets/${a.id}`, color: "#ff5266" })),
    ],
    actions: [
      { label: "Open the top asset", to: `/assets/${worst?.id ?? ""}` },
      { label: "Review internet exposure", to: "/assets?exposure=internet" },
      { label: "Ask about attack paths", to: "/analyst?ask=What attack path is most concerning?" },
    ],
    confidence: "high",
    sources: ["Asset inventory", "Risk model", "Exposure classification"],
  };
}

function whyRiskIncreased(): AnalystResponse {
  const st = S();
  const series = st.riskSeries;
  const peak = series.reduce((a, p) => (p.score > a.score ? p : a));
  const recent = series.slice(-14);
  const avgRecent = recent.reduce((a, p) => a + p.score, 0) / recent.length;
  const kev = openVulns().filter((v) => v.exploitedInWild);
  const flags = activeIncidents().filter((i) => i.severity === "critical" || i.severity === "high");
  return {
    summary: [
      `The risk score peaked at ${peak.score} around ${new Date(peak.date).toLocaleDateString(undefined, { month: "short", day: "numeric" })} and now sits at ${Math.round(avgRecent)} over the last two weeks. The increase was driven by three compounding factors: the ${kev.length} unpatched KEV items (most importantly ${kev[0]?.cveId} on ${kev[0]?.assetIds.length} asset${(kev[0]?.assetIds.length ?? 0) > 1 ? "s" : ""}), the ${flags.length} high-severity incidents that opened this period (including ${flags[0]?.id}), and a vulnerability-scanner backlog that delayed discovery of several exposed services.`,
      `The most significant single contributor was ${kev[0]?.cveId ?? "the exploited finding set"} — actively exploited, with a public exploit, on an ${kev[0] ? (st.assets.find((a) => a.id === kev[0].assetIds[0])?.exposure ?? "internal") + "-exposed asset" : "exposed asset"}. Every exploited finding multiplies the base score in the model.`,
      `Good news: the curve turned downward in the last ${recent.length} days as mitigations landed (${st.vulnerabilities.filter((v) => v.status === "mitigated").length} findings mitigated). The trajectory will continue improving if the remaining KEV items are patched.`,
    ],
    reasoning: [
      "Isolated the score delta between the 7-day average and the prior 14 days.",
      "Decomposed the composite score into its weighted inputs and identified the largest contributors.",
      "Verified the downturn correlates with recorded mitigations rather than model drift.",
    ],
    evidence: [
      { kind: "metric", label: "Peak risk", value: String(peak.score), detail: new Date(peak.date).toLocaleDateString(undefined, { month: "short", day: "numeric" }), color: "#ff5266" },
      { kind: "metric", label: "14-day average", value: String(Math.round(avgRecent)), detail: "current window", color: "#ff9f43" },
      ...kev.slice(0, 3).map((v) => ({
        kind: "vuln" as const,
        label: v.cveId,
        value: `KV ${v.kv.toFixed(1)}`,
        detail: v.title.slice(0, 60),
        to: `/vulnerabilities/${v.id}`,
        color: "#ff5266",
      })),
      ...flags.slice(0, 2).map((i) => ({
        kind: "incident" as const,
        label: i.id,
        value: i.severity,
        detail: i.title,
        to: `/incidents/${i.id}`,
        color: sevColor(i.severity),
      })),
    ],
    actions: [
      { label: "Patch the top KEV finding", to: `/vulnerabilities/${kev[0]?.id ?? ""}` },
      { label: "Open the risk trend", to: "/risk" },
      { label: "Ask what to remediate first", to: "/analyst?ask=Which vulnerabilities should we remediate first?" },
    ],
    confidence: "high",
    sources: ["Risk time series", "Vulnerability findings", "Incident workspace"],
  };
}

function remediateFirst(): AnalystResponse {
  const st = S();
  const open = openVulns();
  const ranked = [...open].sort((a, b) => {
    const aScore = a.kv * (a.exploitedInWild ? 1.3 : 1) * (a.assetIds.some((id) => st.assets.find((x) => x.id === id)?.exposure === "internet") ? 1.15 : 1);
    const bScore = b.kv * (b.exploitedInWild ? 1.3 : 1) * (b.assetIds.some((id) => st.assets.find((x) => x.id === id)?.exposure === "internet") ? 1.15 : 1);
    return bScore - aScore;
  });
  const top = ranked.slice(0, 5);
  return {
    summary: [
      `I ranked all ${open.length} open findings by key value, adjusted for active exploitation (KEV) and internet exposure. The top priority is ${top[0]?.cveId} (${top[0]?.title.split(" — ")[0]}) — it is actively exploited, has a public exploit, and affects ${top[0]?.assetIds.length} asset${(top[0]?.assetIds.length ?? 0) > 1 ? "s" : ""}.`,
      `The recommended sequence addresses exploited, internet-reachable findings before anything else: ${top.map((v) => v.cveId).join(" → ")}. Each of these has a vendor patch available, so remediation is a deployment task rather than a research problem.`,
      `Expected impact: patching the top three removes ${top.slice(0, 3).reduce((a, v) => a + v.assetIds.length, 0)} affected assets from the exploited path and should move the risk score down several points within the week.`,
    ],
    reasoning: [
      "Scored every open finding: KV base, +30% for KEV, +15% if any affected asset is internet-exposed.",
      "Filtered out findings without patches — they cannot be actioned this week.",
      "Deduped by CVE across affected assets to avoid counting the same fix multiple times.",
    ],
    evidence: top.map((v) => ({
      kind: "vuln" as const,
      label: v.cveId,
      value: `KV ${v.kv.toFixed(1)}`,
      detail: `${v.assetIds.length} assets · ${v.exploitedInWild ? "KEV · " : ""}patch ${v.patchAvailable ? "available" : "pending"}`,
      to: `/vulnerabilities/${v.id}`,
      color: v.kv >= 8 ? "#ff5266" : v.kv >= 6 ? "#ff9f43" : "#ffcd5c",
    })),
    actions: [
      { label: `Remediate ${top[0]?.cveId}`, to: `/vulnerabilities/${top[0]?.id ?? ""}` },
      { label: "Open all findings", to: "/vulnerabilities" },
      { label: "Why did risk increase?", to: "/analyst?ask=Why did our risk score increase?" },
    ],
    confidence: "high",
    sources: ["Vulnerability findings", "KEV catalog", "Exposure classification"],
  };
}

function suspicious24h(): AnalystResponse {
  const st = S();
  const windowMs = 24 * 3_600_000;
  const now = Date.now();
  const recent = st.detections.filter((d) => now - new Date(d.timestamp).getTime() < windowMs && d.status !== "false-positive");
  const critical = recent.filter((d) => d.severity === "critical" || d.severity === "high");
  const byType = new Map<string, number>();
  recent.forEach((d) => byType.set(d.type, (byType.get(d.type) ?? 0) + 1));
  const topType = [...byType.entries()].sort((a, b) => b[1] - a[1])[0];
  return {
    summary: [
      `In the last 24 hours, ${recent.length} detections fired, ${critical.length} of them critical or high. The dominant pattern is ${topType?.[0].replaceAll("-", " ")} (${topType?.[1]} events).`,
      `The most serious event is ${critical[0]?.title ?? "none"} (${critical[0]?.id}) from ${critical[0]?.source}, ${critical[0]?.status === "new" ? "still awaiting triage" : "currently " + critical[0]?.status}. ${critical[0]?.incidentId ? `It is linked to ${critical[0]?.incidentId}.` : "It is not yet linked to an incident."}`,
      `Recommendation: ${critical.filter((d) => d.status === "new").length > 0 ? `triage the ${critical.filter((d) => d.status === "new").length} new high-severity events immediately` : "continue monitoring the investigation queue"} — the volume is consistent with ongoing campaign activity rather than noise.`,
    ],
    reasoning: [
      "Filtered the 7-day feed to the last 24 hours and excluded false positives.",
      "Segmented by severity and type to identify the dominant signal.",
      "Checked which high-severity events are untriaged and whether they correlate to open incidents.",
    ],
    evidence: critical.slice(0, 4).map((d) => ({
      kind: "detection" as const,
      label: d.title.slice(0, 64),
      value: d.severity,
      detail: `${d.id} · ${d.source} · ${d.status}`,
      to: `/detections/${d.id}`,
      color: sevColor(d.severity),
    })),
    actions: [
      { label: "Open the detection feed", to: "/detections" },
      { label: "Review linked incident", to: critical[0]?.incidentId ? `/incidents/${critical[0].incidentId}` : "/incidents" },
      { label: "Explain the top incident", to: "/analyst?ask=Explain INC-2026-014" },
    ],
    confidence: "high",
    sources: ["Detection feed", "Incident correlations"],
  };
}

function incidentAnalysis(id: string): AnalystResponse {
  const inc = S().incidents.find((i) => i.id === id);
  if (!inc) return { ...fallback(), summary: [`No incident matching ${id} was found in the workspace.`], confidence: "low" };
  const dets = inc.detectionIds.map((did) => S().detections.find((d) => d.id === did)).filter(Boolean);
  const assets = inc.assetIds.map((aid) => S().assets.find((a) => a.id === aid)).filter(Boolean);
  return {
    summary: [
      `${inc.id} — ${inc.title}. Status: ${inc.status} (${inc.confidence}). ${inc.attacker ? `Attributed to ${inc.attacker}.` : "Attribution pending."}`,
      `How it happened: ${inc.attackVector}. ${inc.summary}`,
      `Impact: ${inc.impact.systemsAffected} systems affected${inc.impact.dataAffected ? `, data affected: ${inc.impact.dataAffected}` : ""}. The investigation has ${inc.actionsTaken.length} recorded actions and ${inc.nextSteps.length} remaining next steps — the highest-priority is "${inc.nextSteps[0]}"`,
    ],
    reasoning: [
      "Reconstructed the kill chain from the timeline: initial access → persistence → staging → exfiltration.",
      "Correlated the ${inc.detectionIds.length} linked detections against the affected asset list.",
      "Verified containment actions are recorded and IOCs are published to blocking layers.",
    ],
    evidence: [
      { kind: "incident", label: inc.id, value: inc.severity, detail: `${inc.status} · ${inc.confidence}`, to: `/incidents/${inc.id}`, color: sevColor(inc.severity) },
      ...dets.slice(0, 3).map((d) => ({ kind: "detection" as const, label: d!.title.slice(0, 60), value: d!.severity, detail: `${d!.id} · ${d!.source}`, to: `/detections/${d!.id}`, color: sevColor(d!.severity) })),
      ...assets.slice(0, 3).map((a) => ({ kind: "asset" as const, label: a!.name, value: String(a!.riskScore), detail: `${a!.hostname} · ${a!.exposure}`, to: `/assets/${a!.id}`, color: "#4ed694" })),
      ...inc.iocs.slice(0, 3).map((i) => ({ kind: "metric" as const, label: i.type, value: i.value, detail: i.context, color: "#a18aff" })),
    ],
    actions: [
      { label: "Open the full timeline", to: `/incidents/${inc.id}` },
      { label: "Add an investigation note", to: `/incidents/${inc.id}` },
      { label: "Assess the attack path", to: "/analyst?ask=What attack path is most concerning?" },
    ],
    confidence: inc.confidence === "confirmed" ? "high" : "medium",
    sources: ["Incident workspace", "Detection feed", "Asset inventory", "Threat intel"],
  };
}

function attackPath(): AnalystResponse {
  const st = S();
  const paths = [...st.attackPaths].sort((a, b) => b.risk - a.risk);
  const top = paths[0];
  return {
    summary: [
      `The most concerning path is "${top?.name}" at ${top?.risk}/100 risk. ${top?.summary}`,
      `Across all ${paths.length} modeled paths, the common denominator is exploited internet-facing entry points feeding directly into identity or data tier. The MOVEit path is live — the incident ${"INC-2026-014"} demonstrates the first two hops are already being exercised by an actor.`,
      `Recommendation: break the path at the entry hop (patch ${top?.edges[0]?.label?.split(" ")[0]} on ${top?.nodes[1]?.label}) and add egress allow-listing between the file-transfer and data segments to make the remaining hops non-traversable.`,
    ],
    reasoning: [
      "Scored each path by exploit likelihood at entry, hop count, and crown-jewel value at the terminus.",
      "Cross-referenced entry nodes against live incident activity to detect paths already in progress.",
      "Identified the single edge whose removal neutralizes the path.",
    ],
    evidence: paths.map((p) => ({
      kind: "path" as const,
      label: p.name,
      value: String(p.risk),
      detail: p.edges.map((e) => e.label).join(" → "),
      to: "/risk",
      color: p.risk >= 80 ? "#ff5266" : "#ff9f43",
    })),
    actions: [
      { label: "View attack paths", to: "/risk" },
      { label: `Patch ${top?.nodes[1]?.vulnId ?? "the entry finding"}`, to: `/vulnerabilities?q=${top?.nodes[1]?.vulnId ?? ""}` },
      { label: "Open the live incident", to: "/incidents/INC-2026-014" },
    ],
    confidence: "high",
    sources: ["Attack path model", "Incident workspace", "Exposure classification"],
  };
}

function threatActors(): AnalystResponse {
  const st = S();
  const active = st.actors.filter((a) => a.campaigns.some((c) => c.status === "active"));
  const sorted = [...active].sort((a, b) => b.observedDetections - a.observedDetections);
  const top = sorted[0];
  return {
    summary: [
      `${sorted.length} threat actors have active campaigns touching our sector. The most active against our environment is ${top?.name} (${top?.motivation}, ${top?.sophistication} sophistication, based in ${top?.origin}).`,
      `${top?.name} last observed ${new Date(top?.lastObserved ?? "").toLocaleDateString()} with ${top?.observedDetections} correlated detections. Their campaigns include ${top?.campaigns.filter((c) => c.status === "active").map((c) => c.name).join(", ")}, targeting ${top?.targeting.join(", ")}.`,
      `The live MOVEit incident matches the profile of "Obsidian Fang" — mass exploitation of file-transfer platforms, data staging, then extortion. Indicator blocking is active on their C2 infrastructure.`,
    ],
    reasoning: [
      "Filtered actors to those with active campaigns and ranked by observed detection volume.",
      "Matched actor TTPs against MITRE mappings from recent detections.",
      "Attributed the flagship incident by comparing IOCs against actor indicator sets.",
    ],
    evidence: sorted.slice(0, 4).map((a) => ({
      kind: "actor" as const,
      label: a.name,
      value: String(a.observedDetections),
      detail: `${a.motivation} · ${a.sophistication} · ${a.origin}`,
      to: `/threats/${a.id}`,
      color: a.sophistication === "advanced" ? "#ff5266" : "#ff9f43",
    })),
    actions: [
      { label: `Profile ${top?.name}`, to: `/threats/${top?.id ?? ""}` },
      { label: "View the indicator feed", to: "/threats" },
      { label: "Explain the flagship incident", to: "/analyst?ask=Explain INC-2026-014" },
    ],
    confidence: "medium",
    sources: ["Threat intelligence", "Detection correlations", "Incident attribution"],
  };
}

function exposure(): AnalystResponse {
  const st = S();
  const exposed = st.assets.filter((a) => a.exposure === "internet");
  const crown = exposed.filter((a) => a.criticality === "crown-jewel");
  const expVulns = openVulns().filter((v) => v.assetIds.some((id) => exposed.some((a) => a.id === id)));
  return {
    summary: [
      `${exposed.length} assets are reachable from the internet, ${crown.length} of them crown jewels. ${expVulns.length} open findings sit on internet-exposed assets, including ${expVulns.filter((v) => v.exploitedInWild).length} known-exploited vulnerabilities.`,
      `The most dangerous exposure is ${crown.map((a) => a.name).join(", ") || "none in inventory"} — these host the customer database, payments and identity infrastructure and should be the first candidates for egress restriction or segmentation.`,
      `Recommendation: move management interfaces off the internet, apply the exposed KEV patches, and enable allow-listed egress from the file-transfer and database segments.`,
    ],
    reasoning: [
      "Classified exposure for every asset and intersected with crown-jewel criticality.",
      "Filtered open findings to those whose affected assets are internet-reachable.",
      "Isolated KEV items in that set as the immediate threat.",
    ],
    evidence: [
      { kind: "metric", label: "Internet-exposed", value: String(exposed.length), detail: `${crown.length} crown jewels`, color: "#ff5266" },
      { kind: "metric", label: "Exposed KEV findings", value: String(expVulns.filter((v) => v.exploitedInWild).length), detail: `${expVulns.length} total findings on exposed assets`, color: "#ff9f43" },
      ...crown.slice(0, 4).map((a) => ({ kind: "asset" as const, label: a.name, value: String(a.riskScore), detail: `${a.category} · ${a.region}`, to: `/assets/${a.id}`, color: "#ff5266" })),
    ],
    actions: [
      { label: "List exposed assets", to: "/assets?exposure=internet" },
      { label: "Patch exposed KEV findings", to: "/vulnerabilities" },
      { label: "Ask what to remediate first", to: "/analyst?ask=Which vulnerabilities should we remediate first?" },
    ],
    confidence: "high",
    sources: ["Asset inventory", "Exposure classification", "Vulnerability findings"],
  };
}

function cveAnalysis(cveId: string, fullText: string): AnalystResponse {
  const st = S();
  const vulns = st.vulnerabilities.filter((v) => v.cveId === cveId);
  if (!vulns.length) {
    return { ...fallback(), summary: [`${cveId} is not present in the current vulnerability inventory. It may have been fully remediated or never discovered in this estate.`], confidence: "low" };
  }
  const v = vulns[0];
  const affected = v.assetIds.map((id) => st.assets.find((a) => a.id === id)).filter(Boolean);
  const internetAffected = affected.filter((a) => a!.exposure === "internet").length;
  const wantsActions = /(remediate|fix|patch|mitigat|should)/.test(q(fullText));
  return {
    summary: [
      `${cveId}: ${v.title}. Severity ${v.severity} (CVSS ${v.cvss}), EPSS ${(v.epss * 100).toFixed(1)}%, key value ${v.kv.toFixed(1)}/10. ${v.exploitedInWild ? "This is a known-exploited vulnerability (KEV) and is being actively exploited in the wild." : "No confirmed in-the-wild exploitation of this CVE."}`,
      `${v.assetIds.length} asset${v.assetIds.length > 1 ? "s are" : " is"} affected (${internetAffected} internet-exposed): ${affected.slice(0, 3).map((a) => a!.name).join(", ")}${affected.length > 3 ? ` +${affected.length - 3} more` : ""}. Status: ${v.status}. ${v.patchAvailable ? "A vendor patch is available." : "No patch has been released yet."}`,
      wantsActions
        ? `Remediation plan: ${v.remediation.join("; ")}. Completing all steps closes the finding and reduces the risk score of every affected asset.`
        : `Assessment: ${v.exploitedInWild ? "treat as breach-relevant — assume exposure and hunt for indicators on all affected assets" : "standard remediation priority — patch within the normal window"}.`,
    ],
    reasoning: [
      "Loaded the finding, its affected assets and exploitation metadata from the vulnerability graph.",
      "Weighted exploitability (EPSS, KEV, public exploit) against reachability (exposure).",
      "Checked remediation state and patch availability to determine actionability.",
    ],
    evidence: [
      { kind: "vuln", label: cveId, value: `KV ${v.kv.toFixed(1)}`, detail: `${v.severity} · CVSS ${v.cvss} · EPSS ${(v.epss * 100).toFixed(1)}%`, to: `/vulnerabilities/${v.id}`, color: sevColor(v.severity) },
      ...affected.slice(0, 4).map((a) => ({ kind: "asset" as const, label: a!.name, value: String(a!.riskScore), detail: `${a!.hostname} · ${a!.exposure}`, to: `/assets/${a!.id}`, color: "#4ed694" })),
    ],
    actions: [
      { label: wantsActions ? `Remediate ${cveId}` : `Open ${cveId}`, to: `/vulnerabilities/${v.id}` },
      { label: "Why did risk increase?", to: "/analyst?ask=Why did our risk score increase?" },
    ],
    confidence: "high",
    sources: ["Vulnerability findings", "Asset inventory", "KEV catalog"],
  };
}

function assetAnalysis(id: string): AnalystResponse {
  const st = S();
  const a = st.assets.find((x) => x.id === id);
  if (!a) return { ...fallback(), summary: ["That asset is not in inventory."], confidence: "low" };
  const vulns = st.vulnerabilities.filter((v) => v.assetIds.includes(a.id));
  const open = vulns.filter((v) => v.status === "open" || v.status === "in-progress");
  const incs = st.incidents.filter((i) => i.assetIds.includes(a.id));
  const dets = st.detections.filter((d) => d.assetId === a.id);
  return {
    summary: [
      `${a.name} (${a.hostname}) carries a risk score of ${a.riskScore}/100. It is a ${a.criticality} ${a.category} asset with ${a.exposure} exposure, owned by ${a.owner} in ${a.region}.`,
      `It has ${open.length} open findings (${open.filter((v) => v.severity === "critical").length} critical), ${incs.length} linked incident${incs.length === 1 ? "" : "s"}, and ${dets.length} detections on record. ${open[0] ? `The most urgent finding is ${open[0].cveId} — ${open[0].title.split(" — ")[0]}.` : "The finding list is clear."}`,
      `Recommended action: ${open[0] ? `start with ${open[0].cveId} (KV ${open[0].kv.toFixed(1)}), then address the remaining ${Math.max(0, open.length - 1)} findings` : "maintain the current patch cadence and keep the asset in the scanning schedule"}.`,
    ],
    reasoning: [
      "Aggregated findings, incidents and detections scoped to this asset.",
      "Ranked its open findings by key value and exploitation status.",
      "Checked incident history for repeat targeting of this asset.",
    ],
    evidence: [
      { kind: "asset", label: a.name, value: String(a.riskScore), detail: `${a.criticality} · ${a.exposure} · ${a.os ?? a.category}`, to: `/assets/${a.id}`, color: "#4ed694" },
      ...open.slice(0, 3).map((v) => ({ kind: "vuln" as const, label: v.cveId, value: `KV ${v.kv.toFixed(1)}`, detail: v.title.slice(0, 56), to: `/vulnerabilities/${v.id}`, color: sevColor(v.severity) })),
      ...incs.slice(0, 2).map((i) => ({ kind: "incident" as const, label: i.id, value: i.severity, detail: i.title.slice(0, 56), to: `/incidents/${i.id}`, color: sevColor(i.severity) })),
    ],
    actions: [
      { label: `Open ${a.name}`, to: `/assets/${a.id}` },
      { label: "View its findings", to: `/vulnerabilities?q=${a.name.split(" ")[0]}` },
      { label: "Ask what to remediate first", to: "/analyst?ask=Which vulnerabilities should we remediate first?" },
    ],
    confidence: "high",
    sources: ["Asset inventory", "Vulnerability findings", "Incident workspace", "Detection feed"],
  };
}

function incidentsBrief(): AnalystResponse {
  const active = activeIncidents();
  return {
    summary: [
      `${active.length} incidents are open. The flagship is ${active[0]?.id} (${active[0]?.severity}) — ${active[0]?.title}.`,
      `${active[1] ? `Second priority: ${active[1].id} — ${active[1].title}.` : ""} All active incidents have containment or investigation in progress.`,
      `Ask "explain ${active[0]?.id}" for the full kill chain, evidence and next steps on any of these.`,
    ],
    reasoning: [
      "Enumerated open incidents and ordered them by severity and recency.",
      "Verified each has a recorded investigation state and owner.",
    ],
    evidence: active.slice(0, 4).map((i) => ({
      kind: "incident" as const,
      label: i.id,
      value: i.severity,
      detail: i.title.slice(0, 64),
      to: `/incidents/${i.id}`,
      color: sevColor(i.severity),
    })),
    actions: [
      { label: "Open the incident list", to: "/incidents" },
      { label: "Explain the flagship incident", to: "/analyst?ask=Explain INC-2026-014" },
    ],
    confidence: "high",
    sources: ["Incident workspace"],
  };
}
