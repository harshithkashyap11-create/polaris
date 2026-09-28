# Phase 03 — Complete frontend user journeys

Status: planned; no implementation completed by this document.
Priority: P0/P1. Owner: Frontend Lead.

## Objective, prerequisites and ownership

Connect screens into coherent workflows using a replaceable mock transport. Requires core screens and their service contracts.

Affected areas: feature services, domain rules, mock adapters/scenarios, local repository interface and journey tests.
Agents/skills: Frontend Lead; QA reviewer; frontend-a11y.
Dependencies: existing stack; Dexie when persistent local transactions begin; MSW only for Node-side HTTP tests initially. Add dependencies only when this phase needs them; pin compatible versions and commit the lockfile.

## Ordered tasks

- [ ] Establish immutable fictional seed: 1 Bharati-focused expedition, 32 people, 4 teams, 6 missions, 100 cargo, 10 containers, 30 assets, five critical resource categories and at least three complete dependency chains.
- [ ] Fixture dates are relative to an injected clock so overdue scenarios remain reproducible. Default clock is actual UTC; scenario time advancement is visibly demo-only.
- [ ] Route all changes through domain commands; return validation/error results rather than mutating fixture arrays inside components.
- [ ] Local command interfaces are designed for entity + outbox + local audit in one transaction. Add durable adapter by Phase 05.
- [ ] Mock transport supports latency, empty results, validation failure, 401, 403, 404, conflict, 500, timeout, malformed/partial payload and network loss.
- [ ] Keep demo scenario controls outside operational screens. Real-backend builds cannot enable role switching by a browser query parameter.
- [ ] Use one retry/outbox owner. Do not add a second TanStack mutation queue or service-worker replay queue.

## End-to-end journeys by persona

1. **Admin:** enter demo profile → create expedition baseline → assign commander/people/missions/milestones → inspect readiness warnings → manage permitted users → resolve a mock conflict → inspect audit.
2. **Commander:** command overview → overdue Team Alpha → last-known location/time, vehicle, battery, weather and mission → open incident → assign owner → append action → resolve with note → return to changed command overview.
3. **Logistics:** register cargo → generate identifier/QR label → assign container → progress valid lifecycle → enter identifier offline → change location/handling issue → inspect pending movement → adjust inventory → inspect runway and mission impact.
4. **Safety/Medical:** open readiness list → review eight checks → edit restricted clearance view → record warning/acknowledgement → verify command role sees only readiness summary → assist incident response.
5. **Scientist:** assigned mission → required equipment and cargo → inspect delay path → see updated milestone/team impact → submit permitted team check-in.
6. **Field:** open assigned team → fill complete check-in with manual coordinates if needed → commit locally → see next expected time and pending status → reopen record → report vehicle breakdown → view assigned incident timeline.
7. **Sync/admin:** device A and B edit the same base version → mock transport exposes conflict → user sees own pending/conflicted state → admin compares versions → chooses explicit resolution → audit and local projection update. This previews behavior; real proof belongs to Phase 09.

## Deterministic domain rules

- Cargo lifecycle follows the PRD order; terminal consumed/deployed/returned states apply to appropriate objects. Damage is a recorded issue, not an arbitrary lifecycle skip.
- Store stock/consumption in normalized units. Reject negative stock/rates; zero consumption displays “No consumption rate” rather than an invented finite runway. Zero usable stock is critical.
- Thresholds require nonnegative critical < warning. Classify critical at or below critical, warning at or below warning, otherwise safe. Preserve the inputs and policy version used.
- Model dependencies as a directed acyclic graph; reject cycles. Preserve planned dates; calculate impacted dates and explain each traversed path. A shared downstream node appears once in summary, with its contributing paths available.
- Next check-in derives from mission interval; record the source interval. Evaluate overdue at now > next expected time. An explicit configurable grace may be zero in the fictional demo; do not claim operational doctrine.
- Overdue alert key includes team and missed expected-time episode. Repeated evaluation does not create repeated incidents. A late safe check-in updates context but does not silently resolve an active incident.
- Check-in and incident action records are append-oriented. Resolution requires an authorized actor and a note.
- Never interpret missing location/network as proof the team is safe or in distress; show missing/stale/overdue context explicitly.

## Forms, loading and failure behavior

Prevent double submission using command IDs and pending controls. Save confirmation distinguishes “Saved on this device” from “Synchronized”. Preserve drafts and scroll to the first field error. Local transaction failure leaves the old state intact and does not display success. Domain records can render from cache immediately while sync progress appears separately.

## Verification and acceptance

- [ ] Run every persona journey with normal and failure scenarios.
- [ ] Verify the two memorable stories: overdue-team response and offline identifier lookup.
- [ ] Assert duplicate submit creates one event; failed write does not claim success.
- [ ] Unit-test runway boundary/units, overdue boundary/late check-in, dependency cycle/shared-node/date propagation.
- [ ] Verify navigation returns to updated data, including refresh once persistence is enabled.
- [ ] Screenshot the critical command/team/incident/cargo states for later comparison.

## Exit condition

Checkpoint C: all major flows work with mocks; failures preserve user work; interfaces can swap transport without editing screen logic.

## Risks and recovery

Mocks can diverge from future API and create false confidence. Keep shared schemas/fixtures and run identical contract cases against the real service later.

## Work excluded from this phase

Claims of real authentication, real multi-device sync, uninterrupted background emergency monitoring or external integrations.

Return to [overall workflow](../../plan.md). Failed gates return to this phase's implementation owner; they do not silently become completed work.
