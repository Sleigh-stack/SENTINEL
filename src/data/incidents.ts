import type { Detection, Incident, TimelineEvent } from "@/types";
import { mulberry32, int, pick, pickMany, chance } from "@/lib/rng";
import { ago, DAY, HOUR, isoAt, MIN } from "@/lib/time";

const ANALYSTS = ["A. Kaur", "M. Chen", "D. Osei", "J. Whitmore", "P. Novak"];

const FLAGSHIP: Incident = {
  id: "INC-2026-014",
  title: "MOVEit Transfer Compromise — Data Staging and Exfiltration",
  severity: "critical",
  status: "active",
  openedAt: ago(40 * HOUR),
  updatedAt: ago(4 * HOUR + 12 * MIN),
  summary:
    "Threat actor exploited CVE-2023-34362 against the internet-facing MOVEit Transfer node, achieving remote code execution, staging a large corpus of customer data, and exfiltrating it over C2 infrastructure. No lateral movement beyond the file-transfer segment confirmed; identity escalation attempts blocked.",
  attackVector: "Internet-facing MOVEit Transfer — SQL injection leading to RCE (CVE-2023-34362)",
  attacker: "Obsidian Fang (suspected)",
  assetIds: ["moveit-01", "svc-share-01", "ad-01"],
  detectionIds: ["DET-2026-0711", "DET-2026-0715", "DET-2026-0719", "DET-2026-0726", "DET-2026-0731"],
  timeline: [
    { id: "ev-01", timestamp: ago(47 * HOUR + 12 * MIN), kind: "detection", actor: "WAF · Network IDS", message: "SQL injection probes against MOVEit Transfer web endpoint detected and matched CVE-2023-34362 signatures. Source: 203.0.113.55." },
    { id: "ev-02", timestamp: ago(46 * HOUR + 3 * MIN), kind: "detection", actor: "EDR", message: "rundll32.exe spawned from MOVEit web application root with subsequent outbound connections — post-exploitation pattern." },
    { id: "ev-03", timestamp: ago(45 * HOUR + 40 * MIN), kind: "detection", actor: "Network IDS · Threat Intel", message: "Persistent TLS session to update-system-svc.com — domain newly registered and associated with Obsidian Fang C2 infrastructure." },
    { id: "ev-04", timestamp: ago(42 * HOUR + 8 * MIN), kind: "detection", actor: "EDR", message: "Bulk file staging: thousands of files aggregated and archived on the MOVEit node over 90 minutes." },
    { id: "ev-05", timestamp: ago(41 * HOUR + 30 * MIN), kind: "detection", actor: "NetFlow Analytics", message: "Outbound transfer 11× above 30-day baseline to 203.0.113.55:443 between 02:10–03:05 UTC." },
    { id: "ev-06", timestamp: ago(40 * HOUR), kind: "action", actor: "J. Whitmore", message: "Incident opened and escalated to severity critical. Incident response team engaged; Commander assigned." },
    { id: "ev-07", timestamp: ago(38 * HOUR + 20 * MIN), kind: "action", actor: "M. Chen", message: "moveit-01 network-isolated at the switch level. Egress and ingress blocked except forensic collection channels." },
    { id: "ev-08", timestamp: ago(36 * HOUR + 5 * MIN), kind: "intel", actor: "D. Osei", message: "Threat intel: update-system-svc.com and 203.0.113.55 confirmed C2 indicators for Obsidian Fang campaign 'SABLEFALL'. TTPs match MOVEit mass-exploitation playbook." },
    { id: "ev-09", timestamp: ago(30 * HOUR), kind: "action", actor: "A. Kaur", message: "Forensic disk image and memory dump of moveit-01 collected for analysis. Original evidence preserved." },
    { id: "ev-10", timestamp: ago(24 * HOUR + 15 * MIN), kind: "action", actor: "P. Novak", message: "All incident IOCs published to firewall, EDR and DNS blocking. Hash-set added to mail gateway scanning." },
    { id: "ev-11", timestamp: ago(18 * HOUR), kind: "detection", actor: "EDR", message: "Attempted scheduled-task creation on ad-01 referencing a path on the MOVEit node — blocked by endpoint policy. Indicates attempted lateral movement." },
    { id: "ev-12", timestamp: ago(12 * HOUR + 40 * MIN), kind: "note", actor: "M. Chen", message: "AD query volume from moveit-01 elevated before isolation. Hunting for unusual Kerberos ticket requests and new service accounts." },
    { id: "ev-13", timestamp: ago(8 * HOUR + 30 * MIN), kind: "intel", actor: "D. Osei", message: "Exfiltrated corpus analysis: subset of customer PII and payment metadata identified in staging archive. No credentials or keys present." },
    { id: "ev-14", timestamp: ago(4 * HOUR + 12 * MIN), kind: "note", actor: "J. Whitmore", message: "Board notification drafted. Data-breach notification assessment in progress with legal; 72-hour regulatory window running." },
  ],
  iocs: [
    { type: "ip", value: "203.0.113.55", context: "C2 server — outbound exfiltration destination" },
    { type: "domain", value: "update-system-svc.com", context: "C2 domain — registered 14 days pre-incident" },
    { type: "hash", value: "9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08", context: "Implant DLL observed on moveit-01" },
    { type: "email", value: "ops@update-system-svc.com", context: "WHOIS contact for C2 domain" },
  ],
  notes: [
    {
      author: "M. Chen",
      role: "Tier 3 Analyst",
      timestamp: ago(28 * HOUR),
      body: "Rundll32 parent chain confirms webshell-style execution. The SQLi gave unauthenticated RCE — consistent with KEV exploitation. We have preserved the web root before any cleanup to keep artifacts intact.",
    },
    {
      author: "D. Osei",
      role: "Threat Intel",
      timestamp: ago(15 * HOUR),
      body: "Obsidian Fang's SABLEFALL campaign matches: MOVEit initial access, staged data archived with Windows built-ins, exfil over HTTPS to low-reputation domains. They typically monetize via extortion within 7–14 days — timeline pressure is real.",
    },
    {
      author: "J. Whitmore",
      role: "Incident Commander",
      timestamp: ago(6 * HOUR),
      body: "Containment holds: node isolated, AD blocked, IOCs live. Remaining unknowns: full blast radius of staged corpus and whether any other MOVEit instances exist outside inventory. Asset discovery sweep requested.",
    },
  ],
  actionsTaken: [
    { timestamp: ago(38 * HOUR + 20 * MIN), action: "Network-isolated moveit-01 at switch level", performedBy: "M. Chen" },
    { timestamp: ago(30 * HOUR), action: "Collected forensic images of moveit-01", performedBy: "A. Kaur" },
    { timestamp: ago(24 * HOUR + 15 * MIN), action: "Published IOCs to blocking layers (FW, EDR, DNS, mail)", performedBy: "P. Novak" },
    { timestamp: ago(20 * HOUR), action: "Rotated credentials for all accounts with recent access to moveit-01", performedBy: "A. Kaur" },
    { timestamp: ago(9 * HOUR), action: "Enabled telemetry on MOVEit instance scanning for new instances", performedBy: "P. Novak" },
  ],
  nextSteps: [
    "Complete forensic analysis of moveit-01 and the exfiltrated corpus; enumerate full data impact",
    "Verify no other MOVEit or MFT instances exist in the environment (asset discovery sweep)",
    "Remediate CVE-2023-34362 across any remaining MOVEit deployments",
    "Deliver data-breach notification assessment to legal and regulators within window",
    "Monitor for extortion communication and repeat exploitation of the same C2 cluster",
    "Post-incident review: improve segmentation for file-transfer segment and egress allow-listing",
  ],
  confidence: "confirmed",
  impact: { scope: "MOVEit file-transfer tenant (prod)", dataAffected: "Customer PII, payment metadata (subset)", systemsAffected: 3, downtimeHours: 0 },
  mitre: [
    { tactic: "Initial Access", technique: "Exploit Public-Facing Application", id: "T1190" },
    { tactic: "Defense Evasion", technique: "System Binary Proxy Execution", id: "T1218.011" },
    { tactic: "Command and Control", technique: "Web Protocols", id: "T1071.001" },
    { tactic: "Collection", technique: "Archive Collected Data", id: "T1560" },
    { tactic: "Exfiltration", technique: "Exfiltration Over C2 Channel", id: "T1041" },
  ],
};

