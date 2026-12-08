import type { Detection, DetectionStatus, DetectionType, Severity } from "@/types";
import { mulberry32, int, pick, chance, pickMany } from "@/lib/rng";
import { ago, DAY, HOUR, isoAt, MIN } from "@/lib/time";
import { clamp } from "@/lib/utils";

export const USERS = [
  "j.reyes", "m.okon", "a.silva", "t.nguyen", "k.patel", "s.bauer", "l.dumont",
  "svc-moveit", "svc-backup", "svc-deploy", "h.tanaka", "r.garcia",
];

export const IOC_POOL = {
  ips: ["203.0.113.55", "203.0.113.77", "203.0.113.134", "198.51.100.23", "198.51.100.71", "203.0.113.202", "203.0.113.41", "198.51.100.90"],
  domains: ["update-system-svc.com", "cdn-metricpulse.net", "docs-sync-io.com", "webcache-gate.net", "app-framework.dev", "portal-sync-cdn.com"],
  hashes: [
    "9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08",
    "8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92",
  ],
  emails: ["invoice@portal-sync-cdn.com", "security-alert@update-system-svc.com"],
};

interface Tpl {
  type: DetectionType;
  title: string;
  description: string;
  severity: Severity;
  tactic: string;
  technique: string;
  mitreId: string;
  source: string;
  userAccount?: string;
  assetPool: string[];
}

const isEndpoint = (id: string) => id.startsWith("end-");
const isServer = (id: string) => id.startsWith("srv-") || id.startsWith("app-") || id.startsWith("web-") || id.startsWith("svc-");
const isEdge = (id: string) => id.startsWith("fw-") || id.startsWith("lb-") || id.startsWith("vpn-") || id.startsWith("net-");
const isDb = (id: string) => id.startsWith("srv-db") || id.startsWith("rds-");

function pool(kind: "endpoint" | "server" | "edge" | "database" | "any", ids: string[]): string[] {
  return ids.filter((id) =>
    kind === "endpoint" ? isEndpoint(id)
    : kind === "server" ? isServer(id) || isEndpoint(id) || isDb(id)
    : kind === "edge" ? isEdge(id)
    : kind === "database" ? isDb(id) || isServer(id)
    : true,
  );
}

