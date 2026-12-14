# Expeditions implementation

This module extends the established POLARIS operational shell and the eight sections in `command-center-ux-architecture.md`. All identities, measurements, assessments, transitions and submissions are fictional demo information. No NCPOR policy or production readiness approval is implied.

## Routes and composition

- `/app/expeditions`: registry with All, Active, Upcoming, Completed and Archived views.
- `/app/expeditions/new`: resumable creation.
- `/app/expeditions/:expeditionId`: canonical detail entry.
- `/app/expeditions/:expeditionId/:section`: overview, plan, team, logistics, resources, operations, safety or activity.
- `/app/expeditions/:expeditionId/edit`: planning edits.
- The former `/app/module/expeditions` entry redirects to the registry while retaining query context.

The registry persists search, lifecycle, destination, lead, date overlap, assessment, blockers, sync, sorting and pagination in URL parameters. A composing query reference preserves rapid filter changes; browser Back updates the reference. Detail links retain the registry query. The expedition identity is explicit when opened outside a prior global filter. Saved records join the shell's permitted scope selector and global search by name/code.

The detail header separates lifecycle, phase and operational assessment. Overview gives safety exceptions, next milestones and station context priority; blockers and domain readiness occupy an optional rail. The eight contextual sections are navigation links with `aria-current`, not faux tabs. Planning and Operations offer a dense timeline and equivalent semantic schedule table. Teams, cargo and resources provide summaries and scoped links to their owning workspaces. Those destinations retain their existing future-module placeholders.

## Lifecycle and readiness

Lifecycle follows the IA: Draft → Preparing → Active → Closing → Closed, with an explicit Cancelled outcome. Archive is a separate reversible visibility attribute of a terminal demo record. Closed/cancelled/archived plans are readable; local history survives archive/restore. Confirmations name the expedition, transition, outstanding blockers and review outcome. Changing lifecycle does not resolve incidents, reserve inventory or satisfy prerequisites.

The fixture repository supplies assessments and available transitions. There are no percentage-based health calculations, activation thresholds, grace periods, medical policies, or automatic waivers. Demo activation checks only completeness of the supported mission fields. Institutional transition rules must be supplied and enforced by the eventual backend.

Readiness rows show domain, semantic assessment, explaining evidence, owner and link. The eight **operational summary domains** are fictional demo categories, not the institutional eight personnel clearance checks. The existing documents reference those eight checks without enumerating their criteria; restricted clearance detail is intentionally absent. New plans start unassessed even if all planning notes are filled. Missing coverage and stale observations cannot produce a current healthy assessment. Overdue observations are distinct from assignment and physical location; incident acknowledgement is distinct from resolution.

## Creation and editing

Six steps follow the IA: mission/dates, destinations/transport, leadership/team, cargo/resources, milestones/readiness, review. A plan captures name, stable code, objective, date range, primary/supporting locations, lead, domain planning notes and dated milestones with owners. Optional planning gaps remain visible on review. Milestones must have owners and valid calendar dates within the expedition range; this is form integrity, not operational policy. User-entered milestones preserve date-only semantics; fixture events that include time display UTC. Backend scheduling must supply actual time/window semantics.

Inputs survive step changes, validation and service errors. Planner recovery drafts are written to browser localStorage after changes, keyed by demo identity and expedition; a version mismatch prevents restoring an obsolete edit. Continue later retains a planner draft without creating an expedition. Save as draft records an incomplete named expedition; final creation produces Preparing. Exit handling offers Keep editing, Save draft & leave and Discard, with a browser unload guard and automatic draft recovery. Storage failure never claims a successful local save.

Admin creates; admin and the assigned commander edit plans and review lifecycle. Admin archives/restores authorized terminal records. Other roles inspect their assigned expedition. Role/scope/version checks run inside the demo repository, not just button visibility. Real authenticated grants and authorization must be enforced at the backend boundary.

## Data and recovery

`src/domain/expeditions.ts` defines the typed contracts and presentation-independent plan checks. `src/data/expeditions.ts` exposes list, detail, planning choices, save and lifecycle methods. List returns summaries, and detail source data is loaded on demand. `expedition-fixtures.ts` supplies six scenarios: critical Antarctic operations, warning Arctic operations, blocked upcoming planning, healthy coastal work, completed history and an archived record. Existing Command Center evidence supplies the shared Antarctic cargo, incident, station, resource and activity story.

Demo operational mutations persist in localStorage with attributed activity and optimistic versions. No server submission occurs. Malformed storage is reported without overwrite. Saved local fixture edits are explicitly marked local-only even when an earlier fixture sync timestamp exists. Same-device changes and browser storage events refresh indexes; lifecycle acceptance rechecks the version after its asynchronous read.

The existing Demo states control exercises loading, empty, read failure, denied, offline, stale, partial, syncing and sync failure. Read errors retain only the current expedition/role's previously loaded evidence. Direct initial error visits show a retry state. Denied/not-found reads remove evidence. A scoped workspace error boundary preserves the shell and offers reload; durable drafts remain available.

Offline operation shows a retained fictional snapshot and disables expedition record/lifecycle mutations. Planning drafts can be retained on this device; they are explicitly not an outbox or pending server delivery. There is no service worker, real cached transport, authenticated offline provision, conflict comparison UI, real synchronization or notification service. Version conflicts and simulated failed saves preserve form input.

## Reuse, responsiveness and accessibility