interface MiniIncident {
  id: string;
  title: string;
  severity: "critical" | "high" | "medium" | "low";
  status: "active" | "investigating" | "contained" | "resolved";
  summary: string;
  attackVector: string;
  attacker?: string;
  assetIds: string[];
  detectionIds: string[];
  openedHoursAgo: number;
  confidence: Incident["confidence"];
  impact: Incident["impact"];
  mitre: { tactic: string; technique: string; id: string }[];
  iocs: Incident["iocs"];
  nextSteps: string[];
}

const MINIS: MiniIncident[] = [
  {
    id: "INC-2026-015",
    title: "Credential Theft via VPN — Impossible Travel",
    severity: "high",
    status: "investigating",
    summary: "Stolen credentials used to authenticate through the GlobalProtect VPN from two continents within minutes. Preceded by a credential-stuffing burst. Likely targeting of the identity estate; no lateral movement observed yet.",
    attackVector: "Valid accounts (stolen credentials) via external remote services",
    attacker: "GrimHollow (suspected)",
    assetIds: ["vpn-conc-01", "idp-okta-01"],
    detectionIds: ["DET-2026-0738", "DET-2026-0741"],
    openedHoursAgo: 26,
    confidence: "suspected",
    impact: { scope: "VPN / identity estate", systemsAffected: 2 },
    mitre: [
      { tactic: "Initial Access", technique: "Valid Accounts", id: "T1078" },
      { tactic: "Credential Access", technique: "Brute Force", id: "T1110" },
    ],
    iocs: [
      { type: "ip", value: "198.51.100.23", context: "Impossible-travel source" },
      { type: "ip", value: "203.0.113.134", context: "Credential-stuffing source cluster" },
    ],
    nextSteps: ["Reset affected accounts and enforce MFA re-enrollment", "Hunt for use of the same credential pair across the estate", "Review VPN logs for other sessions from stuffing sources"],
  },
  {
    id: "INC-2026-016",
    title: "Phishing Campaign Targeting Finance — Macro Blocked",
    severity: "medium",
    status: "resolved",
    summary: "Malicious macro document delivered to finance users. Sandbox verdict malicious; EDR blocked execution chain. No data access or execution on endpoints confirmed.",
    attackVector: "Spearphishing attachment (Remcos RAT)",
    attacker: "unattributed",
    assetIds: ["end-laptop-01", "mail-relay-01"],
    detectionIds: ["DET-2026-0752", "DET-2026-0756"],
    openedHoursAgo: 19,
    confidence: "confirmed",
    impact: { scope: "Finance mailbox tenants", systemsAffected: 1 },
    mitre: [
      { tactic: "Initial Access", technique: "Spearphishing Attachment", id: "T1566.001" },
      { tactic: "Execution", technique: "PowerShell", id: "T1059.001" },
    ],
    iocs: [{ type: "email", value: "invoice@portal-sync-cdn.com", context: "Sender address" }],
    nextSteps: ["Block sender domain at mail gateway (done)", "Deliver phishing awareness to Finance team"],
  },
  {
    id: "INC-2026-017",
    title: "Remote Access Host Compromise — C2 Beaconing",
    severity: "critical",
    status: "contained",
    summary: "ScreenConnect remote-access host compromised via authentication bypass, followed by UAC bypass and C2 beaconing. Host isolated; beaconing stopped. Investigation of pivot potential ongoing.",
    attackVector: "Exploit public-facing application (ScreenConnect auth bypass)",
    attacker: "Vanta-9 (suspected)",
    assetIds: ["srv-rdp-01"],
    detectionIds: ["DET-2026-0761", "DET-2026-0763"],
    openedHoursAgo: 15,
    confidence: "confirmed",
    impact: { scope: "Remote-access host", systemsAffected: 1, downtimeHours: 6 },
    mitre: [
      { tactic: "Initial Access", technique: "Exploit Public-Facing Application", id: "T1190" },
      { tactic: "Privilege Escalation", technique: "Bypass User Account Control", id: "T1548.002" },
      { tactic: "Command and Control", technique: "Web Protocols", id: "T1071.001" },
    ],
    iocs: [
      { type: "domain", value: "webcache-gate.net", context: "C2 beacon destination" },
      { type: "ip", value: "203.0.113.202", context: "C2 endpoint" },
    ],
    nextSteps: ["Complete host reimage and re-verify integrity", "Audit ScreenConnect admin accounts for unauthorized additions", "Review sessions recorded by remote-access tooling for activity"],
  },
  {
    id: "INC-2026-018",
    title: "Crypto Miner on CI Infrastructure",
    severity: "medium",
    status: "contained",
    summary: "Unauthorized crypto-mining process on the TeamCity agent pool, likely via a compromised build dependency. Agent isolated, container removed, dependencies being re-audited.",
    attackVector: "Compromised build dependency (supply chain)",
    attacker: "unattributed",
    assetIds: ["ci-teamcity-01"],
    detectionIds: ["DET-2026-0770"],
    openedHoursAgo: 5,
    confidence: "suspected",
    impact: { scope: "CI agent pool", systemsAffected: 1 },
    mitre: [{ tactic: "Impact", technique: "Resource Hijacking", id: "T1496" }],
    iocs: [],
    nextSteps: ["Audit build dependency lockfiles for tampering", "Re-image all CI agents and rotate build tokens"],
  },
  {
    id: "INC-2026-013",
    title: "Ransomware Attempt on Backup Host — Blocked",
    severity: "high",
    status: "resolved",
    summary: "Attempt to encrypt backup repository via SMB from an internal host. Immutable backup configuration prevented encryption; source host identified and remediated. No data loss.",
    attackVector: "Lateral movement → ransomware on backup infrastructure",
    attacker: "unattributed",
    assetIds: ["srv-backup-01", "end-laptop-03"],
    detectionIds: [],
    openedHoursAgo: 13 * 24,
    confidence: "confirmed",
    impact: { scope: "Backup repository", systemsAffected: 2 },
    mitre: [
      { tactic: "Impact", technique: "Data Encrypted for Impact", id: "T1486" },
      { tactic: "Lateral Movement", technique: "Remote Services: SMB/Windows Admin Shares", id: "T1021.002" },
    ],
    iocs: [],
    nextSteps: ["Completed — post-incident review documented"],
  },
  {
    id: "INC-2026-012",
    title: "Data Exfiltration from File Share",
    severity: "critical",
    status: "contained",
    summary: "Large archive uploaded from the file-share cluster to a public web-disk service over several hours. Share access logs indicate an internal account; investigation of the account's other activity in progress.",
    attackVector: "Valid accounts — insider or compromised credentials",
    attacker: "unattributed",
    assetIds: ["svc-share-01", "end-laptop-01"],
    detectionIds: [],
    openedHoursAgo: 9 * 24,
    confidence: "suspected",
    impact: { scope: "File-share cluster", dataAffected: "Shared drive contents (subset)", systemsAffected: 2 },
    mitre: [
      { tactic: "Exfiltration", technique: "Exfiltration to Web Service", id: "T1567.002" },
      { tactic: "Collection", technique: "Archive Collected Data", id: "T1560" },
    ],
    iocs: [{ type: "domain", value: "cdn-metricpulse.net", context: "Web-disk destination" }],
    nextSteps: ["Complete account forensic review", "Enable egress allow-listing for file-share segment"],
  },
  {
    id: "INC-2026-011",
    title: "Lateral Movement via RDP",
    severity: "high",
    status: "contained",
    summary: "RDP sessions from a finance workstation to the jump host outside normal hours, originating from a session with prior suspicious-process detections. Both hosts quarantined; no privilege escalation detected.",
    attackVector: "Remote services (RDP) — lateral movement",
    attacker: "unattributed",
    assetIds: ["end-laptop-01", "jump-01"],
    detectionIds: [],
    openedHoursAgo: 6 * 24,
    confidence: "suspected",
    impact: { scope: "Finance workstation + jump host", systemsAffected: 2 },
    mitre: [
      { tactic: "Lateral Movement", technique: "Remote Services: RDP", id: "T1021.001" },
      { tactic: "Credential Access", technique: "LSASS Memory", id: "T1003.001" },
    ],
    iocs: [],
    nextSteps: ["Reimage finance workstation", "Enable RDP source allow-listing on jump host"],
  },
  {
    id: "INC-2026-010",
    title: "NTLM Relay Attempt — Blocked",
    severity: "high",
    status: "resolved",
    summary: "NTLM relay attempt against LDAP signing detected and blocked by SMB signing enforcement. Calendar-based NTLM leak vector (CVE-2023-23397) ruled out after patching verification.",
    attackVector: "NTLM relay (network-level)",
    attacker: "unattributed",
    assetIds: ["end-laptop-03", "ad-01"],
    detectionIds: [],
    openedHoursAgo: 21 * 24,
    confidence: "confirmed",
    impact: { scope: "AD authentication path", systemsAffected: 2 },
    mitre: [
      { tactic: "Credential Access", technique: "Forced Authentication", id: "T1187" },
      { tactic: "Lateral Movement", technique: "Exploitation of Remote Services", id: "T1210" },
    ],
    iocs: [],
    nextSteps: ["Completed — enforcement confirmed across estate"],
  },
  {
    id: "INC-2026-009",
    title: "Log4Shell Scanning Against Customer Portal",
    severity: "low",
    status: "resolved",
    summary: "Mass scanning for CVE-2021-44228 payloads against the customer portal. All requests blocked by WAF; no exploitation. Portal running patched Log4j 2.17.2.",
    attackVector: "Scanning / unauthenticated probing",
    attacker: "unattributed",
    assetIds: ["app-portal-01"],
    detectionIds: [],
    openedHoursAgo: 25 * 24,
    confidence: "unsubstantiated",
    impact: { scope: "Customer portal edge", systemsAffected: 1 },
    mitre: [{ tactic: "Reconnaissance", technique: "Active Scanning", id: "T1595.001" }],
    iocs: [],
    nextSteps: ["Completed — WAF rules retained"],
  },
];

