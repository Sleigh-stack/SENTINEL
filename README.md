<div align="center">

<img src="assets/banner.svg" alt="SENTINEL — security intelligence and operations platform" width="100%">

**A security operations workspace built around the four questions a security team actually asks.**

[![CI](https://github.com/Sleigh-stack/SENTINEL/actions/workflows/ci.yml/badge.svg)](https://github.com/Sleigh-stack/SENTINEL/actions/workflows/ci.yml)
[![License](https://img.shields.io/badge/license-not%20selected-6b7280.svg)](#license)
[![React](https://img.shields.io/badge/React-18-61dafb?logo=react&logoColor=white)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.5-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-5-646cff?logo=vite&logoColor=white)](https://vite.dev)
[![Tailwind](https://img.shields.io/badge/Tailwind-3-38bdf8?logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Charts](https://img.shields.io/badge/charts-hand--rolled%20SVG-f59e0b)](#)

</div>

---

## Overview

Most security dashboards answer "how many alerts?" SENTINEL is organised around the questions that decide
what an analyst does next:

1. **What is happening?** — live detections, telemetry, incident state.
2. **What is dangerous?** — CVSS, EPSS, KEV status and exploitability, ranked.
3. **What is affected?** — assets, software, services, blast radius.
4. **What should I do next?** — prioritised actions and a grounded analyst that cites the data graph.

The application is a complete, self-contained front end over a **deterministic, interconnected data
model**. Nothing is random at render time: a seeded PRNG produces the same estate on every load, so a
screenshot, a bug report and a review all describe the same system.

> **IMPORTANT**
> SENTINEL ships with a **simulated** estate for demonstration and interface development. It is not a
> scanner, it connects to nothing, and it does not collect telemetry. The data layer exists to define and
> test the shape of a real API.

---

## Table of contents

- [Features](#features)
- [Screenshots](#screenshots)
- [Architecture](#architecture)
- [Getting started](#getting-started)
- [Configuration](#configuration)
- [Usage](#usage)
- [The data model](#the-data-model)
- [Project structure](#project-structure)
- [Dependencies](#dependencies)
- [Contributing](#contributing)
- [Roadmap](#roadmap)
- [License](#license)

---

## Features

**Overview** — a command centre with composite posture and risk score, critical findings, active incidents,
threat activity, priority actions, asset health and system status.

**Asset intelligence** — a full inventory of servers, endpoints, network devices, containers, cloud
resources, databases and services, with filtering, sorting, and a deep per-asset view covering services,
software, compliance, findings, incidents and detections.

**Vulnerability management** — real CVEs with CVSS vectors, EPSS scores, KEV status and exploitability.
Remediating a finding **recalculates the estate**: asset scores, the composite risk score and posture all
respond to the status change.

**Threat intelligence** — actors, campaigns, MITRE ATT&CK techniques, an indicator feed and attribution
profiles.

**Incident response** — a working IR surface: kill-chain timeline, IOCs, notes, actions taken, next steps
and status advancement.

**Detections** — a seven-day telemetry feed with type, severity and status filters, expandable rows and
triage actions.

**Risk intelligence** — a 90-day trend, category drivers, security debt, exposure, and attack-path graphs
from the internet to crown jewels.

**AI security analyst** — a grounded analyst workspace that cites real entities from the data graph, with
evidence, reasoning and prescribed actions rather than free-floating prose.

### Interface notes

- Hand-rolled SVG charts (area, bars, donut, gauge, sparkline, heatmap, force-free network graph) — no
  charting dependency, no canvas, all themable.
- Command palette, keyboard navigation, boot sequence and a consistent severity colour language.
- All motion respects the user's reduced-motion preference.

---

## Screenshots

<div align="center">
<img src="assets/screenshots/overview.png" alt="SENTINEL overview — posture, risk score, critical findings, active incidents and threat activity" width="100%">
<sub>The command centre: composite posture, the active critical incident, and 24-hour detection volume.</sub>
</div>

---

## Architecture

```mermaid
flowchart TB
  subgraph Shell["Application shell"]
    Boot["Boot screen"]
    Sidebar["Sidebar + topbar"]
    Cmd["Command palette"]
  end

  subgraph Pages["Views — one file per route"]
    P1["Overview"]
    P2["Assets · Asset detail"]
    P3["Vulnerabilities · Detail"]
    P4["Threats · Detail"]
    P5["Incidents · Detail"]
    P6["Detections · Detail"]
    P7["Risk"]
    P8["AI Analyst"]
  end

  subgraph State["Zustand"]
    Store[("sentinel store<br/>snapshot · mutations")]
    UI[("ui store<br/>palette · toasts")]
  end

  subgraph Facade["Service boundary"]
    API["SentinelApi interface<br/>services/sentinelApi.ts"]
    Mock["MockSentinelApi"]
  end

  subgraph Data["Deterministic data layer"]
    RNG["lib/rng.ts — seeded PRNG"]
    Catalog["data/catalog.ts<br/>real CVEs · ATT&CK"]
    Gen["data/{assets,detections,incidents,threats,vulnerabilities,risk}.ts"]
    Health["data/index.ts<br/>computeHealth()"]
  end

  subgraph Lib["Domain logic"]
    Analyst["lib/analystEngine.ts<br/>grounded answers"]
    Meta["lib/meta.tsx<br/>severity + semantic tokens"]
  end

  Shell --> Pages
  Pages --> Store
  Pages --> UI
  Store --> API
  API --> Mock
  Mock --> Data
  Health --> Store
  Pages --> Analyst
  Analyst --> Data
  Pages --> Meta
  RNG --> Gen
  Catalog --> Gen
```

The UI never imports the data generators directly — everything flows through the `SentinelApi` interface
into the store. Replacing the mock with an HTTP client is a single file change, and the health model
continues to derive posture and risk from whatever that API returns.

---

## Getting started

### Requirements

| Requirement | Version |
|---|---|
| Node.js | 20 LTS or newer |
| npm | 10 or newer |
| Browser | Current Chromium, Firefox or Safari |

### Install and run

```bash
git clone https://github.com/Sleigh-stack/SENTINEL.git
cd SENTINEL
npm ci
npm run dev        # http://localhost:5173
```

### Build

```bash
npm run build      # tsc -b, then vite build → dist/
npm run preview    # serve the production build
npm run typecheck  # compiler only
```

> **TIP**
> The application is a static bundle. Deploy `dist/` to any static host; no server, database or
> environment configuration is required.

---

## Configuration

There is nothing to configure: SENTINEL has no API keys, no backend and no environment variables.

When you connect a real API, keep the shape of the boundary:

```ts
// src/services/sentinelApi.ts
export interface SentinelApi {
  loadSnapshot(): Promise<Snapshot>;
  updateFinding(id: string, status: RemediationStatus): Promise<Snapshot>;
}
```

> **WARNING**
> Do not put an API token in a `VITE_`-prefixed variable. Vite inlines those into the client bundle.

---

## Usage

| Route | Section | Question it answers |
|---|---|---|
| `/` | Overview | What is the state of the estate right now? |
| `/assets` | Asset intelligence | What do we run, and what is exposed? |
| `/vulnerabilities` | Vulnerability management | What is exploitable, and in what order? |
| `/threats` | Threat intelligence | Who is targeting us and how? |
| `/incidents` | Incident response | What are we doing about the active incident? |
| `/detections` | Detections | What fired in the last seven days? |
| `/risk` | Risk intelligence | Where is the exposure trending? |
| `/analyst` | AI security analyst | What does the evidence add up to? |

A short tour that exercises the interesting behaviour:

1. Open **Overview** and note the composite risk score and posture.
2. Go to **Vulnerabilities**, open the MOVEit finding, and mark it remediated.
3. Return to **Overview** — asset scores, the composite score and posture have all moved.
4. Open **Risk** and read the same change in the attack-path graph.

---

## The data model

Everything is interconnected and deterministic:

- **An active critical incident** (`INC-2026-014`, MOVEit Transfer compromise) places the MOVEit node at the
  top of the risk ranking and links it to detections (SQL injection probes, `rundll32`
  post-exploitation, C2 beaconing, data staging, exfiltration anomaly), to real IOCs, and to
  CVE-2023-34362 / CVE-2023-36934.
- **Remediation is a real mutation**, not a toast: changing a finding's status recomputes dependent scores.
- **Attack paths** model routes from the internet to crown jewels (MOVEit → Active Directory → Customer DB)
  and reference the exact CVEs and assets in inventory.
- **Indicators use documentation IP ranges**; CVE metadata (CVSS vectors, EPSS, KEV) is real.

> **NOTE**
> Determinism comes from `lib/rng.ts`. If you add a generator, draw from the seeded stream instead of
> `Math.random()`, or every load will disagree with every screenshot.

---

## Project structure

```
SENTINEL/
├── assets/
│   ├── banner.svg
│   └── screenshots/
├── public/
│   └── sentinel-mark.svg
├── src/
│   ├── components/
│   │   ├── charts/        # AreaChart, Bars, Donut, Gauge, Heatmap, NetworkGraph, Sparkline
│   │   ├── layout/        # AppShell, BootScreen, CommandPalette, nav
│   │   ├── shared/        # page headers, stat cards, section shells
│   │   └── ui/            # Card, Button, Badge, Table, Inputs, Feedback, Tabs, Toast
│   ├── data/              # catalog (real CVEs, ATT&CK) + entity generators + assembler
│   ├── lib/               # rng, time, utils, semantic metadata, analyst engine
│   ├── pages/             # one component per route
│   ├── services/          # SentinelApi facade + MockSentinelApi
│   ├── store/             # Zustand snapshot store, mutations, ui store
│   ├── types/             # domain type system
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── index.html
├── package.json
├── tailwind.config.js
├── tsconfig.json
└── vite.config.ts
```

---

## Dependencies

**Runtime** — `react` 18, `react-dom` 18, `react-router-dom` 6, `zustand` 4, `framer-motion` 11,
`lucide-react`, `clsx`, `tailwind-merge`, `@fontsource-variable/inter`,
`@fontsource-variable/jetbrains-mono`.

**Build** — `vite` 5, `typescript` 5.5, `@vitejs/plugin-react`, `tailwindcss` 3, `postcss`, `autoprefixer`.

**Deliberately absent** — any charting library. All visualisation is hand-written SVG so it can share the
design tokens and stay accessible.

---

## Contributing

See [`CONTRIBUTING.md`](CONTRIBUTING.md). In short: typecheck must pass, new visualisations must be SVG and
accessible, and any change to the data model must keep the estate deterministic.

> **CAUTION**
> Screen-reader users depend on the `role="img"` labels on every chart. A chart without an accessible name
> is treated as a regression, not a style nit.

---

## Roadmap

- [ ] HTTP `SentinelApi` client with optimistic mutations and a refresh strategy
- [ ] Saved views and shareable filter state in the URL
- [ ] Keyboard-first triage mode across the detection feed
- [ ] Timeline correlation view linking detections, incidents and externals on one axis
- [ ] Integration seams for SIEM, EDR and vulnerability scanner imports

---

## License

No license has been selected for this repository, so all rights are reserved. Open an issue if you need a
specific license for reuse.

---

<div align="center">
<sub><strong>Simulated estate, real interface.</strong> Nothing in this repository scans, connects to, or collects from any system.</sub>
</div>
