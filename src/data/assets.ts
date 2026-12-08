import type {
  Asset,
  AssetCategory,
  AssetCriticality,
  AssetStatus,
  Environment,
  Exposure,
} from "@/types";
import { mulberry32, pick, int, chance } from "@/lib/rng";
import { ago, DAY } from "@/lib/time";

interface AssetTemplate {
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
  status?: AssetStatus;
  exposure?: Exposure;
  firstSeenDaysAgo?: number;
  services?: { name: string; port: number; protocol?: "tcp" | "udp"; exposed?: boolean; version?: string }[];
}

const TEMPLATES: AssetTemplate[] = [
  // ── Edge & network ──────────────────────────────────────────────
  { id: "fw-edge-01", name: "Edge Firewall 01", hostname: "fw-edge-01.corp", ip: "203.0.113.10", category: "network", os: "PAN-OS 10.2.3", criticality: "high", owner: "Network Ops", region: "us-east-1", environment: "production", tags: ["edge", "palo-alto", "gateway"], exposure: "internet", firstSeenDaysAgo: 1450, services: [{ name: "GlobalProtect", port: 443, exposed: true }, { name: "web-mgmt", port: 443, exposed: false }] },
  { id: "fw-edge-02", name: "Edge Firewall 02", hostname: "fw-edge-02.corp", ip: "203.0.113.11", category: "network", os: "PAN-OS 10.2.3", criticality: "high", owner: "Network Ops", region: "us-east-1", environment: "production", tags: ["edge", "palo-alto", "gateway"], exposure: "internet", firstSeenDaysAgo: 1450, services: [{ name: "GlobalProtect", port: 443, exposed: true }, { name: "web-mgmt", port: 443, exposed: false }] },
  { id: "lb-ns-01", name: "NetScaler ADC 01", hostname: "lb-ns-01.corp", ip: "198.51.100.5", category: "network", os: "NetScaler 13.1-48.47", criticality: "high", owner: "Network Ops", region: "us-east-1", environment: "production", tags: ["edge", "load-balancer"], exposure: "internet", firstSeenDaysAgo: 1900, services: [{ name: "https-lb", port: 443, exposed: true, version: "13.1-48.47" }] },
  { id: "lb-ns-02", name: "NetScaler ADC 02", hostname: "lb-ns-02.corp", ip: "198.51.100.6", category: "network", os: "NetScaler 13.1-48.47", criticality: "high", owner: "Network Ops", region: "us-east-1", environment: "production", tags: ["edge", "load-balancer"], exposure: "internet", firstSeenDaysAgo: 1900, services: [{ name: "https-lb", port: 443, exposed: true, version: "13.1-48.47" }] },
  { id: "net-core-01", name: "Core Switch 01", hostname: "net-core-01.corp", ip: "10.0.0.1", category: "network", os: "Cisco IOS XE 17.9.1", criticality: "crown-jewel", owner: "Network Ops", region: "us-east-1", environment: "production", tags: ["core", "cisco"], exposure: "internal", firstSeenDaysAgo: 2100, services: [{ name: "web-ui", port: 443, exposed: false }, { name: "snmp", port: 161, protocol: "udp", exposed: false }] },
  { id: "net-core-02", name: "Core Switch 02", hostname: "net-core-02.corp", ip: "10.0.0.2", category: "network", os: "Cisco IOS XE 17.9.1", criticality: "crown-jewel", owner: "Network Ops", region: "us-east-1", environment: "production", tags: ["core", "cisco"], exposure: "internal", firstSeenDaysAgo: 2100, services: [{ name: "web-ui", port: 443, exposed: false }, { name: "snmp", port: 161, protocol: "udp", exposed: false }] },
  { id: "net-sw-01", name: "Distribution Switch — DC A", hostname: "net-sw-dca-01.corp", ip: "10.0.4.1", category: "network", os: "Juniper EX4550 20.4R3", criticality: "high", owner: "Network Ops", region: "us-east-1", environment: "production", tags: ["distribution", "juniper"], exposure: "internal", firstSeenDaysAgo: 1800, services: [{ name: "web-mgmt", port: 443, exposed: false }, { name: "snmp", port: 161, protocol: "udp", exposed: false }] },
  { id: "vpn-conc-01", name: "VPN Concentrator", hostname: "vpn-conc-01.corp", ip: "198.51.100.9", category: "network", os: "FortiOS 7.2.5", criticality: "high", owner: "Network Ops", region: "us-east-1", environment: "production", tags: ["edge", "vpn"], exposure: "internet", firstSeenDaysAgo: 1600, services: [{ name: "ssl-vpn", port: 443, exposed: true }, { name: "ipsec", port: 500, protocol: "udp", exposed: true }] },
  { id: "wifi-con-01", name: "Wireless Controller", hostname: "wifi-con-01.corp", ip: "10.0.8.2", category: "network", os: "Aerohive 10.2r2", criticality: "medium", owner: "Network Ops", region: "us-east-1", environment: "production", tags: ["wireless"], exposure: "internal", firstSeenDaysAgo: 1200, services: [{ name: "web-mgmt", port: 443, exposed: false }] },

  // ── Core servers ────────────────────────────────────────────────
  { id: "app-portal-01", name: "Customer Portal", hostname: "app-portal-01.corp", ip: "10.10.1.10", category: "server", os: "RHEL 9.2", criticality: "crown-jewel", owner: "Platform Eng", region: "us-east-1", environment: "production", tags: ["web", "java", "internet-facing"], exposure: "internet", firstSeenDaysAgo: 950, services: [{ name: "https", port: 443, exposed: true }, { name: "ssh", port: 22, exposed: false }, { name: "jmx", port: 9010, exposed: false }] },
  { id: "app-api-01", name: "API Gateway Service", hostname: "app-api-01.corp", ip: "10.10.1.11", category: "server", os: "RHEL 9.2", criticality: "crown-jewel", owner: "Platform Eng", region: "us-east-1", environment: "production", tags: ["api", "java", "internet-facing"], exposure: "internet", firstSeenDaysAgo: 940, services: [{ name: "https", port: 443, exposed: true }, { name: "ssh", port: 22, exposed: false }] },
  { id: "web-legacy-01", name: "Legacy Web App", hostname: "web-legacy-01.corp", ip: "10.10.1.15", category: "server", os: "Windows Server 2019", criticality: "medium", owner: "Platform Eng", region: "us-east-1", environment: "production", tags: ["web", "php", "legacy"], exposure: "internet", firstSeenDaysAgo: 2100, services: [{ name: "https", port: 443, exposed: true }, { name: "rdp", port: 3389, exposed: false }] },
  { id: "srv-db-01", name: "Primary Database", hostname: "srv-db-01.corp", ip: "10.10.2.10", category: "database", os: "Ubuntu 22.04 LTS", criticality: "crown-jewel", owner: "Data Eng", region: "us-east-1", environment: "production", tags: ["database", "postgres", "core"], exposure: "internal", firstSeenDaysAgo: 1500, services: [{ name: "postgres", port: 5432, exposed: false, version: "14.9" }, { name: "ssh", port: 22, exposed: false }] },
  { id: "srv-db-02", name: "Replica Database", hostname: "srv-db-02.corp", ip: "10.10.2.11", category: "database", os: "Ubuntu 22.04 LTS", criticality: "high", owner: "Data Eng", region: "us-east-2", environment: "production", tags: ["database", "postgres", "replica"], exposure: "internal", firstSeenDaysAgo: 1490, services: [{ name: "postgres", port: 5432, exposed: false, version: "14.9" }, { name: "ssh", port: 22, exposed: false }] },
  { id: "srv-backup-01", name: "Backup Repository", hostname: "srv-backup-01.corp", ip: "10.10.2.20", category: "server", os: "Debian 12", criticality: "high", owner: "Data Eng", region: "us-east-1", environment: "production", tags: ["backup", "immutable"], exposure: "internal", firstSeenDaysAgo: 800, services: [{ name: "ssh", port: 22, exposed: false }, { name: "veeam", port: 9392, exposed: false }] },
  { id: "srv-gitlab-01", name: "GitLab", hostname: "srv-gitlab-01.corp", ip: "10.10.3.5", category: "server", os: "Ubuntu 22.04 LTS", criticality: "high", owner: "Platform Eng", region: "us-east-1", environment: "production", tags: ["devops", "source-control"], exposure: "internal", firstSeenDaysAgo: 1100, services: [{ name: "https", port: 443, exposed: false }, { name: "ssh", port: 22, exposed: false }] },
  { id: "srv-mgmt-01", name: "Network Management", hostname: "srv-mgmt-01.corp", ip: "10.0.9.10", category: "server", os: "FortiManager 7.2.1", criticality: "high", owner: "Network Ops", region: "us-east-1", environment: "production", tags: ["management", "fortinet"], exposure: "internal", firstSeenDaysAgo: 600, services: [{ name: "https", port: 443, exposed: false }] },
  { id: "srv-print-01", name: "Print Server", hostname: "srv-print-01.corp", ip: "10.10.4.2", category: "server", os: "Windows Server 2022", criticality: "low", owner: "IT Ops", region: "us-east-1", environment: "production", tags: ["print", "papercut"], exposure: "internal", firstSeenDaysAgo: 500, services: [{ name: "papercut", port: 9191, exposed: false }, { name: "smb", port: 445, exposed: false }] },
  { id: "srv-rdp-01", name: "Remote Access Host", hostname: "srv-rdp-01.corp", ip: "198.51.100.14", category: "server", os: "Windows Server 2019", criticality: "medium", owner: "IT Ops", region: "us-east-1", environment: "production", tags: ["remote-access", "screenconnect"], exposure: "internet", firstSeenDaysAgo: 700, services: [{ name: "screenconnect", port: 8040, exposed: true }, { name: "rdp", port: 3389, exposed: false }] },
  { id: "moveit-01", name: "MOVEit Transfer Node", hostname: "moveit-01.corp", ip: "10.10.1.30", category: "server", os: "Windows Server 2019", criticality: "high", owner: "Data Eng", region: "us-east-1", environment: "production", tags: ["file-transfer", "internet-facing", "mft"], exposure: "internet", firstSeenDaysAgo: 640, services: [{ name: "moveit-https", port: 443, exposed: true, version: "2022.0.4" }, { name: "sftp", port: 22, exposed: true }] },
  { id: "ci-teamcity-01", name: "TeamCity CI", hostname: "ci-teamcity-01.corp", ip: "10.10.3.8", category: "server", os: "Windows Server 2019", criticality: "high", owner: "Platform Eng", region: "us-east-1", environment: "production", tags: ["ci", "build"], exposure: "internal", firstSeenDaysAgo: 900, services: [{ name: "https", port: 8111, exposed: false, version: "2022.10" }] },
  { id: "mail-relay-01", name: "Mail Relay", hostname: "mail-relay-01.corp", ip: "198.51.100.20", category: "server", os: "Debian 11", criticality: "medium", owner: "IT Ops", region: "us-east-1", environment: "production", tags: ["mail", "edge"], exposure: "internet", firstSeenDaysAgo: 1300, services: [{ name: "smtp", port: 25, exposed: true, version: "Exim 4.95" }, { name: "smtps", port: 465, exposed: true }] },

  // ── Containers & cloud ──────────────────────────────────────────
  { id: "k8s-node-01", name: "K8s Worker — Pool A", hostname: "k8s-node-a1.corp", ip: "10.10.5.11", category: "container", os: "Container-Optimized OS 113", criticality: "high", owner: "Platform Eng", region: "us-east-1", environment: "production", tags: ["kubernetes", "worker"], exposure: "internal", firstSeenDaysAgo: 420, services: [{ name: "kubelet", port: 10250, exposed: false }, { name: "containerd", port: 0, exposed: false }] },
  { id: "k8s-node-02", name: "K8s Worker — Pool B", hostname: "k8s-node-b1.corp", ip: "10.10.5.12", category: "container", os: "Container-Optimized OS 113", criticality: "high", owner: "Platform Eng", region: "us-east-2", environment: "production", tags: ["kubernetes", "worker"], exposure: "internal", firstSeenDaysAgo: 420, services: [{ name: "kubelet", port: 10250, exposed: false }, { name: "containerd", port: 0, exposed: false }] },
  { id: "k8s-cp-01", name: "K8s Control Plane", hostname: "k8s-cp-01.corp", ip: "10.10.5.3", category: "container", os: "Container-Optimized OS 113", criticality: "crown-jewel", owner: "Platform Eng", region: "us-east-1", environment: "production", tags: ["kubernetes", "control-plane"], exposure: "internal", firstSeenDaysAgo: 430, services: [{ name: "kube-apiserver", port: 6443, exposed: false }, { name: "etcd", port: 2379, exposed: false }] },
  { id: "reg-containers-01", name: "Container Registry", hostname: "reg-containers-01.corp", ip: "10.10.5.20", category: "container", os: "Harbor 2.8", criticality: "high", owner: "Platform Eng", region: "us-east-1", environment: "production", tags: ["registry", "supply-chain"], exposure: "internal", firstSeenDaysAgo: 380, services: [{ name: "harbor", port: 443, exposed: false }] },
  { id: "s3-datalake-01", name: "Data Lake Storage", hostname: "s3-datalake-01", ip: "—", category: "cloud", os: "AWS S3", criticality: "crown-jewel", owner: "Data Eng", region: "us-east-1", environment: "production", tags: ["aws", "storage", "crown-jewel"], exposure: "internal", firstSeenDaysAgo: 1000, services: [{ name: "s3-api", port: 443, exposed: false }] },
  { id: "lambda-etl-01", name: "ETL Pipeline Function", hostname: "lambda-etl-01", ip: "—", category: "cloud", os: "AWS Lambda", criticality: "medium", owner: "Data Eng", region: "us-east-1", environment: "production", tags: ["aws", "serverless"], exposure: "internal", firstSeenDaysAgo: 700, services: [{ name: "lambda-runtime", port: 443, exposed: false }] },
  { id: "rds-aurora-01", name: "Aurora Analytics Cluster", hostname: "rds-aurora-01", ip: "10.10.6.30", category: "database", os: "Aurora MySQL 8.0", criticality: "high", owner: "Data Eng", region: "us-east-1", environment: "production", tags: ["aws", "database", "analytics"], exposure: "internal", firstSeenDaysAgo: 820, services: [{ name: "mysql", port: 3306, exposed: false }] },
  { id: "kafka-stream-01", name: "Event Stream Cluster", hostname: "kafka-stream-01.corp", ip: "10.10.6.10", category: "container", os: "Kafka 3.6", criticality: "high", owner: "Data Eng", region: "us-east-1", environment: "production", tags: ["streaming", "kafka"], exposure: "internal", firstSeenDaysAgo: 500, services: [{ name: "kafka", port: 9092, exposed: false }, { name: "broker-ssl", port: 9093, exposed: false }] },

  // ── Services / identity ─────────────────────────────────────────
  { id: "idp-okta-01", name: "Identity Provider", hostname: "idp-okta-01.corp", ip: "10.0.20.5", category: "service", os: "Okta Identity Engine", criticality: "crown-jewel", owner: "Security", region: "us-east-1", environment: "production", tags: ["identity", "sso", "crown-jewel"], exposure: "internal", firstSeenDaysAgo: 1100, services: [{ name: "sso", port: 443, exposed: false }, { name: "ldap", port: 389, exposed: false }] },
  { id: "ad-01", name: "Active Directory DC", hostname: "ad-01.corp", ip: "10.0.20.10", category: "service", os: "Windows Server 2022", criticality: "crown-jewel", owner: "IT Ops", region: "us-east-1", environment: "production", tags: ["identity", "windows", "crown-jewel"], exposure: "internal", firstSeenDaysAgo: 1700, services: [{ name: "ldap", port: 389, exposed: false }, { name: "ldaps", port: 636, exposed: false }, { name: "kerberos", port: 88, protocol: "udp", exposed: false }] },
  { id: "svc-share-01", name: "File Share Cluster", hostname: "svc-share-01.corp", ip: "10.0.21.5", category: "service", os: "Windows Server 2022", criticality: "medium", owner: "IT Ops", region: "us-east-1", environment: "production", tags: ["fileshare", "smb"], exposure: "internal", firstSeenDaysAgo: 1400, services: [{ name: "smb", port: 445, exposed: false }, { name: "smb", port: 445, exposed: false }] },
  { id: "svc-search-01", name: "Search Service", hostname: "svc-search-01.corp", ip: "10.10.7.5", category: "server", os: "Elasticsearch 8.6", criticality: "medium", owner: "Platform Eng", region: "us-east-1", environment: "production", tags: ["search", "elastic"], exposure: "internal", firstSeenDaysAgo: 620, services: [{ name: "https", port: 9200, exposed: false }, { name: "ssh", port: 22, exposed: false }] },
  { id: "svc-mq-01", name: "Message Broker", hostname: "svc-mq-01.corp", ip: "10.10.7.10", category: "service", os: "ActiveMQ 5.15.15", criticality: "medium", owner: "Platform Eng", region: "us-east-1", environment: "production", tags: ["messaging", "activemq"], exposure: "internal", firstSeenDaysAgo: 550, services: [{ name: "openwire", port: 61616, exposed: false }, { name: "stomp", port: 61613, exposed: false }] },
  { id: "svc-payments-01", name: "Payments Service", hostname: "svc-payments-01.corp", ip: "10.10.8.5", category: "server", os: "RHEL 9.1", criticality: "crown-jewel", owner: "Finance", region: "us-east-1", environment: "production", tags: ["payments", "pci", "crown-jewel"], exposure: "internal", firstSeenDaysAgo: 760, services: [{ name: "https", port: 443, exposed: false }, { name: "ssh", port: 22, exposed: false }] },
  { id: "vault-01", name: "Secrets Vault", hostname: "vault-01.corp", ip: "10.0.22.5", category: "service", os: "HashiCorp Vault 1.15", criticality: "crown-jewel", owner: "Security", region: "us-east-1", environment: "production", tags: ["secrets", "crown-jewel"], exposure: "internal", firstSeenDaysAgo: 900, services: [{ name: "vault-api", port: 8200, exposed: false }] },
  { id: "mon-stack-01", name: "Monitoring Stack", hostname: "mon-stack-01.corp", ip: "10.0.23.5", category: "service", os: "Grafana 10.1", criticality: "low", owner: "SRE", region: "us-east-1", environment: "production", tags: ["observability"], exposure: "internal", firstSeenDaysAgo: 680, services: [{ name: "grafana", port: 3000, exposed: false }, { name: "prometheus", port: 9090, exposed: false }] },
  { id: "jump-01", name: "Jump Host", hostname: "jump-01.corp", ip: "10.0.24.5", category: "server", os: "Ubuntu 22.04 LTS", criticality: "high", owner: "Security", region: "us-east-1", environment: "production", tags: ["bastion", "access"], exposure: "internal", firstSeenDaysAgo: 850, services: [{ name: "ssh", port: 22, exposed: false }] },

  // ── Endpoints ───────────────────────────────────────────────────
  { id: "end-exec-01", name: "Laptop — CEO", hostname: "laptop-vp-corp-01", ip: "10.20.1.4", category: "endpoint", os: "Windows 11 23H2", criticality: "crown-jewel", owner: "Executive", region: "us-east-1", environment: "production", tags: ["executive", "windows"], exposure: "internal", firstSeenDaysAgo: 620, services: [{ name: "rdp", port: 3389, exposed: false }, { name: "smb", port: 445, exposed: false }] },
  { id: "end-laptop-01", name: "Laptop — Finance 01", hostname: "laptop-fin-01", ip: "10.20.2.11", category: "endpoint", os: "Windows 11 23H2", criticality: "high", owner: "Finance", region: "us-east-1", environment: "production", tags: ["finance", "windows"], exposure: "internal", firstSeenDaysAgo: 540, services: [{ name: "rdp", port: 3389, exposed: false }, { name: "smb", port: 445, exposed: false }] },
  { id: "end-laptop-02", name: "Laptop — Ops 02", hostname: "laptop-ops-02", ip: "10.20.2.12", category: "endpoint", os: "macOS 14.4", criticality: "medium", owner: "IT Ops", region: "us-east-1", environment: "production", tags: ["macos"], exposure: "internal", firstSeenDaysAgo: 400, services: [{ name: "ssh", port: 22, exposed: false }] },
  { id: "end-laptop-03", name: "Laptop — Sales 03", hostname: "laptop-sales-03", ip: "10.20.2.13", category: "endpoint", os: "Windows 11 23H2", criticality: "medium", owner: "Sales", region: "us-west-2", environment: "production", tags: ["sales", "windows"], exposure: "internal", firstSeenDaysAgo: 380, services: [{ name: "rdp", port: 3389, exposed: false }] },
  { id: "end-laptop-04", name: "Laptop — Marketing 04", hostname: "laptop-mkt-04", ip: "10.20.2.14", category: "endpoint", os: "macOS 14.4", criticality: "low", owner: "Marketing", region: "us-east-1", environment: "production", tags: ["macos"], exposure: "internal", firstSeenDaysAgo: 350, services: [{ name: "ssh", port: 22, exposed: false }] },
  { id: "end-desktop-01", name: "Workstation — Finance Desk", hostname: "desk-fin-01", ip: "10.20.3.5", category: "endpoint", os: "Windows 11 23H2", criticality: "medium", owner: "Finance", region: "us-east-1", environment: "production", tags: ["desktop", "windows"], exposure: "internal", firstSeenDaysAgo: 700, services: [{ name: "rdp", port: 3389, exposed: false }, { name: "smb", port: 445, exposed: false }] },
  { id: "end-dev-01", name: "Workstation — Dev 01", hostname: "desk-dev-01", ip: "10.20.3.8", category: "endpoint", os: "Ubuntu 22.04 LTS", criticality: "medium", owner: "Engineering", region: "us-east-1", environment: "production", tags: ["developer", "linux"], exposure: "internal", firstSeenDaysAgo: 480, services: [{ name: "ssh", port: 22, exposed: false }] },
  { id: "end-dev-02", name: "Workstation — Dev 02", hostname: "desk-dev-02", ip: "10.20.3.9", category: "endpoint", os: "Windows 11 23H2", criticality: "medium", owner: "Engineering", region: "us-east-1", environment: "production", tags: ["developer", "windows"], exposure: "internal", firstSeenDaysAgo: 460, services: [{ name: "rdp", port: 3389, exposed: false }] },
  { id: "end-pos-01", name: "POS Terminal — HQ Lobby", hostname: "pos-hq-01", ip: "10.20.5.3", category: "endpoint", os: "Windows 10 IoT", criticality: "high", owner: "Finance", region: "us-east-1", environment: "production", tags: ["pos", "pci"], exposure: "internal", firstSeenDaysAgo: 880, services: [{ name: "rdp", port: 3389, exposed: false }] },
];

