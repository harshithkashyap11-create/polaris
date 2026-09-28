# Phase 00 — Product understanding and architecture

Status: analysis complete; architecture decision pending user approval. Priority: P0. Owner: Product Architect. Mode: planning only until implementation is authorized.

## Objective and why

Resolve the product contract before coding. POLARIS turns logistics and personnel events into mission consequences, particularly overdue teams and offline cargo identification. The six personas are NCPOR Admin, Expedition Commander, Logistics Officer, Safety/Medical Officer, Scientist/Researcher and Field Personnel.

Prerequisites: read the complete `POLARIS_PRD_v1.pdf` dated 19 September 2026 and the user's later instructions. Sources: `/home/harshithkashyap/Downloads/POLARIS_PRD_v1.pdf`; the web-first planning brief supplied in this conversation. Later user decisions override the PRD where explicitly stated.

Affected areas: architecture decisions, acceptance ledger, route/permission inventories and later README. No production code in this phase.

## Product requirement categories

### REQUIRED BY PRD

- Six authenticated roles, scoped dashboards, restricted medical and psychological detail.
- Expedition creation with mission, dates, transport, supplies, cargo, people and milestones.
- Cargo lifecycle, container grouping, identifier/QR association and handling classification.
- Separate cargo, consumable inventory and reusable assets; audited movements.
- All eight readiness checks; missing checks warn without blocking assignment.
- Check-ins with team/person, UTC time, GPS, status, vehicle, battery, weather, mission, next expected check-in, device and note.
- Durable offline reads/writes, outbox, delta sync, retries, idempotency, version conflicts and admin resolution.
- Deterministic supply runway and configurable thresholds.
- Missing/overdue team and vehicle-breakdown incidents with contextual action timelines.
- Command Center answering location, risk, remaining supplies, delays and emergencies.
- Dependencies from cargo through equipment/task/objective to team, including milestone propagation.
- Append-oriented audit, UTC, fictional Antarctic seed, reproducible backend setup and provider interfaces for government integrations.
- No generative AI in V1.

### RECOMMENDED IMPROVEMENTS

- One incident per overdue episode; explicit acknowledge, assign, act and resolve workflow.
- Last-known location and data age shown together; stale information is never labeled live.
- Persistent local command/outbox transaction, account-isolated caches and recovery UX for storage failure.
- Explainable impact paths and runway inputs instead of opaque risk scores.
- Frontend scenario controls for failure/empty/loading states, excluded from real authenticated mode.
- Browser and device capability checks before declaring offline readiness.
- Build a single shared application shell with role-specific content rather than six duplicated apps.

### FUTURE ENHANCEMENTS

- Camera QR scanning, native packaging, iOS, native background capabilities.
- Real government SSO/document/procurement/signature integration after authorization.
- Additional languages, opt-in push, large offline maps, advanced analytics and bulk workflows.
- Strong local encryption and institutional device policies before real sensitive data.

## Explicit changes and unresolved requirements

| Item | PRD | Current planning decision |
|---|---|---|
| Platform | Android first; web deferred | Responsive web/PWA first; mobile evaluated after deployment |
| Cargo lookup | Camera QR | Manual identifier entry in V1; camera in V2 |
| Local storage | Drift/SQLite | IndexedDB through Dexie for browser; native adapter later |
| Sync | Real event-based sync | Keep real multi-client sync in integrated V1; mocks only prove frontend behavior |
| Submission | Not specified | Source repo and PPT on September 30; public URL desirable |
| Production | Prototype context | Public fictional-data demo first; institutional operation needs separate readiness approval |

Missing policy: exact deadline time, deployment account/budget, mission check-in grace rules, offline access duration, retention, clearance access delegation, resource thresholds and external API authorization. Use configurable fictional demonstration values; do not invent NCPOR doctrine. Hosting details are needed before Phase 13. Real operational policy is needed before any non-fictional deployment.

## Repository audit (28 September 2026)

| Area | Evidence and implication |
|---|---|
| Framework | Flutter stable 3.47.2; Dart SDK constraint ^3.13.2; default Material counter in `lib/main.dart` |
| Pages/routing/state | Single generated page; widget `setState`; no feature routes or domain model |
| Styling/components | Generated Material theme and Cupertino icons dependency; no product tokens, forms or reusable domain UI |
| Auth/API/backend/database | None found |
| Web/PWA | Generated manifest/icons/bootstrap only; no authored service worker or verified offline behavior |
| Language | Dart; no TypeScript or JavaScript application code |
| Localization/errors/loading | No application-level implementation |
| Tooling | Flutter lint config and counter test only; no Git repository, CI or deployment config |
| Runtime | Node v22.23.1 available; Android Studio reportedly installed, but Flutter doctor cannot locate SDK |
| Quality | No product UI exists to assess for responsive, accessibility or operational security quality |

Reusable assets are the product name, requirements and conceptual styling. Preserve the scaffold in version history before a proposed replacement. There is no application logic to rewrite. Current debt is an unimplemented product, not a poorly structured existing product.

## Architecture decision log