Reuses AppShell, semantic tokens, Manrope, Status, DataTable, Panel, Notice, DataState and the Radix-backed shadcn-style Overlay/Tooltip. WorkspaceErrorBoundary is the only new shared primitive. Feature-specific helpers cover readiness, freshness, blockers, timeline, activity and keyed repository reads. No new design tokens, decorative charts, maps, fonts, images or component frameworks were introduced. Pages are lazy-loaded; the expedition service is fetched asynchronously by the shell.

21st CLI design context and review ran; CLI catalog search was blocked by missing authentication. The public shadcn Data Table example was inspected. The existing native table matches this registry and avoids adding TanStack machinery. Existing local Radix dialog/tooltip adaptations remain authoritative; no catalog component was installed. Generated `.21st` context does not detect the custom CSS token system; DESIGN.md and source tokens remain authoritative.

At 1200px, optional registry date/readiness/update columns collapse. Labeled table scroll regions preserve keyboard access to essential columns. Below 1000px, the detail rail moves above the main content; below 760px, it stacks, form columns collapse, progress remains visible, and the existing mobile navigation drawer contains focus. Expedition routes retain mobile sync visibility and the shell's critical incident entry. No text is globally shrunk to force fit.

Forms use native labeled controls, required semantics, inline associated errors, first-invalid-field focus, step-heading focus, semantic fieldsets and explicit disabled feedback. Status labels include icons and text. Timeline dates use time elements; tables have captions and header scopes. Existing focus and reduced-motion rules are inherited. Dialogs trap focus, dismiss with Escape and restore focus. Ctrl/Cmd K opens the existing search; row links work with Enter.

## Backend integration still required

Replace the demo repository with authenticated APIs for scoped summaries/details, planning choices, supported fields, grants, configurable readiness criteria, lifecycle transitions, server-side validation, revision acceptance and attributed history. Supply structured transport/schedule windows and actual observation/receipt times. Connect source-module summaries and links to implemented Personnel, Logistics, Resources, Mission Operations and Safety screens. Implement account-isolated durable caches, outbox delivery, server receipts and conflict recovery before operational offline use. Clinical clearance details remain a separate restricted payload.

The next recommended module is People & Safety, prioritizing check-in accountability and canonical incident response, to complete the current critical operational story.

## Executed validation

ESLint, TypeScript through the production build, and all 18 Vitest tests across three files passed. The eight existing Command Center journeys still pass; five expedition repository tests exercise scope, persistence, offline/save errors, duplicates, revision conflicts and lifecycle history; five UI journeys cover registry context, draft recovery, stale/error retention, complete creation with a date-only milestone, and direct-route denial.

Actual in-app Playwright controls exercised the running Vite application, rather than relying on source inspection:

| Requested flow | Observed result |
| --- | --- |
| A: registry → search/filter → detail → return | Winter search and blocker filtering reduced the rows; detail return retained the query; name sorting worked. |
| B: contextual workspace | All eight sections opened; schedule Timeline/List views, personnel, logistics, resources, safety and activity rendered. |
| C: create and review | Created EXP-LARSEN-27 through all six steps, including a date-only research milestone. A simulated failed save preserved inputs; retry persisted a local demo record. Subsequent plan editing saved. |
| D: warnings and blockers | Winter transport blocker and Antarctic critical incident/dependency evidence remained visible with ownership and source links. |
| E: offline/stale/recovery | Offline disabled record/lifecycle actions. Stale readiness labels could not imply current health. SPA read failure retained loaded evidence. Loading, empty, and invalid-ID states rendered. |
| F: keyboard | Enter opened expedition row links; Ctrl K searched the new expedition by code; Escape restored search focus. Mobile drawer keyboard opening/dismissal worked. |
| G: smaller laptop | Registry, detail, schedule and creation were inspected at 1366 × 768. Lower registry rows and form actions remained reachable by normal scrolling. |

Archive and restore were additionally confirmed for the completed survey fixture; attributed local history remained available. The shell scope selector and workspace search indexed the newly created expedition. Command Center remained functional in the browser.

The viewport matrix covered 1366 × 768, 1440 × 900, 1920 × 1080, and 390 × 844. Read-only DOM measurements found no page-level horizontal overflow for registry, detail or creation in the tested matrix. Mobile sync and the critical entry remained available. Tables retain their own labeled scroll regions.

Evidence lives under `.impeccable/review/`. Browser full-page capture artifacts at two desktop sizes were superseded by actual viewport `*-top.png`, `*-content.png` and `*-bottom.png` captures. The latter show real scroll positions and reachable lower content. These are the authoritative captures for registry 1366/1440, schedule 1366/1440, and form 1366. Other viewport captures remain valid.

Impeccable's mechanical detector returned no findings. The 21st CLI review inspected seven feature/style files and returned no findings. Independent finish review compared the screenshot matrix against the incumbent Command Center and found one paired form-control alignment issue. Adding `align-content: start` to the field grid kept desktop controls at matching 42px heights; desktop/mobile recaptures confirmed it. The reviewer scored that sole fix resolved and returned `ship`, with no prior material findings left open. Keyboard checks and ESLint accessibility rules establish a tested baseline; a dedicated screen-reader session and full WCAG audit were not performed.

The Vite production build still reports a roughly 510 kB initial JavaScript chunk warning. Expedition pages and repository are separate lazy chunks; broader foundation bundle optimization remains future work. Test/browser outcomes validate this fictional frontend, not real operational authorization, readiness policy or server delivery.