export function generateIncidents(detections: Detection[]): Incident[] {
  const rng = mulberry32(0x1AC1D3A7);
  const incidents: Incident[] = [FLAGSHIP];

  for (const m of MINIS) {
    const detectionIds = [...m.detectionIds];
    // backfill incident links from generated detections sharing assets
    const candidates = detections.filter(
      (d) => d.assetId && m.assetIds.includes(d.assetId) && !detectionIds.includes(d.id),
    );
    const picked = pickMany(rng, candidates, Math.min(3, candidates.length));
    for (const d of picked) {
      detectionIds.push(d.id);
      if (!d.incidentId) d.incidentId = m.id;
    }

    const openedAt = ago(m.openedHoursAgo * HOUR);
    const timeline: TimelineEvent[] = [
      { id: `${m.id}-t1`, timestamp: isoAt(m.openedHoursAgo * HOUR + 2 * HOUR), kind: "detection", actor: "Automation", message: "Initial alerting triggered; incident candidate created from correlated detections." },
      { id: `${m.id}-t2`, timestamp: isoAt(m.openedHoursAgo * HOUR + HOUR), kind: "action", actor: pick(rng, ANALYSTS), message: `Incident opened. Summary drafted: ${m.summary.slice(0, 90)}…` },
      { id: `${m.id}-t3`, timestamp: isoAt(m.openedHoursAgo * HOUR - 3 * HOUR), kind: "note", actor: pick(rng, ANALYSTS), message: "Triage: affected systems enumerated, logs correlated, severity confirmed." },
    ];
    if (m.status === "contained" || m.status === "resolved") {
      timeline.push(
        { id: `${m.id}-t4`, timestamp: isoAt(m.openedHoursAgo * HOUR - 20 * HOUR), kind: "action", actor: pick(rng, ANALYSTS), message: m.status === "contained" ? "Containment applied — affected systems isolated or quarantined." : "Containment applied; affected systems remediated." },
        { id: `${m.id}-t5`, timestamp: isoAt(m.openedHoursAgo * HOUR - 40 * HOUR), kind: "note", actor: pick(rng, ANALYSTS), message: "Investigation closed. No further suspicious activity observed post-remediation." },
      );
      if (m.status === "resolved") {
        timeline.push({ id: `${m.id}-t6`, timestamp: isoAt(m.openedHoursAgo * HOUR - 45 * HOUR), kind: "system", actor: "SENTINEL", message: "Incident marked resolved. Closure report attached." });
      }
    } else {
      timeline.push(
        { id: `${m.id}-t4`, timestamp: isoAt(m.openedHoursAgo * HOUR - 6 * HOUR), kind: "action", actor: pick(rng, ANALYSTS), message: "Investigation in progress; hunt queries deployed across affected segment." },
        { id: `${m.id}-t5`, timestamp: isoAt(m.openedHoursAgo * HOUR - 26 * HOUR), kind: "intel", actor: "Threat Intel", message: "Actor and TTP correlation in progress against known campaigns." },
      );
    }
    timeline.sort((a, b) => a.timestamp.localeCompare(b.timestamp));

    const nNotes = chance(rng, 0.6) ? 1 : 2;
    const notes = Array.from({ length: nNotes }, () => ({
      author: pick(rng, ANALYSTS),
      role: "SOC Analyst",
      timestamp: isoAt(int(rng, 1, 10) * HOUR),
      body: pick(rng, [
        "Affected asset logs pulled and correlated with detection timeline. No additional indicators beyond the original alert set.",
        "Reviewing identity logs for the same account pair across other services before closing the loop.",
        "Containment holding. Monitoring for recurrence before moving to eradication.",
        "Working with asset owner to schedule remediation window for remaining steps.",
      ]),
    }));

    incidents.push({
      id: m.id,
      title: m.title,
      severity: m.severity,
      status: m.status,
      openedAt,
      updatedAt: isoAt(int(rng, 1, m.openedHoursAgo * 60 - 30) * MIN),
      summary: m.summary,
      attackVector: m.attackVector,
      attacker: m.attacker,
      assetIds: m.assetIds,
      detectionIds,
      timeline,
      iocs: m.iocs,
      notes,
      actionsTaken: timeline.filter((t) => t.kind === "action").map((t) => ({ timestamp: t.timestamp, action: t.message, performedBy: t.actor })),
      nextSteps: m.nextSteps,
      confidence: m.confidence,
      impact: m.impact,
      mitre: m.mitre,
    });
  }

  return incidents;
}
