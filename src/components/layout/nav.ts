import {
  Activity,
  BrainCircuit,
  Crosshair,
  Gauge,
  LayoutDashboard,
  Radar,
  Server,
  ShieldAlert,
  Siren,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  section: string;
  match?: string;
  badgeKey?: "detections" | "incidents" | "vulnerabilities";
}

export const NAV_ITEMS: NavItem[] = [
  { to: "/", label: "Overview", icon: LayoutDashboard, section: "Operations", match: "/" },
  { to: "/detections", label: "Detections", icon: Radar, section: "Operations", match: "/detections", badgeKey: "detections" },
  { to: "/incidents", label: "Incidents", icon: Siren, section: "Operations", match: "/incidents", badgeKey: "incidents" },
  { to: "/risk", label: "Risk", icon: Gauge, section: "Operations", match: "/risk" },
  { to: "/assets", label: "Assets", icon: Server, section: "Intelligence", match: "/assets" },
  { to: "/vulnerabilities", label: "Vulnerabilities", icon: ShieldAlert, section: "Intelligence", match: "/vulnerabilities", badgeKey: "vulnerabilities" },
  { to: "/threats", label: "Threats", icon: Crosshair, section: "Intelligence", match: "/threats" },
  { to: "/analyst", label: "AI Analyst", icon: BrainCircuit, section: "Analyst", match: "/analyst" },
];

export const QUICK_ACTIONS: { label: string; hint: string; to?: string; run?: string }[] = [
  { label: "Go to Risk intelligence", hint: "risk posture", to: "/risk" },
  { label: "Ask the analyst about our posture", hint: "analyst", to: "/analyst" },
  { label: "Review active incidents", hint: "incidents", to: "/incidents" },
];

export const TITLES: Record<string, { title: string; sub: string }> = {
  "/": { title: "Security Overview", sub: "Command center · live posture" },
  "/detections": { title: "Detections", sub: "Security telemetry feed" },
  "/incidents": { title: "Incidents", sub: "Incident response workspace" },
  "/risk": { title: "Risk Intelligence", sub: "Exposure, posture and trend" },
  "/assets": { title: "Asset Intelligence", sub: "Inventory and exposure" },
  "/vulnerabilities": { title: "Vulnerability Management", sub: "Findings and remediation" },
  "/threats": { title: "Threat Intelligence", sub: "Actors, TTPs and indicators" },
  "/analyst": { title: "AI Security Analyst", sub: "Contextual analysis workspace" },
};

export const ACTIVE_ICON = Activity;
