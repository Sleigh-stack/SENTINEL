import { create } from "zustand";
import type {
  Asset,
  Detection,
  DetectionStatus,
  Incident,
  IncidentStatus,
  Severity,
  SystemHealth,
  Vulnerability,
  VulnerabilityStatus,
} from "@/types";
import type { SentinelSnapshot } from "@/data";
import { computeHealth } from "@/data";
import { sentinelApi } from "@/services/sentinelApi";
import { assetRisk } from "@/data/vulnerabilities";

type LoadState = "loading" | "ready" | "error";

interface SentinelStore extends SentinelSnapshot {
  loadState: LoadState;
  health: SystemHealth | null;
  initialized: boolean;
  init: () => Promise<void>;
  setVulnerabilityStatus: (id: string, status: VulnerabilityStatus) => void;
  setDetectionStatus: (id: string, status: DetectionStatus) => void;
  setIncidentStatus: (id: string, status: IncidentStatus) => void;
  addIncidentNote: (incidentId: string, body: string) => void;
  addTimelineEvent: (
    incidentId: string,
    event: { kind: "note" | "action" | "intel" | "system"; actor: string; message: string },
  ) => void;
  markAssetPatched: (assetId: string) => void;
  recompute: () => void;
}

function recomputeAssetsRisk(assets: Asset[], vulns: Vulnerability[], incidents: Incident[]): Asset[] {
  return assets.map((a) => {
    const related = vulns.filter((v) => v.assetIds.includes(a.id));
    const incs = incidents.filter((i) => i.assetIds.includes(a.id));
    return { ...a, riskScore: assetRisk(a, related, incs) };
  });
}

export const useSentinelStore = create<SentinelStore>((set, get) => ({
  assets: [],
  vulnerabilities: [],
  detections: [],
  incidents: [],
  actors: [],
  indicators: [],
  patterns: [],
  riskSeries: [],
  riskCategories: [],
  components: [],
  users: [],
  attackPaths: [],
  loadState: "loading",
  health: null,
  initialized: false,

  init: async () => {
    if (get().initialized) return;
    set({ loadState: "loading" });
    try {
      const snap = await sentinelApi.getSnapshot();
      const health = computeHealth(snap);
      set({ ...snap, health, loadState: "ready", initialized: true });
    } catch {
      set({ loadState: "error" });
    }
  },

  recompute: () => {
    const s = get();
    set({ health: computeHealth(s) });
  },

  setVulnerabilityStatus: (id, status) => {
    const s = get();
    const vuln = s.vulnerabilities.find((v) => v.id === id);
    if (!vuln) return;
    const vulnerabilities = s.vulnerabilities.map((v) => (v.id === id ? { ...v, status } : v));
    const assets = recomputeAssetsRisk(s.assets, vulnerabilities, s.incidents);
    set({ vulnerabilities, assets }, false);
    get().recompute();
  },

  setDetectionStatus: (id, status) => {
    const s = get();
    const detections = s.detections.map((d) => (d.id === id ? { ...d, status } : d));
    set({ detections }, false);
    get().recompute();
  },

  setIncidentStatus: (id, status) => {
    const s = get();
    const incidents = s.incidents.map((i) => (i.id === id ? { ...i, status } : i));
    const assets = recomputeAssetsRisk(s.assets, s.vulnerabilities, incidents);
    set({ incidents, assets }, false);
    get().recompute();
  },

  addIncidentNote: (incidentId, body) => {
    const s = get();
    const user = s.users[0];
    const incidents = s.incidents.map((i) =>
      i.id === incidentId
        ? {
            ...i,
            notes: [
              ...i.notes,
              {
                author: user.name,
                role: user.role,
                timestamp: new Date().toISOString(),
                body,
              },
            ],
          }
        : i,
    );
    set({ incidents }, false);
  },

  addTimelineEvent: (incidentId, event) => {
    const s = get();
    const user = s.users[0];
    const incidents = s.incidents.map((i) =>
      i.id === incidentId
        ? {
            ...i,
            timeline: [
              ...i.timeline,
              {
                id: `ev-${Math.random().toString(36).slice(2, 8)}`,
                timestamp: new Date().toISOString(),
                kind: event.kind,
                actor: event.actor === "me" ? `${user.name} (you)` : event.actor,
                message: event.message,
              },
            ].sort((a, b) => a.timestamp.localeCompare(b.timestamp)),
          }
        : i,
    );
    set({ incidents }, false);
  },

  markAssetPatched: (assetId) => {
    const s = get();
    const assets = s.assets.map((a) =>
      a.id === assetId
        ? {
            ...a,
            lastPatchAt: new Date().toISOString(),
            software: a.software.map((sw) => ({ ...sw, version: `${sw.version.split("-")[0]}-patched` })),
          }
        : a,
    );
    set({ assets }, false);
  },
}));

/* ------------------------------------------------------------------ */
/*  Selectors                                                          */
/* ------------------------------------------------------------------ */

export const selectAsset = (s: Pick<SentinelStore, "assets">, id: string): Asset | undefined =>
  s.assets.find((a) => a.id === id);
export const selectVulnerability = (s: Pick<SentinelStore, "vulnerabilities">, id: string): Vulnerability | undefined =>
  s.vulnerabilities.find((v) => v.id === id);
export const selectDetection = (s: Pick<SentinelStore, "detections">, id: string): Detection | undefined =>
  s.detections.find((d) => d.id === id);
export const selectIncident = (s: Pick<SentinelStore, "incidents">, id: string): Incident | undefined =>
  s.incidents.find((i) => i.id === id);

export type SeverityLike = Severity;
