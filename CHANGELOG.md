# Changelog

All notable changes to SENTINEL are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [0.1.0] — 2026-08-14

### Added

- Command centre overview: composite posture, risk score, critical findings, active incidents, threat
  activity, priority actions and asset health.
- Asset intelligence with filtering, sorting and per-asset detail across servers, endpoints, network,
  containers, cloud, databases and services.
- Vulnerability management using real CVE metadata (CVSS vectors, EPSS, KEV) with a remediation workflow
  that recomputes asset and estate risk.
- Threat intelligence: actors, campaigns, MITRE ATT&CK techniques, indicator feed and attribution.
- Incident response workspace with kill-chain timeline, IOCs, notes, actions and status advancement.
- Seven-day detection feed with filtering, expandable rows and triage actions.
- Risk intelligence: 90-day trend, category drivers, security debt, exposure and attack-path graphs.
- Grounded AI analyst that cites entities from the data graph.
- Hand-rolled SVG chart set: area, bars, donut, gauge, sparkline, heatmap and network graph.
- Deterministic seeded data layer behind a swappable `SentinelApi` facade.
