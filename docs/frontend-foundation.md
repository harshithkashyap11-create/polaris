# Frontend foundation implementation

The authoritative information architecture is [command-center-ux-architecture.md](command-center-ux-architecture.md). The current frontend implements the shell, public entry, Command Center, Expeditions, Personnel + Check-ins, Resources, PolarSync's demo workspace and shared interaction/state patterns. Other modules retain contextual foundations. [Expeditions implementation](expeditions-module.md), [Inventory & Assets implementation](resources-module.md), and [PolarSync implementation](polarsync-module.md) record their routes and service boundaries.

[Personnel + Check-ins](personnel-module.md) documents its domain separation, local capture, permissions, workflows and verification.

## Structure

- `src/domain/operations.ts`: typed scope, operational status, evidence and fixture contracts.
- `src/data/command.ts`: abortable fixture repository; status and planning values originate here.
- `src/domain/expeditions.ts`: typed expedition, plan, readiness, lifecycle and presentation-independent validation contracts.
- `src/data/expeditions.ts`: scoped demo repository with local persistence, optimistic revisions and attributed planning/lifecycle history.
- `src/app/operations.tsx`: shared snapshot lifecycle, browser connectivity and URL scope/scenario state.
- `src/app/navigation.ts`: canonical primary workspaces, utilities and contextual sections.
- `src/app/AppShell.tsx`: collapsed/sidebar/mobile navigation, context selectors and global critical entry.
- `src/app/ShellOverlays.tsx`: permission-aware search, alerts, critical incidents, sync dimensions and demo session.
- `src/shared/operational-ui.tsx`: semantic status, panels, modal/tooltip, tables and data states.
- `src/features/command/`: prioritized queue, accountability, resource assumptions, readiness, commitments, activity and selected evidence.
- `src/features/expeditions/`: registry, eight contextual sections, six-step creation/editing, draft recovery and lifecycle review.
- `src/domain/sync.ts`, `src/data/sync.ts`, `src/features/sync/`: typed sync presentation, isolated fictional fixture repository and PolarSync workspaces.
- `src/domain/personnel.ts`, `src/data/personnel.ts`, `src/features/personnel/`: operational personnel, assignments, reporting windows, history, bounded scoped reads and durable local check-in capture.
- `src/shared/WorkspaceErrorBoundary.tsx`: scoped workspace failure recovery that preserves the shell.
- `src/shared/PolarScene.tsx`: route-dependent visual sun progression.

React Router owns scope, queue and expedition registry filters/sort, selected issue, contextual routes and demo-state URLs. Local UI state owns transient overlays and collapsed navigation. SessionStorage preserves only the demo identity for this browser session. Expedition planning drafts, saved demo records and local history use browser localStorage; failed saves and revision conflicts preserve form input. Offline state displays retained fictional snapshots and disables expedition record/lifecycle writes, while planning drafts can remain on the device. These drafts are not an outbox. Operational fixtures and pending/failure counts are simulated; there is no service worker, real cached transport or server delivery.

PolarSync reads only its isolated fixture repository. Its browser connectivity signal is live; operation states, station reports, freshness, history and retry preview are fictional. Its sample queue does not collect writes from other modules. See [PolarSync implementation](polarsync-module.md) for exact semantics and backend requirements.

Expeditions reuses the existing semantic tokens, Manrope, AppShell, Status, Panel, DataTable, Notice, DataState and Radix-backed Overlay/Tooltip. The registry and planner viewport captures were compared with the incumbent Command Center. Navy/cyan surfaces, type hierarchy, spacing rhythm and primitive treatments remain consistent with DESIGN.md; no new design tokens, fonts, images or component frameworks were introduced.

## Component provenance

21st CLI catalog search was attempted but required an existing authenticated account. No account configuration was changed. Public [shadcn Data Table](https://21st.dev/@shadcn/components/data-table) and [Command](https://21st.dev/@shadcn/components/command) candidates were inspected. A native semantic table is sufficient for six issues; importing a table framework would add unnecessary state machinery. The command-search interaction was adapted to the same permission-aware routes and typed fixture records.

For Expeditions, 21st CLI design context and review ran, and the existing native DataTable was retained. Catalog search remained unavailable without authentication. The generated `.21st` context does not detect the custom CSS token system; DESIGN.md and source tokens remain authoritative.

[shadcn Dialog](https://ui.shadcn.com/docs/components/radix/dialog) and the underlying [Radix Dialog primitive](https://www.radix-ui.com/primitives/docs/components/dialog) informed Overlay. The implementation composes Radix Dialog and Tooltip directly, retaining accessible titles, focus trapping, Escape dismissal, tooltip semantics and project-specific styling. These are local adaptations, not unmodified catalog installations.

## Validation

All 18 Vitest tests across three files pass. The eight existing journeys cover entry/role selection, cargo evidence, queue filters, global critical incidents outside a station filter, keyboard tabs/search/collapsed navigation, read-error retention, offline and partial coverage, loading/denied/empty states, role boundaries and exit-to-sunset session cleanup. Five expedition repository tests cover scope, persistence, save failures, duplicates, revision conflicts and lifecycle history; five UI journeys cover registry context, draft recovery, stale/error retention, complete creation with a date-only milestone and direct-route denial.

Browser validation uses the in-app browser's Playwright controls at 1366×768, 1440×900, 1920×1080 and 390×844. The visual pass identified and fixed legacy sidebar/row styling, short-viewport role-action placement, the white lookup result, and mobile table overflow. Mobile drawer focus is contained, the page behind it is inert, and Escape restores the menu button. The sun's phase is derived from the current route, with no timer-driven operational changes.

The production preview was also exercised through entry, refresh/session persistence, cargo lookup and exit-to-sunset. It reported no browser console warnings or errors. Search autofocus and return focus were verified in the browser, and mobile public entry has no horizontal page overflow.

Expeditions browser journeys covered registry query recovery, all eight contextual sections, all six creation steps, failed-save retry, editing, blockers, offline/stale states, keyboard access, smaller-laptop scrolling and archive/restore. The 1366×768, 1440×900, 1920×1080 and 390×844 viewport matrix found no page-level horizontal overflow; tables retain labeled scroll regions. Valid viewport captures under `.impeccable/review/` show the reachable lower rows and form actions. The finish review confirmed the final form alignment correction and returned ship. Full flow and capture evidence is in [expeditions-module.md](expeditions-module.md).

ESLint excludes vendored `.agents` skill tools. ESLint, TypeScript through the production build, all 18 Vitest tests and the production Vite build pass. The build reports a 510.41 kB initial JavaScript chunk warning; Expeditions pages and repository are lazy chunks, and broader foundation bundle optimization remains future work. Keyboard checks and accessibility linting provide a tested baseline; a dedicated screen-reader session and full WCAG audit were not performed. This is frontend evidence, not production operational or security certification.
