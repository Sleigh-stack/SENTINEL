# SENTINEL — Security Intelligence & Operations Platform

A production-quality cybersecurity intelligence platform: dark, cinematic, technical, and built around the questions a security team actually asks — **What is happening? What is dangerous? What is affected? What should I do next?**

Built with React 18 + TypeScript + Vite + Tailwind CSS + Framer Motion + Zustand, with hand-rolled SVG visualization (no heavy charting dependency) and a fully deterministic, interconnected mock-data layer designed to be swapped for a real API later.

## Quick start

```bash
npm install
npm run dev        # start dev server
npm run build      # typecheck + production build
npm run preview    # serve the production build
```

## Sections

| Route | Section | What it answers |
| --- | --- | --- |
| `/` | **Overview** | Command center — posture, risk score, critical findings, active incidents, threat activity, priority actions, asset health, system status |
| `/assets` | **Asset Intelligence** | Full inventory (servers, endpoints, network, containers, cloud, databases, services) with filters, sorting, and deep per-asset detail (services, software, compliance, findings, incidents, detections) |
| `/vulnerabilities` | **Vulnerability Management** | Real CVEs with CVSS, EPSS, KEV status, exploitability, key-value prioritization; remediation workflow that actually changes risk posture |
| `/threats` | **Threat Intelligence** | Actors, campaigns, MITRE ATT&CK TTPs, indicator feed, attribution profiles |
| `/incidents` | **Incident Response** | Full IR workspace — kill-chain timeline, IOCs, notes, actions taken, next steps, status advancement |
| `/detections` | **Detections** | 7-day telemetry feed with type/severity/status filtering, expandable rows, triage actions |
| `/risk` | **Risk Intelligence** | 90-day risk trend, category drivers, security debt, exposure, attack-path graphs to crown jewels, system status |
| `/analyst` | **AI Security Analyst** | Grounded analyst workspace — answers cite real entities from the data graph with evidence, reasoning and actions |

## The data story

Everything is interconnected and deterministic (seeded PRNG — the data is identical on every load):

- **An active critical incident** (INC-2026-014: MOVEit Transfer compromise) drives the MOVEit node to the top of the risk ranking, links to real detections (SQLi probes, rundll32 post-exploitation, C2 beaconing, data staging, exfiltration anomaly), real IOCs, and real CVEs (CVE-2023-34362 / CVE-2023-36934).
- **Remediating a finding recalculates the estate**: asset risk scores, the composite risk score, and posture all respond to a status change.
- **Attack paths** model realistic routes from the internet to crown jewels (MOVEit → AD → Customer DB) and reference the exact CVEs and assets in inventory.
- Real CVE metadata (CVSS vectors, EPSS, KEV status) is used throughout; indicators use documentation IP ranges.

## Architecture

```
src/
  types/            domain type system (assets, vulnerabilities, incidents, …)
  lib/              utils, seeded RNG, time helpers, semantic metadata, analyst engine
  data/             mock data generation — catalog (real CVEs, ATT&CK) + entity generators + assembler
  services/         API facade (MockSentinelApi) — swap for an HTTP client without touching UI
  store/            Zustand store: snapshot state + mutation actions + live health model
  components/
    ui/             primitives (Card, Button, Badge, Table, Inputs, Feedback, Tabs, Toasts)
    charts/         custom SVG charts (Area, Bars, Donut, Gauge, Sparkline, Heatmap, NetworkGraph)
    layout/         app shell (sidebar, topbar, command palette, boot screen)
    shared/         page-level shared bits (headers, stat cards, section shells)
  pages/            one file per route
```

### Replacing the mock data

The UI never imports the data generators directly — everything flows through `services/sentinelApi.ts` (`SentinelApi` interface) into the Zustand store. Implement a real `SentinelApi` backed by HTTP and swap the instance in `src/services/sentinelApi.ts`; the health model in `src/data/index.ts` (`computeHealth`) continues to derive posture/risk from whatever the API returns.

### Interactions worth knowing

- **⌘K / Ctrl+K** — command palette: search assets, CVEs, incidents, detections, actors; quick navigation.
- **Remediation** — on a vulnerability detail page, run the remediation plan steps and mark the finding mitigated; the whole risk model recomputes live.
- **Incident timeline** — post notes to the timeline; advance an incident to contained/resolved.
- **Analyst** — deep-linkable (`/analyst?ask=Why did our risk score increase?`); every answer carries evidence cards that navigate to the cited entities.

## Performance notes

- Custom SVG charts (no chart library), memoized data pipelines, `React.memo`-free but careful selectors.
- Route-level code splitting (vendor / motion / icons / app chunks).
- `prefers-reduced-motion` respected; animations are short and purposeful.