| Decision | Alternatives | Reason / tradeoff / future consequence |
|---|---|---|
| React + TypeScript + Vite | Flutter web, Next.js | Semantic browser UI and direct PWA controls fit new priority. Requires replacing only generated scaffold. SSR/SEO is not central to authenticated operations. |
| Feature modules + shared primitives | Full atomic design, generic DDD framework | Organize by cargo, personnel, incidents, expedition, supplies and sync. Extract reuse after a concrete pattern exists. |
| Dexie local repository | localStorage, query-cache-only persistence, browser SQLite | IndexedDB transactions suit browser offline records/outbox. Browser eviction remains a limitation; native SQLite is a later adapter. |
| Single explicit outbox | Multiple mutation retry queues | One owner for durability, idempotency and conflict status. Service worker does not replay domain writes independently. |
| React context/local state; reactive repository | Redux/Zustand everywhere | Keep forms and view state local. Do not duplicate the database into a global store. |
| REST + FastAPI + PostgreSQL | GraphQL, document database, backend-as-a-service | Fits structured relations, transactions and PRD. PostGIS only when actual spatial queries justify it. |
| Same-origin cookie session | Browser tokens in localStorage | Reduces script-accessible credential exposure; adds CSRF protections. Native auth is reviewed at conversion. |
| CSS tokens/modules and focused accessible primitives | Full UI suite, custom controls everywhere | Consistent purpose-built design with a small dependency footprint. |
| Mobile checkpoint later | Lock Capacitor now, React Native rewrite now | Preserve DOM UI and platform seams; choose after testing native requirements. |