const TPL: Tpl[] = [
  { type: "suspicious-login", title: "Suspicious login to {asset} from unrecognized IP", description: "Successful interactive sign-in from an IP with no prior authentication history against this account or asset.", severity: "high", tactic: "Initial Access", technique: "Valid Accounts", mitreId: "T1078", source: "Identity Analytics", assetPool: ["idp-okta-01", "vpn-conc-01", "srv-gitlab-01", "jump-01"] },
  { type: "suspicious-login", title: "Login outside normal operating hours for {asset}", description: "Interactive login between 01:00–04:00 local time. Account typically authenticates during business hours.", severity: "medium", tactic: "Initial Access", technique: "Valid Accounts", mitreId: "T1078", source: "Identity Analytics", assetPool: ["idp-okta-01", "vpn-conc-01"] },
  { type: "impossible-travel", title: "Impossible travel for {user}: {a} → {b} in {m} minutes", description: "Same account authenticated from two geographic regions farther apart than physically possible within the observed time window.", severity: "high", tactic: "Initial Access", technique: "Valid Accounts", mitreId: "T1078", source: "Identity Analytics", assetPool: ["idp-okta-01", "vpn-conc-01"] },
  { type: "credential-abuse", title: "Credential stuffing burst against {asset}", description: "{n} failed authentication attempts from distributed source IPs in under 10 minutes, consistent with password-spray or stuffing tooling.", severity: "high", tactic: "Credential Access", technique: "Brute Force", mitreId: "T1110", source: "Auth Gateway", assetPool: ["vpn-conc-01", "idp-okta-01", "srv-gitlab-01"] },
  { type: "credential-abuse", title: "Pass-the-hash attempt on {asset}", description: "NTLM authentication using a hash replay pattern detected for account {user}. No password entry observed.", severity: "critical", tactic: "Credential Access", technique: "Pass the Hash", mitreId: "T1550.002", source: "EDR", assetPool: ["ad-01", "end-laptop-01", "end-desktop-01"] },
  { type: "privilege-escalation", title: "Privilege escalation attempt on {asset}", description: "Process attempted to enable SeDebugPrivilege or access SYSTEM-level tokens from a non-elevated context.", severity: "high", tactic: "Privilege Escalation", technique: "Access Token Manipulation", mitreId: "T1134", source: "EDR", assetPool: ["end-laptop-01", "end-desktop-01", "srv-db-01", "end-dev-01"] },
  { type: "privilege-escalation", title: "Suspicious UAC bypass indicators on {asset}", description: "Registry or COM hijacking pattern commonly used to silently elevate from standard to admin privileges.", severity: "high", tactic: "Privilege Escalation", technique: "Bypass User Account Control", mitreId: "T1548.002", source: "EDR", assetPool: ["end-laptop-01", "end-desktop-01", "end-laptop-03"] },
  { type: "suspicious-process", title: "PowerShell with encoded command on {asset}", description: "PowerShell executed with -EncodedCommand and AMSI bypass attempts. Script was obfuscated; review parent process chain.", severity: "high", tactic: "Execution", technique: "PowerShell", mitreId: "T1059.001", source: "EDR", assetPool: ["end-laptop-01", "end-laptop-03", "end-desktop-01", "srv-rdp-01"] },
  { type: "suspicious-process", title: "Rundll32 spawning from unusual parent on {asset}", description: "rundll32.exe executed from a non-standard path with parent process outside System32, matching known living-off-the-land patterns.", severity: "high", tactic: "Defense Evasion", technique: "System Binary Proxy Execution", mitreId: "T1218.011", source: "EDR", assetPool: ["end-laptop-01", "end-laptop-03", "end-desktop-01"] },
  { type: "suspicious-process", title: "LSASS memory access attempt on {asset}", description: "Process opened a handle to lsass.exe with PROCESS_VM_READ, consistent with credential dumping via Mimikatz-style tooling.", severity: "critical", tactic: "Credential Access", technique: "LSASS Memory", mitreId: "T1003.001", source: "EDR", assetPool: ["end-laptop-01", "end-desktop-01", "end-laptop-03", "end-dev-02"] },
  { type: "malware", title: "Malicious macro document delivered to {asset}", description: "Email attachment scored as malicious by sandbox: macro attempts to download a staged payload from {domain}.", severity: "high", tactic: "Initial Access", technique: "Spearphishing Attachment", mitreId: "T1566.001", source: "Mail Gateway", assetPool: ["end-laptop-01", "end-laptop-03", "end-exec-01"] },
  { type: "malware", title: "Trojan dropped to disk on {asset}", description: "File hash {hash} matched a known-bad signature family (Remcos RAT). Process was terminated and file quarantined by EDR.", severity: "critical", tactic: "Execution", technique: "User Execution", mitreId: "T1204.002", source: "EDR", assetPool: ["end-laptop-01", "end-laptop-03", "end-exec-01"] },
  { type: "malware", title: "Crypto-miner process detected on {asset}", description: "CPU utilization spike with outbound connections to mining pool infrastructure. Binary persisted via scheduled task.", severity: "medium", tactic: "Impact", technique: "Resource Hijacking", mitreId: "T1496", source: "EDR", assetPool: ["ci-teamcity-01", "k8s-node-01", "srv-print-01"] },
  { type: "port-scan", title: "Horizontal port scan from {ip} against {asset}", description: "TCP SYN sweep across 40+ ports from a single source, no legitimate service response patterns observed.", severity: "low", tactic: "Reconnaissance", technique: "Active Scanning", mitreId: "T1595.001", source: "Network IDS", assetPool: ["fw-edge-01", "lb-ns-01", "vpn-conc-01", "web-legacy-01"] },
  { type: "port-scan", title: "Service discovery scan against {asset}", description: "Repeated connections to uncommon ports consistent with automated service fingerprinting.", severity: "medium", tactic: "Reconnaissance", technique: "Network Service Discovery", mitreId: "T1046", source: "Network IDS", assetPool: ["fw-edge-01", "lb-ns-01", "web-legacy-01", "moveit-01"] },
  { type: "recon", title: "Directory enumeration against {asset}", description: "Rapid 404-heavy request pattern probing admin paths, .env files and backup archives.", severity: "medium", tactic: "Reconnaissance", technique: "Gather Victim Host Information", mitreId: "T1592", source: "WAF", assetPool: ["app-portal-01", "web-legacy-01", "app-api-01", "moveit-01"] },
  { type: "recon", title: "CVE exploitation attempt against {asset}", description: "WAF blocked request matching known exploit payload for CVE-2023-34362 against the file-transfer service.", severity: "high", tactic: "Initial Access", technique: "Exploit Public-Facing Application", mitreId: "T1190", source: "WAF", assetPool: ["moveit-01", "web-legacy-01", "app-portal-01"] },
  { type: "unauthorized-access", title: "Blocked admin access to {asset}", description: "Attempt to reach administrative interface from an IP outside the management allow-list was denied by policy.", severity: "medium", tactic: "Initial Access", technique: "Exploit Public-Facing Application", mitreId: "T1190", source: "Firewall Policy", assetPool: ["srv-mgmt-01", "idp-okta-01", "net-core-01"] },
  { type: "unauthorized-access", title: "New service account created on {asset}", description: "Account {user} created outside change management window. Creator identity not in the approved automation roster.", severity: "high", tactic: "Persistence", technique: "Create Account", mitreId: "T1136", source: "AD Audit", assetPool: ["ad-01", "moveit-01", "ci-teamcity-01"] },
  { type: "anomalous-traffic", title: "Outbound TLS to {domain} from {asset}", description: "Long-lived TLS session to a domain with poor reputation and no prior contact in this network segment.", severity: "high", tactic: "Command and Control", technique: "Web Protocols", mitreId: "T1071.001", source: "Network IDS", assetPool: ["moveit-01", "app-api-01", "srv-db-01", "end-laptop-01", "srv-rdp-01"] },
  { type: "anomalous-traffic", title: "Data transfer anomaly on {asset}", description: "Outbound volume 8× above 30-day baseline for this asset during non-business hours, primarily to a single destination.", severity: "critical", tactic: "Exfiltration", technique: "Exfiltration Over C2 Channel", mitreId: "T1041", source: "NetFlow Analytics", assetPool: ["moveit-01", "srv-db-01", "app-api-01", "svc-share-01"] },
  { type: "anomalous-traffic", title: "Unusual DNS queries from {asset}", description: "High-frequency DNS lookups for {domain}, including subdomains not present in public records — tunneling candidate.", severity: "medium", tactic: "Command and Control", technique: "DNS", mitreId: "T1071.004", source: "DNS Analytics", assetPool: ["end-laptop-01", "srv-rdp-01", "app-portal-01"] },
  { type: "data-exfiltration", title: "Bulk file staging on {asset}", description: "Large volumes of files moved into a single staging directory and archived, preceding an outbound transfer spike.", severity: "critical", tactic: "Collection", technique: "Archive Collected Data", mitreId: "T1560", source: "EDR", assetPool: ["moveit-01", "svc-share-01", "srv-db-01", "end-laptop-01"] },
  { type: "data-exfiltration", title: "Upload to file-sharing service from {asset}", description: "Large upload to a public web-disk service from an asset that has never previously contacted that destination.", severity: "high", tactic: "Exfiltration", technique: "Exfiltration to Web Service", mitreId: "T1567.002", source: "NetFlow Analytics", assetPool: ["moveit-01", "end-laptop-01", "srv-db-02"] },
  { type: "suspicious-login", title: "First-time service account usage on {asset}", description: "Service account {user} authenticated interactively for the first time — service accounts should never log in interactively.", severity: "high", tactic: "Persistence", technique: "Valid Accounts", mitreId: "T1078", source: "Identity Analytics", assetPool: ["srv-db-01", "moveit-01", "ci-teamcity-01", "ad-01"] },
];

