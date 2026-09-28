# Phase 06 — Frontend quality gate

Status: planned; no implementation completed by this document.
Priority: P0. Owner: Frontend Lead.

## Objective, prerequisites and ownership

Prove the frontend is stable enough to integrate without redesigning its workflows. Requires PWA/offline checkpoint E.

Affected areas: feature error boundaries, validation, state UX, contract tests, quality documentation and CI.
Agents/skills: QA/Security and UX reviewers read-only; Frontend Lead fixes findings.
Dependencies: existing test stack; MSW Node handlers for transport faults; no new runtime framework. Add dependencies only when this phase needs them; pin compatible versions and commit the lockfile.

## Work

- [ ] Audit every route against Phase 02 and every persona journey against Phase 03.
- [ ] Add route-level error boundaries and normalized user-facing failures without exposing stack traces.
- [ ] Verify loading, partial, empty, offline, stale, forbidden, missing and recoverable-error states.
- [ ] Validate transport responses at the boundary. Malformed/partial records fail visibly; missing fields do not become misleading zeros.
- [ ] Cancel obsolete searches/requests; debounce search; use stable sort and bounded results.
- [ ] Verify double-submit prevention, dirty-form handling, success announcements and retry controls.
- [ ] Audit for unsafe HTML, exposed secrets, production-enabled mock controls and medical detail in general datasets.
- [ ] Record actual commands/results in TESTING.md with build revision, browser and scenario. A checklist alone is not evidence.
- [ ] Keep mock and real contracts identical; simulate transport replacement in one vertical feature without editing its presentation layer.

## Frontend gate checklist

- [ ] All required screens and navigation exist.
- [ ] Major flows work with mocks; forms validate and retain errors/drafts.
- [ ] Mobile widths, keyboard navigation and basic accessibility pass.
- [ ] No major console errors, unhandled rejection or obvious overflow.
- [ ] PWA install, offline reload and pending work survival pass.
- [ ] No secrets or sensitive cache payloads.
- [ ] Lint, typecheck, unit/component/journey checks and production build pass.
- [ ] No false claims of secure auth, successful real sync or live integrations.

## Verification and acceptance

Run the frontend gate once against the release candidate, reproduce every blocking finding and rerun only affected checks after fixes. Include browser storage inspection, direct deep links, stale offline startup and an update containing queued writes.

## Exit condition

Checkpoint F: every frontend gate has evidence and no blocking issue remains. Only now begin substantial backend implementation; architecture/security constraints have already shaped the frontend.

## Risks and recovery

Polished mock flows can hide contract drift. Make data and error contracts executable and retain explicit mock labels.

## Work excluded from this phase

Unrelated refactors, additional personas/features, production sign-off or backend implementation inside this phase.

Return to [overall workflow](../../plan.md). Failed gates return to this phase's implementation owner; they do not silently become completed work.
