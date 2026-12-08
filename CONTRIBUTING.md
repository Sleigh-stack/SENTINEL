# Contributing to SENTINEL

SENTINEL is a security operations interface built on a deterministic simulated estate. Contributions that
keep it deterministic, accessible and honest are very welcome.

## Getting set up

```bash
npm ci
npm run dev
npm run typecheck
```

Node 20+ and npm 10+ are required. There are no keys or services to configure.

## What makes a good contribution

- **Interface work** — new analytical views, better information density, clearer severity language.
- **Data model work** — new entity types, richer correlations, more realistic attack paths.
- **Accessibility** — chart semantics, keyboard navigation, contrast, reduced-motion behaviour.
- **Documentation** — the honest-limits section stays honest; extend it when behaviour changes.

Open an issue before starting a large change, especially one that touches the type system in
`src/types/index.ts`.

## House rules

1. **Typecheck is the gate.** `npm run typecheck` and `npm run build` must both pass.
2. **Determinism is not optional.** Use the seeded PRNG in `src/lib/rng.ts`. No `Math.random()` in the data
   layer; a screenshot must be reproducible.
3. **No charting libraries.** Charts are hand-written SVG so they inherit design tokens and can carry
   accessible names and descriptions.
4. **Every chart needs an accessible name**, and severity must not be conveyed by colour alone.
5. **Mutations must be real.** If a control claims to change posture, the store must recompute it.
6. **Honesty about simulation.** Do not add language that implies the app scans, monitors or connects to
   real systems.

## Commits and pull requests

- Conventional commits: `feat:`, `fix:`, `docs:`, `refactor:`, `perf:`, `chore:`.
- Keep pull requests focused; include before/after screenshots for interface changes.
- Explain the analytical reasoning behind new heuristics or scoring changes.

## Review

CI runs typecheck and a production build on every pull request. A maintainer reviews for correctness,
accessibility and consistency with the domain model before merging.
