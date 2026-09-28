# Phase 11 — Integrated testing and acceptance evidence

Status: planned; implementation is not complete.
Priority: P0. Owner: QA Reviewer.

## Objective, prerequisites and ownership

Prove the actual release against the PRD with the agreed platform/camera amendments. Requires integration and security gates. Earlier phases already include scoped tests.

Affected areas: test suites, seed/scenario utilities, TESTING.md and acceptance evidence ledger.
Agents/skills: QA owns evidence; frontend/backend owners fix defects; no concurrent shared-file editing.
Dependencies: Vitest, React Testing Library, Playwright, axe, pytest and target devices; reuse established tools. Pin compatible versions when implementation is authorized.

## Acceptance ledger

Every row must record revision, environment, reproducible steps, observed result and artifact/test reference. Status is unverified until evidence exists.

| Criterion | Required proof / amended interpretation |
|---|---|
| AC-01 | Real login; permitted dashboard/actions; direct forbidden API denial, not mock role selection |
| AC-02 | Admin creates expedition with full baseline, assignments and milestones; persisted after reload |
| AC-03 | Cargo creation, unique identifier/QR association and valid lifecycle movements |
| AC-04 amended | Known identifier entered manually resolves offline within 2 seconds on target device; original camera requirement deferred to V2 |
| AC-05 | Cargo/inventory/assets are separate records with valid handling classes |
| AC-06 | All eight readiness checks; missing item warning; audited nonblocking assignment; restricted details denied |
| AC-07 | Full check-in payload saved offline with mission-specific next expected time |
| AC-08 | Overdue episode creates alert; can create missing-team incident with context; no duplicate incident |
| AC-09 | Vehicle breakdown opens, receives chronological actions and resolves with owner/time/note |
| AC-10 amended | IndexedDB entity/outbox survives browser restart until acknowledged/resolved; original Android SQLite proof deferred |
| AC-11 | Reconnection sends pending deltas and retries safely after ambiguous server response |
| AC-12 | Independent clients conflict; admin resolves explicitly; no silent last-write-wins |
| AC-13 | Stock/rate/threshold changes yield deterministic runway; units and zero rate tested |
| AC-14 | Delayed cargo explains complete cargo→equipment→task→objective→team path |
| AC-15 | Vessel/cargo milestone change propagates affected dates while preserving baseline |
| AC-16 | Command screen answers all five questions using actual module state |
| AC-17 amended | Required PWA workflows work with physical network disabled after complete bootstrap; first visit excluded explicitly |
| AC-18 | Every demo-critical mutation has actor/device/time/result audit evidence |

Do not report unchanged Android/camera criteria as passed by browser/manual-entry evidence. All other criteria retain their behavior scope.

## Test layers

- Unit: runway, thresholds/units, readiness, overdue episode rules, dependency graph/cycle/date propagation and sync state transitions.
- Component: form validation/errors, accessible controls, role-sensitive actions and data freshness.
- Repository integration: transaction failure, restart, migrations, quota error, outbox ordering, account isolation and pending projection reconciliation.
- Backend: authorization/object scope, data validation, concurrency, idempotency, cursor/tombstones and worker restart.
- E2E: all six persona journeys plus two independent clients, offline/reconnect/restart, server failure and service-worker update.
- Manual device: install/launch, keyboard, safe areas, real network outage and screen reader.
- Visual: limited approved snapshots of command, team incident, lookup and conflict states; avoid brittle snapshots of every component.

## Edge-case inventory

- [ ] No/slow/flapping network; server unavailable despite online browser; request timeout after server commit.
- [ ] First load offline; incomplete cache; unknown identifier vs uncached identifier; stale snapshot.
- [ ] Expired/revoked session; switched account; changed permissions while offline; pending unauthorized replay.
- [ ] Duplicate click/replay; reordered events; stale conflict resolution; partial batch acceptance.
- [ ] Deleted/tombstoned record; invalid route/ID; empty expedition; missing required field; malformed API payload.
- [ ] Clock skew, UTC date boundary, changed interval, late safe check-in, repeated overdue evaluation.
- [ ] Zero/negative rate or stock, mixed units, thresholds boundary; graph cycle/shared dependency.
- [ ] Large text/name/note, 320px screen, large desktop, keyboard-only use and reduced motion.
- [ ] Unsupported browser/storage, quota failure, private mode, app update/migration with pending events.
- [ ] Permission denied for optional location/notifications; textual/manual fallback.
- [ ] Mock provider unavailable; no translation/AI dependency can interrupt V1.
- [ ] Broken noncritical image; error boundary recovery; unsaved form navigation.

## Regression discipline

Run the bounded release suite against a fixed candidate. After fixes rerun affected checks and the smoke journey; broaden only when the change affects shared behavior. Record failures and limitations instead of manipulating fixtures to make the report green.

## Verification and acceptance

All ledger rows have appropriately scoped evidence. No critical data-loss, authorization, sync or incident-flow defect remains. A test pass counts only if the test actually exercises the requirement.

## Exit condition

Checkpoint I: amended V1 acceptance is demonstrated and original-deferred requirements are clearly listed; all remaining issues have severity and release disposition.

## Risks and recovery

Testing one browser, one client or mocked APIs cannot prove cross-device synchronization or phone behavior. Keep evidence scopes precise.

## Work excluded from this phase

Unbounded test expansion, implementation-mirroring tests, benchmarks without a concrete risk or claiming verification from screenshots alone.

Return to [overall workflow](../../plan.md).
