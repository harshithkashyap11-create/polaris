# POLARIS

POLARIS is an expedition operations prototype for the Smart India Hackathon NCPOR/MoES problem context. This branch contains a responsive operational shell, role-based demo navigation, Command Center fixtures, manual cargo/container/asset identifier lookup, expedition planning, Resources, Personnel + Check-ins, and the PolarSync demo workspace.

All operational records shown today are fictional. Role selection is a demo control, not authentication. Expedition planning drafts, saved demo plans and attributed local history use browser localStorage. Offline views retain fictional snapshots; there is no service worker, outbox, server submission or real PolarSync transport. Production authentication, shared operational persistence, incident response, a backend and PWA installation remain future work. Camera QR scanning is deferred to V2 by the product decision.

## Run locally

Requires Node.js 22.12+ and npm.

```bash
npm ci
npm run dev
```

Open the printed local URL. Select a demo role. Admin and Commander see the Command Center; all roles can use identifier lookup. Example codes are `CG-047`, `CT-03`, and `AS-014`. Open Expeditions to inspect permitted records and plan a mission. Open People & Safety for personnel, team assignments and check-ins; permitted observations can be recorded locally and remain pending delivery. Open PolarSync to inspect fictional pending operations, failures, conflicts, freshness and exchange history; its retry control is a preview only.

## Checks

```bash
npm run lint
npm run typecheck
npm test
npm run build
npx playwright test tests/browser/polarsync.spec.ts
```

The foundation uses domain interfaces in `src/data/contracts.ts` and `src/domain/operations.ts`. Screens consume demo implementations in `src/data/mock.ts` and `src/data/command.ts` through the shared operations provider. Expeditions adds typed contracts in `src/domain/expeditions.ts` and a demo repository in `src/data/expeditions.ts`. The repository boundary supports later authenticated APIs and real delivery without mixing transport calls into pages.

The visual foundation follows the supplied Antarctic landing and role-selection references. A persistent background moves the sun from sunrise on entry through midday in Command Center, afternoon/evening in later workspaces, and sunset in Reports or when exiting the demo. Reduced-motion preferences remove the transitions. The sun is illustrative; operational timestamps remain UTC.

Use **Demo states** in the workspace footer to inspect loading, empty, error, offline, stale, partial, denied and exchange states. [DESIGN.md](DESIGN.md) documents the visual system; [frontend-foundation.md](docs/frontend-foundation.md) records shared component decisions and validation. [expeditions-module.md](docs/expeditions-module.md) and [polarsync-module.md](docs/polarsync-module.md) document module boundaries and backend work.

The full workflow and source PRD decisions are in [plan.md](plan.md). [Phase 01](docs/phases/phase-01-frontend-foundations.md) defines the foundation gate; [Phase 11](docs/phases/phase-11-testing-and-qa.md) tracks the eventual V1 acceptance evidence.

[Personnel + Check-ins implementation and verification](docs/personnel-module.md).