interface ExplicitDetection extends Omit<Detection, "relatedDetectionIds"> {
  minutesAgo: number;
}

const EXPLICIT: ExplicitDetection[] = [
  {
    id: "DET-2026-0711", type: "recon", title: "CVE-2023-34362 exploitation attempts against moveit-01",
    description: "WAF and IDS observed SQL injection probes targeting the MOVEit Transfer web endpoint. Multiple payloads matched known post-exploitation signatures; requests originated from 203.0.113.55.",
    severity: "high", status: "triaged", timestamp: ago(47 * HOUR + 12 * MIN), source: "WAF · Network IDS",
    assetId: "moveit-01", mitreTactic: "Initial Access", mitreTechnique: "Exploit Public-Facing Application", mitreId: "T1190",
    confidence: 96, indicators: ["203.0.113.55"], incidentId: "INC-2026-014", minutesAgo: 47 * 60 + 12,
  },
  {
    id: "DET-2026-0715", type: "suspicious-process", title: "Rundll32 spawned from MOVEit web root on moveit-01",
    description: "rundll32.exe executed with parent in the MOVEit web application directory — a known post-exploitation pattern. Child process subsequently made outbound connections.",
    severity: "critical", status: "investigating", timestamp: ago(46 * HOUR + 3 * MIN), source: "EDR",
    assetId: "moveit-01", mitreTactic: "Defense Evasion", mitreTechnique: "System Binary Proxy Execution", mitreId: "T1218.011",
    confidence: 93, indicators: ["9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08"], incidentId: "INC-2026-014", minutesAgo: 46 * 60 + 3,
  },
  {
    id: "DET-2026-0719", type: "anomalous-traffic", title: "Outbound TLS to update-system-svc.com from moveit-01",
    description: "Persistent encrypted session to a domain newly registered 14 days prior, with no prior contact from this segment. Domain is documented in current threat intelligence as C2 infrastructure.",
    severity: "critical", status: "investigating", timestamp: ago(45 * HOUR + 40 * MIN), source: "Network IDS · Threat Intel",
    assetId: "moveit-01", mitreTactic: "Command and Control", mitreTechnique: "Web Protocols", mitreId: "T1071.001",
    confidence: 97, indicators: ["update-system-svc.com", "203.0.113.55"], incidentId: "INC-2026-014", minutesAgo: 45 * 60 + 40,
  },
  {
    id: "DET-2026-0726", type: "data-exfiltration", title: "Bulk file staging on moveit-01",
    description: "EDR observed thousands of files aggregated into a staging directory and archived over 90 minutes. Matches collection-and-staging behavior ahead of exfiltration.",
    severity: "critical", status: "investigating", timestamp: ago(42 * HOUR + 8 * MIN), source: "EDR",
    assetId: "moveit-01", mitreTactic: "Collection", mitreTechnique: "Archive Collected Data", mitreId: "T1560",
    confidence: 95, indicators: [], incidentId: "INC-2026-014", minutesAgo: 42 * 60 + 8,
  },
  {
    id: "DET-2026-0731", type: "anomalous-traffic", title: "Data transfer anomaly from moveit-01",
    description: "Outbound volume 11× above 30-day baseline to a single external destination (203.0.113.55:443) between 02:10–03:05 UTC.",
    severity: "critical", status: "investigating", timestamp: ago(41 * HOUR + 30 * MIN), source: "NetFlow Analytics",
    assetId: "moveit-01", mitreTactic: "Exfiltration", mitreTechnique: "Exfiltration Over C2 Channel", mitreId: "T1041",
    confidence: 94, indicators: ["203.0.113.55"], incidentId: "INC-2026-014", minutesAgo: 41 * 60 + 30,
  },
  {
    id: "DET-2026-0738", type: "suspicious-login", title: "Impossible travel for s.bauer: Seoul → Frankfurt in 42 minutes",
    description: "Account authenticated via GlobalProtect from Seoul, then from Frankfurt 42 minutes later. Flagship alert for credential theft on the VPN estate.",
    severity: "high", status: "triaged", timestamp: ago(28 * HOUR + 50 * MIN), source: "Identity Analytics",
    assetId: "vpn-conc-01", mitreTactic: "Initial Access", mitreTechnique: "Valid Accounts", mitreId: "T1078",
    confidence: 98, indicators: ["198.51.100.23"], userAccount: "s.bauer", incidentId: "INC-2026-015", minutesAgo: 28 * 60 + 50,
  },
  {
    id: "DET-2026-0741", type: "credential-abuse", title: "Credential stuffing burst against GlobalProtect portal",
    description: "1,240 failed authentication attempts from 38 distinct source IPs in 9 minutes against vpn-conc-01. No successful authentication during the burst.",
    severity: "high", status: "triaged", timestamp: ago(28 * HOUR + 21 * MIN), source: "Auth Gateway",
    assetId: "vpn-conc-01", mitreTactic: "Credential Access", mitreTechnique: "Brute Force", mitreId: "T1110",
    confidence: 91, indicators: ["198.51.100.23", "203.0.113.134"], incidentId: "INC-2026-015", minutesAgo: 28 * 60 + 21,
  },
  {
    id: "DET-2026-0752", type: "malware", title: "Malicious macro document delivered to Finance",
    description: "Mail gateway quarantined 'Invoice_Aug2026.docm' containing a macro that invokes PowerShell with a base64 payload. Sandbox verdict: malicious (Remcos RAT).",
    severity: "high", status: "resolved", timestamp: ago(20 * HOUR + 4 * MIN), source: "Mail Gateway",
    assetId: "end-laptop-01", mitreTactic: "Initial Access", mitreTechnique: "Spearphishing Attachment", mitreId: "T1566.001",
    confidence: 97, indicators: ["invoice@portal-sync-cdn.com"], userAccount: "j.reyes", incidentId: "INC-2026-016", minutesAgo: 20 * 60 + 4,
  },
  {
    id: "DET-2026-0756", type: "suspicious-process", title: "PowerShell with encoded command on end-laptop-01",
    description: "PowerShell launched from Word with -EncodedCommand. EDR blocked execution via policy; script hash recorded and flagged.",
    severity: "high", status: "resolved", timestamp: ago(19 * HOUR + 47 * MIN), source: "EDR",
    assetId: "end-laptop-01", mitreTactic: "Execution", mitreTechnique: "PowerShell", mitreId: "T1059.001",
    confidence: 92, indicators: ["8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92"], userAccount: "j.reyes", incidentId: "INC-2026-016", minutesAgo: 19 * 60 + 47,
  },
  {
    id: "DET-2026-0761", type: "anomalous-traffic", title: "C2 beaconing pattern from srv-rdp-01",
    description: "Periodic 60-second beacon intervals to webcache-gate.net over TLS, beginning 90 minutes after an interactive login from an unrecognized host.",
    severity: "high", status: "investigating", timestamp: ago(16 * HOUR + 12 * MIN), source: "Network IDS",
    assetId: "srv-rdp-01", mitreTactic: "Command and Control", mitreTechnique: "Web Protocols", mitreId: "T1071.001",
    confidence: 96, indicators: ["webcache-gate.net", "203.0.113.202"], incidentId: "INC-2026-017", minutesAgo: 16 * 60 + 12,
  },
  {
    id: "DET-2026-0763", type: "privilege-escalation", title: "UAC bypass indicators on srv-rdp-01",
    description: "COM hijack registry modification consistent with a UAC bypass technique observed immediately before C2 beaconing began.",
    severity: "critical", status: "investigating", timestamp: ago(15 * HOUR + 58 * MIN), source: "EDR",
    assetId: "srv-rdp-01", mitreTactic: "Privilege Escalation", mitreTechnique: "Bypass User Account Control", mitreId: "T1548.002",
    confidence: 89, indicators: [], incidentId: "INC-2026-017", minutesAgo: 15 * 60 + 58,
  },
  {
    id: "DET-2026-0770", type: "suspicious-process", title: "Crypto-miner process on ci-teamcity-01",
    description: "Unapproved process using sustained 400% CPU with connections to mining pool endpoints. Container isolated and agent re-imaged.",
    severity: "medium", status: "investigating", timestamp: ago(5 * HOUR + 33 * MIN), source: "EDR",
    assetId: "ci-teamcity-01", mitreTactic: "Impact", mitreTechnique: "Resource Hijacking", mitreId: "T1496",
    confidence: 88, indicators: [], incidentId: "INC-2026-018", minutesAgo: 5 * 60 + 33,
  },
  {
    id: "DET-2026-0776", type: "recon", title: "Horizontal port scan from 203.0.113.77",
    description: "SYN sweep across 120+ hosts in the 10.10.0.0/16 range. Source IP previously associated with C2 scanning infrastructure. Blocked at edge.",
    severity: "medium", status: "resolved", timestamp: ago(3 * HOUR + 6 * MIN), source: "Network IDS",
    assetId: "fw-edge-01", mitreTactic: "Reconnaissance", mitreTechnique: "Active Scanning", mitreId: "T1595.001",
    confidence: 90, indicators: ["203.0.113.77"], minutesAgo: 3 * 60 + 6,
  },
  {
    id: "DET-2026-0782", type: "suspicious-login", title: "Blocked admin login to srv-mgmt-01",
    description: "Attempt to reach FortiManager admin console from an IP outside the management allow-list. Denied by policy; repeated 14 times.",
    severity: "medium", status: "triaged", timestamp: ago(2 * HOUR + 41 * MIN), source: "Firewall Policy",
    assetId: "srv-mgmt-01", mitreTactic: "Initial Access", mitreTechnique: "Exploit Public-Facing Application", mitreId: "T1190",
    confidence: 84, indicators: ["198.51.100.71"], minutesAgo: 2 * 60 + 41,
  },
];

