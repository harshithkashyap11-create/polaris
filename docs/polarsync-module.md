# PolarSync demo module

## Route and purpose

`/app/sync` is the operational sync workspace. The existing utility navigation and top bar lead to it. URL `section`, `q`, `module`, `operation`, `scenario`, expedition and location parameters keep section, filters, selected evidence and scope recoverable through browser navigation. Sections are Overview, Pending operations, Failed operations, Conflicts, Stale data, Sync history and Connectivity.

The page reuses the POLARIS shell, `Status`, `Panel`, `DataTable`, `DataState`, `Notice` and Radix-backed `Overlay`. It adds only sync-specific composition and data contracts. The compact status strip separates the browser's actual online/offline signal from an explicitly fictional synchronization assessment. `navigator.onLine` cannot establish API reachability.

## State semantics and source boundary

`src/domain/sync.ts` defines presentation-facing operation, dataset, history and source-report records. `src/data/sync.ts` owns all fixture values and the preview retry delay. No frontend freshness threshold, retry schedule, retry limit, queue priority or conflict policy is inferred. Dataset freshness comes from fixture states. Displayed age is elapsed time between a supplied last exchange and the fixture's source update, not a stale classification.

The default fixture agrees with the Command snapshot's two pending and one failed sample operations. Its separate conflict and dataset reports explain additional attention. Sample conditions provide no exceptions, more pending field work, a paginated large queue, and a recovered exchange. Shared Demo states provide loading, empty, read error, offline, stale, partial, denied, syncing and failed exchange previews. All operation IDs, station reports, versions, history and outcomes on this route are fictional. They are not read from the current device, the other module demo stores or a server.

Pending means a sample local action has no confirmed remote receipt. In particular, a locally completed check-in remains `completed locally · sync pending`; it is not marked missed solely because delivery is pending. A failed exchange retains its original sample operation. An authorized Admin, Commander or Logistics demo role can preview a retry after a specific confirmation. The preview returns to failed and never claims delivery. Conflicts show local and server example values side by side; resolution controls are absent because no version-checked conflict API exists. Other roles can inspect permitted sample evidence but cannot preview a retry. These are interface permissions only; there is no production authorization service.

The related-workspace links lead to Cargo, Resources or People & Safety. Cargo's full operational module and incident response remain contextual foundations; Resources and Personnel + Check-ins have working demo routes. These links do not assert a shared outbox between modules. The top status overlay links to this workspace, and the global indicator labels device connectivity and demo sync explicitly.

## Backend work required

Before operational use, implement account-scoped durable local records and an atomic outbox; a single coordinator; authenticated push/pull/bootstrap APIs; per-operation acknowledgements, idempotency and ordered replay; retry eligibility and policy; server-defined freshness and station coverage; versioned conflicts and audited authorized resolution; protected payload projection; and a true history endpoint. Then replace `demoSyncRepository` through the service boundary and prove consistency with cargo, inventory, personnel, check-ins and incidents. Existing localStorage demo records and planning drafts are not that outbox.

## Verification

`tests/browser/polarsync.spec.ts` uses Playwright against Vite. It exercises healthy and attention samples, pending check-in detail, module filtering, a paginated backlog, failed-operation retry preview, conflict comparison, stale data, offline and connectivity distinction, history, keyboard sheet access, and existing Command Center, Expeditions, Resources, cargo lookup and Check-ins routes. It checks 1366×768, 1440×900 and 1920×1080 for page overflow. An axe scan of the PolarSync workspace found no automated WCAG A/AA violations; this is not a complete screen-reader audit. A separate visual pass captured 1440×900 and 390×844; tables scroll within labeled regions and neither viewport had page-level horizontal overflow. TypeScript, lint, existing unit tests and production build are reported in the task handoff.

21st catalog search was attempted but required a signed-in account. No component was installed. The existing native table and Radix dialog were the appropriate project primitives. The project `DESIGN.md` and CSS tokens remain authoritative.
