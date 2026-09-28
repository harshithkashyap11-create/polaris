# POLARIS implementation workflow

Status: Phase 00 analysis complete; React web/PWA architecture awaits user approval. Implementation has not started beyond the generated Flutter scaffold.
Prepared: 28 September 2026. Submission date: 30 September 2026; cutoff time remains unknown.

## Product and delivery decisions

POLARIS supports NCPOR Antarctic expedition planning, cargo identification, inventory and reusable assets, personnel readiness, field check-ins, emergency response, supply runway and mission dependencies. Its defining experience is understanding an overdue team's situation while continuing cargo operations without connectivity.

- Submission artifacts: source repository and PPT. A public demo URL is desirable; an APK is a later milestone under the latest web-first instruction.
- Latest sequence: frontend → installable PWA → backend → integration and verification → deployment → mobile evaluation.
- V1 accepts manually entered cargo/container/asset identifiers. Camera QR scanning is V2. Continue generating stable identifiers and printable QR labels.
- Real multi-client conflict detection remains in integrated V1. Mocks can demonstrate the interface but cannot prove server synchronization.
- All expedition, personnel, location and clearance records in the public prototype are fictional and labeled accordingly.
- No AI, multilingual rollout, live government credentials, continuous GPS tracking or automatic rescue dispatch is required for V1.
- Full PRD behavior remains the target, with explicit platform and camera amendments. Do not claim all original 18 criteria passed: AC-04 and AC-10 require amended wording for this PWA release.

## Architecture recommendation

Use React + TypeScript + Vite, React Router, CSS tokens/modules, React Hook Form + Zod, and Dexie over IndexedDB. Operational screens read a local repository; commands atomically persist changes and outbox events. A single sync coordinator communicates through typed transport interfaces, initially mocked and later backed by FastAPI + PostgreSQL. Service-worker caching handles application resources, not a second mutation queue.

This replaces only an untouched Flutter counter template. Preserve the scaffold in Git history before removing it after architecture approval. No domain code requires migration. React is recommended for the newly requested browser-first, accessible PWA workflow; Flutter is viable but would still need browser-specific persistence, install and cache work. Do not maintain two frontends.

Use an HTTP-only session cookie for the eventual same-origin web application. The backend enforces role and expedition scope. Offline cached identity is not proof of current server authorization. Mobile runtime, storage and authentication adapters are evaluated in Phase 14; Capacitor is the leading candidate, not a committed dependency.

## Phase files and checkpoints

Every phase file contains its objective, prerequisites, ownership, affected areas, ordered tasks, dependencies, tests, risks, exclusions and exit criteria. Work through the gates; use unchecked boxes as the implementation backlog, not evidence of completion.

| Phase | Detailed plan | Exit checkpoint |
|---|---|---|
| 00 | [Product understanding and architecture](docs/phases/phase-00-product-and-architecture.md) | Product amendments, architecture and contracts agreed |
| 01 | [Design system and frontend foundations](docs/phases/phase-01-frontend-foundations.md) | A: small frontend foundation verified |
| 02 | [Core screens](docs/phases/phase-02-core-screens.md) | B: complete route and state inventory implemented |
| 03 | [Complete frontend journeys](docs/phases/phase-03-frontend-journeys.md) | C: coherent mock expedition story works |
| 04 | [Responsive and mobile refinement](docs/phases/phase-04-responsive-ux.md) | D: mobile and desktop workflows usable |
| 05 | [PWA and local persistence](docs/phases/phase-05-pwa-and-offline.md) | E: install, offline restart and update behavior verified |
| 06 | [Frontend hardening](docs/phases/phase-06-frontend-hardening.md) | F: frontend quality gate passes |
| 07 | [Backend architecture](docs/phases/phase-07-backend-architecture.md) | Contracts, data model and permissions ready |
| 08 | [Backend implementation](docs/phases/phase-08-backend-implementation.md) | G: authorized APIs and sync operational |
| 09 | [Frontend/backend integration](docs/phases/phase-09-integration.md) | H: real multi-client workflows pass |
| 10 | [Authentication and security hardening](docs/phases/phase-10-security-and-privacy.md) | Security controls verified end to end |
| 11 | [Testing and QA](docs/phases/phase-11-testing-and-qa.md) | I: release evidence covers amended V1 |
| 12 | [Performance and accessibility](docs/phases/phase-12-performance-and-accessibility.md) | Performance and accessibility release checks pass |
| 13 | [Deployment and submission](docs/phases/phase-13-deployment-and-submission.md) | J: public demo, reproducible repo and PPT delivered |
| 14 | [Mobile evaluation and conversion](docs/phases/phase-14-mobile-evaluation.md) | K: chosen mobile approach passes device proof |
| 15 | [Monitoring and improvements](docs/phases/phase-15-monitoring-and-improvements.md) | Ongoing measured maintenance |

Accessibility, security, testing and responsive design begin in Phase 01. Their later phases are consolidation gates. Backend authorization ships with backend endpoints in Phase 08; it is not postponed until Phase 10. API and local-storage contracts start in Phase 01; Phase 07 deepens them. Monitoring starts at deployment; Phase 15 expands it.