export function generateDetections(assetIds: string[]): Detection[] {
  const rng = mulberry32(0xD37EC7);
  const out: Detection[] = EXPLICIT.map(({ minutesAgo, ...d }) => ({ ...d, relatedDetectionIds: [] }));

  let seq = 800;
  const now = Date.now();
  const total = 96;
  for (let i = 0; i < total; i++) {
    const t = pick(rng, TPL);
    const assets = pool(t.type === "impossible-travel" || t.type === "suspicious-login" || t.type === "credential-abuse" ? "any" : "any", assetIds);
    if (!assets.length) continue;
    const assetId = pick(rng, assets);
    const minutesAgo = Math.round(Math.pow(rng(), 1.6) * 7 * 24 * 60);
    const status: DetectionStatus =
      minutesAgo < 180 ? (chance(rng, 0.7) ? "new" : "triaged")
      : minutesAgo < 24 * 60 ? pick(rng, ["triaged", "triaged", "investigating", "new"] as const)
      : pick(rng, ["investigating", "investigating", "resolved", "resolved", "false-positive", "triaged"] as const);

    const userAccount = t.userAccount ?? (chance(rng, 0.4) ? pick(rng, USERS) : undefined);
    const confidence = int(rng, 62, 98);
    const ip = pick(rng, IOC_POOL.ips);
    const domain = pick(rng, IOC_POOL.domains);
    const hash = pick(rng, IOC_POOL.hashes);
    const n = pick(rng, [340, 640, 1_240, 2_800, 4_100]);
    const [a, b] = pickMany(rng, ["Seoul", "Frankfurt", "São Paulo", "Singapore", "New York", "London", "Tokyo"], 2);
    const m = pick(rng, [11, 24, 42, 7, 33]);

    const title = t.title
      .replaceAll("{asset}", assetId.toUpperCase())
      .replaceAll("{user}", userAccount ?? "unknown")
      .replaceAll("{a}", a)
      .replaceAll("{b}", b)
      .replaceAll("{m}", String(m))
      .replaceAll("{n}", String(n))
      .replaceAll("{ip}", ip)
      .replaceAll("{domain}", domain)
      .replaceAll("{hash}", hash.slice(0, 16) + "…");
    const description = t.description
      .replaceAll("{asset}", assetId.toUpperCase())
      .replaceAll("{user}", userAccount ?? "unknown")
      .replaceAll("{n}", String(n))
      .replaceAll("{ip}", ip)
      .replaceAll("{domain}", domain)
      .replaceAll("{hash}", hash.slice(0, 16) + "…");

    const indicators = chance(rng, 0.55) ? [chance(rng, 0.5) ? ip : chance(rng, 0.5) ? domain : hash] : [];

    out.push({
      id: `DET-2026-${seq++}`,
      type: t.type,
      title,
      description,
      severity: t.severity,
      status,
      timestamp: isoAt(minutesAgo * MIN + int(rng, 0, 40) * MIN),
      source: t.source,
      assetId,
      mitreTactic: t.tactic,
      mitreTechnique: t.technique,
      mitreId: t.mitreId,
      confidence,
      indicators,
      relatedDetectionIds: [],
      userAccount,
    });
  }

  // link small clusters (same asset, close in time)
  const sorted = [...out].sort((x, y) => y.timestamp.localeCompare(x.timestamp));
  for (let i = 0; i < sorted.length; i++) {
    const a = sorted[i];
    const cluster = sorted.slice(i + 1).filter(
      (b) => b.assetId === a.assetId && Math.abs(new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()) < 4 * HOUR,
    );
    if (cluster.length) a.relatedDetectionIds = cluster.slice(0, 3).map((c) => c.id);
  }

  // attach detections to assets
  for (const d of out) {
    // handled by caller via assetId lookup
  }
  void now;
  return out;
}
