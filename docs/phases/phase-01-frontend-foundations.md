# Phase 01 — Design system and frontend foundations

Status: planned; no implementation completed by this document.
Priority: P0. Owner: Frontend Lead.

## Objective, prerequisites and ownership

Establish a small, usable browser foundation before building dozens of screens. Requires Phase 00 architecture approval. The latest user instruction is frontend-first; preserve the generated Flutter template in Git history, then replace that template with the approved web foundation. No existing business logic is migrated.

This is the first implementation sprint. Its scope ends at a role-aware mock command screen and one cargo identifier lookup.

Affected areas: root package/build configuration; `src/app`, `src/shared`, `src/features`, `src/data`, `src/domain`, `src/styles`; README and initial CI.
Agents/skills: Frontend Lead writes; frontend-design and frontend-a11y guide implementation; UX reviewer checks the result.
Dependencies: React, React DOM, TypeScript, Vite, React Router; CSS Modules; Zod; Vitest and React Testing Library. Introduce React Hook Form with the first multi-field form; add focused Radix dialog primitives when an actual dialog needs them. Add dependencies only when this phase needs them; pin compatible versions and commit the lockfile.

## Ordered work

- [ ] Preserve baseline in Git; create a short feature branch. Remove only generated scaffold files after the replacement decision; retain the PRD and planning docs.
- [ ] Scaffold the approved TypeScript web application and scripts for dev, lint, typecheck, test and build.
- [ ] Use feature modules for command, cargo, expedition, supplies, personnel, incidents and sync. Each owns its pages, domain-facing hooks and feature components.
- [ ] Keep reusable controls in `shared/ui`, pure calculations/types in `domain`, and adapters in `data`. Pages do not import browser storage or call fetch directly.
- [ ] Establish routes `/`, `/login`, `/app`, `/app/lookup`, `/forbidden` and a catch-all; keep nonimplemented modules out of active navigation.
- [ ] Establish an in-memory mock session for six fictional roles. Label it as a demo; do not call it secure authentication.
- [ ] Create typed `SessionService`, `CargoRepository`, `Clock` and `ConnectivityService` interfaces with mock implementations.
- [ ] Implement one responsive shell, a command-center fixture and exact identifier lookup for cargo/container/asset. Unknown identifier has a helpful error; matching result links to fixture detail.
- [ ] Add the design tokens, labeled controls, visible keyboard focus, a skip link and semantic landmarks.
- [ ] Add loading, error and empty examples using deterministic mock scenarios.
- [ ] Add foundation CI: lint, typecheck, meaningful behavior tests and production build.

## Design direction

Quiet expedition operations console: navy navigation, ice-white content, dark readable text, cyan accents, amber warnings and red incident severity. Use color with text/icon labels. Avoid decorative frost, busy animations and unnecessary maps.

- Tokens: background `#F3F6F8`, surface `#FFFFFF`, ink `#152C3D`, muted text `#486172`, border `#CAD5DC`, navigation `#102A3B`, primary `#005F78`, focus `#007A9E`. Verify every actual foreground/background pairing before use.
- Semantic states: safe green, warning amber, critical red; pair each with explicit wording and consistent iconography.
- Typography: system sans stack, 16px body, 14px supporting text, 20–28px page titles, tabular numerals for runway and timestamps. All values use rem units where practical.
- Spacing: 4/8/12/16/24/32/48px; restrained 8px surface and 6px control radii; borders over heavy shadows.
- Touch targets: 44px minimum preferred; 48px for primary field actions. Focus ring remains visible; labels never rely solely on placeholder text.
- Desktop: persistent sidebar, readable content width and compact operational panels. Mobile: top expedition/sync strip, bottom navigation for up to four primary destinations plus More; role determines destinations.
- State variants: default, hover, focus, pressed, selected, disabled, pending, success, warning and error. Disabled controls explain required prerequisites.
- Motion: optional 120–180ms transitions only; respect reduced-motion preference.

## Component inventory and delivery order

1. First sprint: Button, IconButton with accessible name, TextField, StatusBadge, PageHeading, AppShell, Navigation, EmptyState, ErrorState, Skeleton and sync status strip.
2. Screens phase: Select, Textarea, SearchField, FilterBar, labeled UTC date/time input, Table/List, DetailSection, ConfirmDialog, tabs and toast/live-region feedback.
3. Journey phase: IncidentTimeline, ReadinessChecklist, CheckInForm, RunwayIndicator, CargoLifecycle, DependencyPath, PendingChangeBadge and ConflictComparison.
4. Responsive phase: adaptive dialog/sheet behavior, mobile list row and sticky action bar.

Avoid creating a component library of unused widgets. Complex focus behavior should use tested primitives; use native inputs/selects where possible.

## State and API boundaries

- UI toggles remain component state; URL query parameters own filter/sort/search state.
- Session context owns identity, capabilities and current expedition; it does not duplicate domain records.
- Forms own drafts and validation; use Zod schemas for boundaries and React Hook Form for complex workflows.
- Operational records later come from a reactive local repository. No Redux/Zustand or persisted query cache is needed initially.
- Services expose typed promises/results independent of mock vs HTTP transport. Normalize errors into validation, unauthenticated, forbidden, not-found, conflict, unavailable, storage and unexpected categories.
- API settings come from validated public configuration. Browser environment variables are public; no credentials or secrets belong there.
- English only in V1. Keep shared messages and formatting helpers centralized; use Intl for numbers, units and UTC formatting. Add an i18n library only when another language is selected.

## Verification and acceptance

- [ ] Fresh install/build works from documented commands.
- [ ] Known identifier opens the correct fixture; unknown and empty identifiers produce different useful messages.
- [ ] Switching a mock role changes permitted navigation without implying real authorization.
- [ ] Keyboard user reaches lookup, submits and reads its result; focus is visible.
- [ ] 360px and desktop layouts have no accidental horizontal overflow.
- [ ] Loading/error/empty fixtures render; no console errors or unhandled promises.
- [ ] Unit/component checks cover lookup result/error and restricted navigation, not framework internals.

## Exit condition

Checkpoint A: foundation is reviewable and working; architecture seam, tokens and first lookup are verified. Stop this sprint here for review before adding feature screens.

## Risks and recovery

Unnecessary abstractions and extra libraries slow delivery. Keep interfaces small and replace mock transport through dependency injection. Do not retain Flutter and React as competing products.

## Work excluded from this phase

Backend, database schemas, production login, service-worker registration, native wrapper, camera scanner, maps, AI and deployment.

Return to [overall workflow](../../plan.md). Failed gates return to this phase's implementation owner; they do not silently become completed work.
