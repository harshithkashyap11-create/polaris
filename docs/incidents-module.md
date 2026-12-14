# Incidents and emergency response frontend

**FRONTEND DEMO ONLY.** The records and people are fictional. No server incident handling, real synchronization, notification delivery, emergency dispatch, or safety assessment exists.

## Routes and navigation

| Route | Purpose |
| --- | --- |
| `/app/people/incidents` | Incident response queue, URL filters and sort, active/history views |
| `/app/people/incidents/new` | Short local report form |
| `/app/people/incidents/:incidentId` | Response detail, timeline, context and authorized demo actions |
| `/app/alerts` | Alert signals, source state and separate acknowledgement |

The existing People & Safety contextual link and legacy `/app/module/people?section=Incidents` URLs lead to the canonical incident route. The existing global critical indicator and emergency drawer remain the critical entry. Command Center receives active incident rows from the incident repository; resolving an incident removes it from its active attention queue after the local fixture refresh. Alert navigation leads to the Alerts page, while the existing bell opens a compact tray.

## Operational model

An alert is an attention signal linked to a source. An incident is a managed response record. Acknowledging either records notice only. Response ownership, chronological actions, resolution and closure remain separate. Incidents use `Reported → Acknowledged → Responding → Monitoring → Resolved → Closed`; Monitoring is optional. Reopen returns to Responding and appends a reason without deleting prior resolution or closure events. The repository requires a written outcome for resolution and a review note for closure.

Default queue order is severity, unacknowledged first, then oldest report, then ID. Search covers ID, summary, team, asset, location and lead. Filters cover severity, status, type and delivery; views cover active, unacknowledged, assigned to the current demo name, monitoring, resolved and closed. The table retains a visible location or explicit Unknown, age, owner, latest update, next action, freshness and delivery. On mobile the queue becomes an ordered record list with those key facts.

## Fixture stories

- **INC-026 / vehicle:** Snowcat-02 (`AS-002`) is immobilized on a field route near Bharati. Team Alpha has four personnel reported sheltered. The fixture includes acknowledgement, assignment to R. Nair, several response events, the linked mission and the next radio contact review. The linked asset remains an independent resource record.
- **INC-027 / overdue team:** Team Delta’s expected 06:00 UTC report is absent in the retained fixture. The last received check-in is 05:30 UTC from the Maitri survey route; six personnel are affected. The incident begins critical, unacknowledged and unassigned as a fixture assessment, while communications delay remains possible. Its context shows the mission, expected and last check-in, last reported location and observation age, and unknown vehicle/battery data. A later check-in observation updates the last-known context and appends history; it does not resolve the incident.
- **INC-028 / logistics:** Sensor package `CG-047` is delayed and linked to a mission prerequisite. The cargo/operation modules remain the source of their own detail.
- **INC-029 / monitoring, INC-030 / resolved, INC-031 / closed, INC-032 / failed local delivery:** These exercise history, stale/unknown context and delivery presentations.

The quick report leaves incident location Unknown unless the reporter chooses a location, even when global scope is set. It shows a stable local `INC-###` ID after save. A repeated report for the same active team/type/expedition is appended as a linked report to the retained master incident. New reports can be opened from alert context. The duplicate rule is an illustrative fixture episode match, not a production deduplication policy.

## Local storage and delivery

`src/data/incidents.ts` exposes a replaceable `IncidentRepository` and stores demo changes under `polaris-demo-incidents-v1` in browser localStorage, with an in-memory fallback. Every action appends an attributed event and retains earlier events. New actions show Pending sync; the Failed scenario keeps the text locally and marks simulated delivery failed, with a local retry that returns to Pending. Partial scenario labels a conflict for review. Fixture records say Synced demo fixture. No state implies a server receipt. Offline records remain readable and permitted edits stay device local. Refreshing Command Center rereads the same frontend repository. There is no transport or cross-device collaboration.

Alert acknowledgement updates only the alert. The related incident, overdue check-in, cargo delay, runway signal or sync failure remains unchanged. An incident-origin alert is shown as source cleared when its incident is resolved; a check-in-origin alert is not cleared by incident resolution. Reopening the incident restores its incident-origin alert. Alert history is illustrative, not an audited notification service.

## Demo permissions and privacy

Admin, commander and medical roles can manage incident response in their demo expedition scope; logistics can manage vehicle and logistics incident types. Field and scientist roles can report within their assigned expedition but cannot acknowledge or resolve. Admin can inspect and report across supplied expeditions. Alert acknowledgement is available to admin, commander, medical and logistics roles. These are frontend capability checks only. The screens show operational identity and count, with no restricted medical or clearance detail.

## UI and accessibility

The module uses the existing AppShell, Status, Notice, Panel, DataTable and Radix Overlay primitives. Incident-only CSS inherits the POLARIS navy/cyan tokens. The queue uses semantic table markup, visible focus, labelled filters and stable URL state. The response timeline is an ordered list. Outcome and reopen forms show associated errors and preserve input after validation failure. Status messages announce local changes; the shared dialog traps and restores focus. The compact mobile queue keeps severity, status, location, age, owner and next action visible without horizontal page overflow. Critical context and next action precede the timeline.

## Verification performed

- `npx vitest run src/data/incidents.test.ts ...` exercised lifecycle semantics, priority, append history, duplicate linkage, unknown location, late check-in, delivery, alert independence and permissions.
- `npx playwright test tests/browser/incidents.spec.ts --workers=1` exercised queue search/filters/sort, detail/back state, alert acknowledgement, acknowledgement/assignment/action/monitor/resolution/closure/reopen, quick report, duplicate report, failed and offline delivery, global critical entry, Command Center reflection, keyboard dialog focus, and responsive layouts at 1366×768, 1440×900, 1920×1080 and 390×844. Axe checks cover queue, detail, report and alerts for serious/critical violations.
- Impeccable detector: no findings. 21st review: zero findings. 21st component search required authentication and supplied no component.

## Limits and future contracts

This demo does not implement policy thresholds, escalation recipients, live location, external communication, delivery acknowledgement, server arbitration, notification fan-out, real role enforcement or emergency dispatch. Absolute times are UTC; relative age is calculated from the browser clock against fictional 29 September 2026 fixture times. Asset/cargo/mission links inspect the existing frontend routes and do not update their source data. A production backend needs incident/version/event contracts, scoped grants, source alert linkage and clearance rules, outbox and conflict resolution, delivery receipts, audit/event identity, notification policy and secure restricted-data boundaries.

Shared files changed to integrate the module: `src/app/App.tsx`, `src/app/AppShell.tsx`, `src/app/ShellOverlays.tsx`, `src/app/navigation.ts`, `src/app/operations.tsx`, `src/features/command/CommandPage.tsx`, `src/features/command/IssueDetail.tsx`, `src/features/command/ModuleFoundationPage.tsx`, `src/features/personnel/PersonnelUI.tsx`, `src/features/personnel/PersonnelDetail.tsx`, `src/data/command.ts`, `src/data/personnel-fixtures.ts`, `src/main.tsx`, and two existing tests. Each edit is a route, link, snapshot bridge, or fixture alignment; no shared visual tokens or Mission Dependencies implementation were changed.