export function generateAssets(): Asset[] {
  const rng = mulberry32(0x5EED_2026);
  return TEMPLATES.map((t) => {
    const statusRoll = rng();
    const status: AssetStatus =
      t.status ?? (statusRoll < 0.9 ? "online" : statusRoll < 0.95 ? "degraded" : chance(rng, 0.5) ? "offline" : "unknown");
    const exposure: Exposure = t.exposure ?? pick(rng, ["internal", "internal", "isolated"] as const);
    const criticality = t.criticality;

    const software = defaultSoftware(t.category, t.os, rng);
    const complianceFrameworks =
      t.category === "endpoint"
        ? [{ framework: "NIST 800-53", score: 0 }]
        : t.category === "network"
          ? [{ framework: "CIS Benchmarks", score: 0 }]
          : [
              { framework: t.category === "database" || t.id === "svc-payments-01" || t.id === "end-pos-01" ? "PCI DSS 4.0" : "SOC 2 Type II", score: 0 },
              { framework: "ISO 27001", score: 0 },
            ];
    const compliance = complianceFrameworks.map((c) => ({
      ...c,
      score: Math.min(98, Math.max(58, Math.round(86 + (rng() - 0.5) * 26) + (status === "degraded" ? -14 : 0))),
    }));

    const lastSeen =
      status === "offline"
        ? ago(int(rng, 3, 30) * DAY)
        : status === "unknown"
          ? ago(int(rng, 1, 14) * DAY)
          : ago(int(rng, 1, 18) * 60_000);

    const services: Asset["services"] = (t.services ?? []).map((s) => ({
      name: s.name,
      port: s.port,
      protocol: s.protocol ?? (s.port === 161 || s.port === 500 || s.port === 88 || s.port === 1194 ? "udp" : "tcp"),
      exposed: s.exposed ?? false,
      version: s.version,
    }));

    return {
      id: t.id,
      name: t.name,
      hostname: t.hostname,
      ip: t.ip,
      category: t.category,
      os: t.os,
      criticality,
      owner: t.owner,
      region: t.region,
      environment: t.environment,
      tags: t.tags,
      status,
      firstSeen: ago((t.firstSeenDaysAgo ?? int(rng, 300, 2000)) * DAY),
      lastSeen,
      exposure,
      openPorts: services.length,
      services,
      software,
      vulnerabilityIds: [],
      incidentIds: [],
      detectionIds: [],
      riskScore: 0,
      compliance,
      lastPatchAt: chance(rng, 0.72) ? ago(int(rng, 2, 90) * DAY) : undefined,
    };
  });
}