## Dependency graph and agent workflow

```mermaid
flowchart TD
  P0[00 Product and architecture] --> P1[01 Foundations]
  P1 --> P2[02 Screens]
  P2 --> P3[03 Journeys]
  P3 --> P4[04 Mobile refinement]
  P4 --> P5[05 PWA and persistence]
  P5 --> P6[06 Frontend gate]
  P6 --> P7[07 Backend design]
  P7 --> P8[08 Backend implementation]
  P8 --> P9[09 Integration]
  P9 --> P10[10 Security]
  P10 --> P11[11 QA]
  P11 --> P12[12 Performance and accessibility]
  P12 --> P13[13 Deployment and submission]
  P13 --> P14[14 Mobile evaluation]
  P13 --> P15[15 Monitoring]
  P14 --> P15
  P1 -. continuous .-> R[UX, accessibility and security reviews]
  P3 -. parallel, read-only .-> D[Demo script and PPT outline]
  P6 -. parallel, read-only .-> H[Hosting and deployment review]
```

Architect sets the contract → one implementation owner makes changes → narrowly scoped reviewers inspect → implementation owner fixes findings → QA records evidence → architect closes the gate. At most one writer per shared area. Read-only UX, security and documentation reviews can run in parallel. No blanket installation of agent collections.

## Priority and release boundaries

| Priority | Work |
|---|---|
| P0 | Architecture amendments; persistent local writes/outbox; cargo identifier lookup; full check-in payload; overdue-team context and incident timeline; real sync/idempotency/conflicts; role and expedition authorization; build/recovery gates |
| P1 | Remaining PRD modules: expedition creation, eight readiness checks, inventory/assets, runway, dependencies, milestones, vehicle incidents, audit, user management; all required route states; demo seed, repo and PPT |
| P2 | Optional maps, richer visualization, bulk imports/exports, notification integrations and usability refinements after core acceptance |
| P3 | Camera scanning, native packaging, iOS validation, production government integrations, additional languages and operational deployment hardening |

**Frontend milestone:** all V1 screens and journeys using replaceable mocks, with real local persistence when Phase 05 passes. It is not a secure multi-user release.

**Integrated V1 / MVP:** all 13 functional groups from the PRD, six roles, amended manual lookup and browser persistence, real backend authorization and PolarSync, seeded expedition, verified offline behavior, source repo and submission deck. The word MVP does not remove previously requested modules.

**Post-MVP:** measured performance, usability and integration refinements beyond release gates; stakeholder validation of policy and data handling.

**V2:** camera scanning and device packaging after the mobile checkpoint; stronger at-rest protection and actual institutional integrations. Do not add AI by default.

## September 30 submission policy

The date is a submission constraint, not evidence that production readiness is achievable in two days. Freeze a demonstrable build with enough time for the repo/PPT handoff. At the cutoff, label each acceptance criterion as verified, partial, deferred by agreement or unimplemented. Include working commands and a truthful demo recording if useful. Do not replace real sync with animated success indicators or present simulated integrations as live.

The public URL initially may be a clearly labeled frontend demonstration with fictional data. It becomes the integrated application only after backend and release gates pass. Hosting account, budget and exact submission cutoff must be settled before public deployment; frontend development does not depend on them.

## Lightweight project controls

- Git: `main` stays runnable. Short `feature/<topic>` and `fix/<topic>` branches; squash completed work after review. Tag submission releases. No permanent `dev` branch for a solo project. Keep V2 experiments off the submitted tag.
- Commits: describe a concrete behavior, e.g. `feat: preserve offline cargo movements`. Never commit credentials, build caches or generated private datasets.
- CI: Phase 01 introduces lint/typecheck/unit/build; Phase 03 adds journey smoke tests; Phase 05 adds offline/update checks; backend checks arrive with Phase 08; release gates add integration and security checks.
- Documentation: `plan.md` and these phase files are the source of sequencing. Add `ARCHITECTURE.md` for decisions/contracts, `TESTING.md` for reproducible evidence, `DEPLOYMENT.md` for release/recovery, `SECURITY.md` for boundaries and `AGENTS.md` for ownership when those phases need them. Avoid duplicate documents with conflicting requirements.
- Debt: fictional providers and deferred native packaging are acceptable and labeled. Temporary mock-role switching must disappear from real authenticated mode. Multiple competing caches, discarded pending writes, hidden conflicts, medical detail in command payloads and service-worker API caching are blocking debt.
- Decisions are reopened only when evidence or requirements change. Record the replacement and consequences.

## First implementation sprint

Complete the [Phase 00 decision](docs/phases/phase-00-product-and-architecture.md) first: approve the React web/PWA architecture and its single implementation owner. Then execute only [Phase 01](docs/phases/phase-01-frontend-foundations.md): React foundation, visual tokens, responsive shell, role-aware mock session, command-center fixture, typed service seam and one cargo identifier lookup. Verify it before adding the remaining screens. Do not build the backend, service worker or mobile wrapper in this sprint.

No application files, dependencies, database schemas or deployment resources were changed while preparing this planning set.
