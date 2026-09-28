# Phase 09 — Frontend/backend integration

Status: planned; implementation is not complete.
Priority: P0. Owner: Frontend Lead and Backend Lead with disjoint ownership.

## Objective, prerequisites and ownership

Replace mock transport with real services while preserving frontend workflows and durable local state. Requires API checkpoint G.

Affected areas: HTTP adapters, session bootstrap, sync coordinator, canonical projections and end-to-end environment.
Agents/skills: Frontend Lead edits client; Backend Lead edits API; architect resolves contract changes; QA verifies.
Dependencies: existing runtime and test stack; no replacement framework. Pin compatible versions when implementation is authorized.

## Work sequence

- [ ] Add real transport behind the same services. Real mode cannot silently fall back to mock success after network failure.
- [ ] Login, fetch authorized bootstrap and persist allowed records before declaring offline-ready.
- [ ] Connect local outbox to push/pull; display pending, failed, conflicted, synchronized and reauthentication-required states truthfully.
- [ ] Reconcile canonical server state without erasing pending local projection. Maintain per-entity ordering and conflict blocks.
- [ ] Connect admin conflict comparison and version-checked resolution with reason/audit.
- [ ] Integrate server overdue alerts with local detection; use episode identity to avoid duplicate warnings and incidents.
- [ ] Integrate role changes, revoked access, session expiry, tombstones and unavailable providers.
- [ ] Preserve last-known incident context with source/freshness; never substitute mock coordinates for a missing real field.
- [ ] Exercise two independent browser profiles/devices against the same backend; two tabs sharing one database are insufficient proof of multi-device conflict.
- [ ] Remove fixture-only role controls from real authenticated routes; keep a separately labeled demo-mode build if needed.

## Verification and acceptance

- [ ] Client A offline movement survives reload; reconnect uploads delta once; client B observes it.
- [ ] Both clients edit the same base record; second replay conflicts visibly; admin resolves and both converge.
- [ ] Force timeout after server commit, resend same event and verify stock/actions remain single-applied.
- [ ] Expire session with pending work; reauthenticate same account and sync without loss.
- [ ] Permission revoked offline produces explicit rejection on replay, not unauthorized commit or silent deletion.
- [ ] Pull remote update while local change is pending; preserve both and show conflict rather than overwrite.
- [ ] Complete overdue incident and vehicle incident stories with real backend persistence.

## Exit condition

Checkpoint H: core journeys work with actual backend state and real multi-client evidence; mock behavior is visibly isolated.

## Risks and recovery

Swapping transport may reveal hidden UI assumptions. Fix the service contract/adapter rather than branching network behavior throughout components.

## Work excluded from this phase

Claiming two-tab tests prove independent-device behavior, broad UI redesign, native conversion or external integration rollout.

Return to [overall workflow](../../plan.md).