function defaultSoftware(category: AssetCategory, os: string | undefined, rng: () => number): Asset["software"] {
  const sw: Asset["software"] = [];
  if (os?.includes("RHEL") || os?.includes("Ubuntu") || os?.includes("Debian")) {
    sw.push({ name: "OpenSSH", version: pick(rng, ["9.2p1", "8.9p1", "9.3p1"]), vendor: "OpenBSD" });
    sw.push({ name: "OpenSSL", version: pick(rng, ["3.0.2", "3.0.8", "1.1.1t"]), vendor: "OpenSSL Project" });
    if (chance(rng, 0.5)) sw.push({ name: "Apache HTTP Server", version: pick(rng, ["2.4.57", "2.4.62"]), vendor: "Apache" });
  }
  if (os?.includes("Windows")) {
    sw.push({ name: "Microsoft Edge", version: pick(rng, ["122.0", "126.0", "128.0"]), vendor: "Microsoft" });
    sw.push({ name: "Outlook", version: pick(rng, ["16.0.17000", "16.0.17600"]), vendor: "Microsoft" });
    if (category === "endpoint") sw.push({ name: "KeePass", version: pick(rng, ["2.53", "2.54", "2.55"]), vendor: "KeePass" });
  }
  if (os?.includes("macOS")) {
    sw.push({ name: "Safari", version: "17.4", vendor: "Apple" });
  }
  if (category === "container") {
    sw.push({ name: "containerd", version: pick(rng, ["1.7.11", "1.7.13"]), vendor: "CNCF" });
    sw.push({ name: "runc", version: pick(rng, ["1.1.11", "1.1.12"]), vendor: "Open Container Initiative" });
  }
  if (category === "database") {
    sw.push({ name: os?.includes("Aurora") ? "MySQL" : "PostgreSQL", version: os?.includes("Aurora") ? "8.0" : "14.9", vendor: os?.includes("Aurora") ? "Oracle" : "PostgreSQL Global Dev Group" });
  }
  return sw;
}