Reference: [React's build-from-scratch guidance](https://react.dev/learn/build-a-react-app-from-scratch), [Vite guide](https://vite.dev/guide/), [Dexie transactions](https://dexie.org/docs/Transaction/Transaction.html), [OWASP session guidance](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html). Exact compatible package versions must be pinned during the first authorized implementation; no packages are installed by this plan.

## Minimal agent team and ownership

| Agent | Allowed actions | Forbidden actions | Invoke / expected output |
|---|---|---|---|
| Product Architect | Read PRD/repo; maintain decisions and acceptance ledger | Unrequested feature expansion | Phase boundaries; decision/contract delta |
| Frontend Lead | Own UI, feature services, mocks and local repositories | Backend schema changes or native conversion outside phase | Phases 01–06 and 09; working feature and evidence |
| PWA Reviewer | Inspect caching, install, storage, updates, browser limits | Redesign product screens or unrelated domain rules | Phases 05–06; reproducible findings and recovery checks |
| UX/Accessibility Reviewer | Inspect responsive layouts, keyboard, semantics, state UX | Broad architecture rewrite | Each UI gate; prioritized findings with locations |
| Backend Lead | Own API, persistence, session, sync and worker implementation | Redesign frontend or widen permissions independently | Phases 07–09; API evidence and migrations |
| QA/Security Reviewer | Read-only acceptance and abuse-case review; run scoped checks | Merge, deploy, mutate production data or silently repair architecture | Phases 06, 10–13; evidence ledger and blockers |

One implementation agent owns each writable area. Reviewers submit findings to that owner. The architect owns integration decisions. Performance and deployment are temporary review assignments, not permanent additional agents. Custom specifications belong in a concise `AGENTS.md` when implementation begins; no agent installation is needed now.

## Skills and tooling research

The links below were checked during planning. GitHub latest-commit observations are activity signals, not proof that every change is meaningful or every release is safe. Recheck compatibility, release notes and open issues at the phase of installation.

| Name / source | Purpose; phase; modification authority | Installation / recommendation | Risks and overlap |
|---|---|---|---|
| [frontend-design](/home/harshithkashyap/.codex/skills/frontend-design/SKILL.md) — installed local skill | Design direction, 01–04; implementer may edit UI | Already available; ESSENTIAL | Overlaps design-system; use one direction owner |
| [frontend-a11y](/home/harshithkashyap/.codex/skills/frontend-a11y/SKILL.md) — installed local skill | React semantics/forms, 01–06/12; scoped fixes or review | Already available; ESSENTIAL | Automated checks do not replace keyboard/device review |
| [design-system](/home/harshithkashyap/.codex/skills/design-system/SKILL.md) — installed local skill | Token/component consistency, 01/04; bounded design review | Already available; USEFUL | Do not create a second competing token system |
| [Codex Security scan](/home/harshithkashyap/.codex/plugins/cache/openai-curated-remote/codex-security/0.1.31/skills/security-scan/SKILL.md) — installed skill | Requested security audit, 10/13; review workflow | Already available; USEFUL | Use its actual scan instructions when invoked; no automatic broad rewrites |
| [Vite PWA](https://github.com/vite-pwa/vite-plugin-pwa) | Manifest/Workbox integration, 05; frontend owner configures | `npm install -D vite-plugin-pwa`; ESSENTIAL at 05 | MIT; latest default-branch commit observed 2026-05-05. Update policy needs manual review; overlaps custom SW work |
| [Dexie](https://github.com/dexie/Dexie.js) | Transactional local data, 03–05; repository owner only | `npm install dexie dexie-react-hooks`; ESSENTIAL | Apache-2.0; commit observed 2026-09-28. Does not supply PolarSync or eliminate browser eviction |
| [MSW](https://github.com/mswjs/msw) | Network failure/contract tests, 03/06; tests only | `npm install -D msw`; USEFUL | MIT; commit observed 2026-09-08. Use Node test interception initially; avoid competing browser service workers |
| [Playwright](https://github.com/microsoft/playwright) | Browser journeys, offline/reload and multiple clients, 03 onward | `npm install -D @playwright/test`, then approved browser setup; ESSENTIAL | Apache-2.0; commit observed 2026-09-28. Emulation cannot prove phone install behavior |
| [axe Playwright integration](https://github.com/dequelabs/axe-core-npm) | Automated accessibility evidence, 04/12 | `npm install -D @axe-core/playwright`; USEFUL | MPL-2.0; commit observed 2026-09-02. Not full WCAG certification; overlaps manual reviewer |
| [Vercel agent-skills](https://github.com/vercel-labs/agent-skills) | Optional React/web review guidance | Review selected source manually first; OPTIONAL, do not install now | Commit observed 2026-08-28; GitHub license metadata was null, so license needs manual resolution. Duplicates existing skills |
| [skills.sh](https://skills.sh/) | Discovery directory only | NOT NEEDED for implementation | Directory popularity is not code or security review; never mass-install |

No additional MCP is required for the current frontend plan. Browser automation, shell and existing skills cover the work. Broad prompt collections, SEO agents, AI agents, i18n agents and Kubernetes/enterprise DevOps tooling are NOT NEEDED for V1.

## PRD-to-delivery traceability

The original acceptance criterion remains visible beside each agreed change. A working frontend mock is not evidence of backend behavior; the final proof belongs to the acceptance ledger in [Phase 11](phase-11-testing-and-qa.md).

| PRD functional group | Frontend and offline work | Backend/integration work | Acceptance evidence |
|---|---|---|---|
| Authentication and roles | 01–03, 05–06 | 07–10 | AC-01; restricted detail also AC-06 |
| Expedition and timeline | 02–03 | 07–09 | AC-02, AC-15 |
| Cargo and QR identifiers | 01–03, 05 | 07–09 | AC-03; AC-04 amended to manual offline identifier lookup |
| Inventory and assets | 02–03, 05 | 07–09 | AC-05, AC-13, AC-18 |
| Personnel readiness | 02–03 | 07–10 | AC-06 |
| Team check-ins | 02–03, 05 | 07–09 | AC-07, AC-08, AC-17 |
| Offline storage | 03, 05–06 | 09 | AC-10 amended to IndexedDB; AC-17 |
| PolarSync and conflicts | 03, 05–06 | 07–09 | AC-11, AC-12, AC-18 |
| Survival runway | 02–03 | 07–09 | AC-13 |
| Emergency incidents | 02–03, 05 | 07–09 | AC-08, AC-09 |
| Command Center | 01–04 | 09 | AC-16 amended to responsive web/PWA |
| Mission dependencies | 02–03 | 07–09 | AC-14, AC-15 |
| Audit, privacy and quality | 01–06 | 07–13 | AC-18 and NFR-001–010 |

The PRD's external integrations remain labeled provider mocks until credentials and authority exist. The PRD expressly excludes generative AI in V1. Multilingual support is not required by this PRD. Camera scan and Android SQLite remain unverified original criteria because the user moved camera scanning to V2 and chose a web-first PWA.

Related detail: [screens and routes](phase-02-core-screens.md), [user journeys](phase-03-frontend-journeys.md), [backend model and contracts](phase-07-backend-architecture.md), [role matrix](phase-10-security-and-privacy.md), and [QA ledger](phase-11-testing-and-qa.md).

## Decision awaiting approval

The current scaffold is only a generated Flutter counter app. For the newly requested web-first PWA, the recommendation is to replace that scaffold with React + TypeScript + Vite before Phase 01. Flutter remains viable but would require explicit browser persistence, caching, install and semantic/accessibility work. This is an architecture recommendation, not an approved implementation change. The user-supplied planning brief explicitly requires approval before application code changes.

## Tasks, verification and exit

- [x] Record the three PRD amendments and acceptance wording; preserve original criteria beside amended ones.
- [ ] Approve the frontend architecture recommendation and one application owner.
- [x] Confirm fictional-only dataset boundary and six-role matrix in Phase 10.
- [x] Record later hosting/cutoff and operational-policy questions with owning gates.
- [x] Link screen inventory (02), user journeys (03), backend model (07), security (10), QA ledger (11).
- [x] Verify that every PRD feature maps to at least one phase and acceptance case.

Tests: read-only traceability review and link checks. No implementation test suite yet.
Exit: architecture and amendments are reviewable, no major product contradiction is hidden, and Phase 01 is small enough to verify independently.
Do not yet: install dependencies, create schemas, deploy, write application code or install agents.
