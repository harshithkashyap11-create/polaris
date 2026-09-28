# Phase 02 — Core frontend screens

Status: planned; no implementation completed by this document.
Priority: P0/P1. Owner: Frontend Lead.

## Objective, prerequisites and ownership

Create every V1 screen with realistic fixtures and explicit states. Requires Checkpoint A; routes, tokens and service interfaces are established.

Affected areas: feature route modules, app navigation, fixtures and shared controls.
Agents/skills: Frontend Lead; frontend-design/frontend-a11y; UX reviewer read-only.
Dependencies: existing foundation; React Hook Form + Zod for forms; focused dialog primitives; a QR rendering library only for printable labels. Add dependencies only when this phase needs them; pin compatible versions and commit the lockfile.

## Ordered work

- [ ] Implement screens in demo order: command → teams/check-ins → incidents → lookup/cargo → sync → remaining modules.
- [ ] All six roles use one shell with different home content and permitted actions. Admin gets separate management routes, not a duplicate UI framework.
- [ ] Every list supports search, appropriate filters, sort and pagination through its service contract. Use local equivalents for cached records.
- [ ] Show UTC, data age, fictional-data label and pending/conflicted state where relevant.
- [ ] Keep clearance notes out of commander/admin fixtures unless the account also has the medical capability.
- [ ] Validate forms, prevent double submissions, preserve drafts on errors and announce field errors.
- [ ] Use route-level lazy loading; no placeholder buttons that silently do nothing.

## Screen inventory

Abbreviations: A Admin, C Commander, L Logistics, M Medical/Safety, S Scientist, F Field. “All” means authenticated users within authorized expedition scope. Domain permissions are specified in Phase 10.

Layouts: P public entry; O operational shell; D focused detail/form inside O; A administrative shell variant.

State profiles apply to every route below:
- **List:** skeleton rows; actionable empty state respecting create permission; retry/error with cached snapshot when available.
- **Detail:** section skeleton; missing/deleted record state with back link; forbidden is distinct from missing; stale local data labeled.
- **Form:** defaults/loading; field/server validation; retained draft on save failure; disabled duplicate submit; dirty-navigation confirmation.
- **Dashboard:** meaningful zero-state and setup link; panel-level loading/errors without blanking the entire page.
- **Utility:** clear explanation, next action and focusable return link; no indefinite spinner.

Each route inherits its profile's loading, empty and error behavior. Each row defines the exception or offline restriction.

| Screen / route | Roles; layout; profile | Purpose and primary / secondary actions | Required data / components | Mobile and offline behavior |
|---|---|---|---|---|
| Welcome `/` | Public; P; Utility | Enter demo/login; learn project context | Brand, release status; primary action | One screen, no long marketing funnel; cached shell after first visit |
| Login `/login` | Public; P; Form | Sign in; recover through admin contact | Credentials/session; labeled inputs | Keyboard-safe; real first login requires network; demo profile selection explicitly labeled |
| Workspace `/app` | All; O; Dashboard | Role home; choose expedition | Authorized expeditions, role | Large selector; cached authorized expedition only |
| Command `/app/expeditions/:e/command` | A,C; O; Dashboard | Assess five questions; drill into alert | Teams, runway, cargo, incidents, sync | Prioritized stack; cached time labeled |
| Expeditions `/app/expeditions` | All scoped; O; List | Open; A creates | Expedition summaries; filters/list | Offline cached list; no data invites A setup |
| Expedition create `/app/expeditions/new` | A; D; Form | Create full expedition | Mission/dates/commander/station/transport/supplies | Multi-section form; local draft, publish online |
| Expedition detail/edit `/app/expeditions/:e/settings` | A edit; C view | Maintain baseline; assign | Expedition, people, supplies | Collapsible sections; cached reads, offline draft |
| Timeline `/app/expeditions/:e/timeline` | A,C edit; L,S relevant view | Change milestone; inspect propagation | Milestones, dependency edges | List alternative to chart; queued operational updates |
| Missions `/app/expeditions/:e/missions` | All scoped; O; List | Open mission; A,C create | Missions and team summaries | Compact list; cached data |
| Mission detail/edit `/app/expeditions/:e/missions/:id` | All scoped read; A,C edit | View objective; configure interval/assignments | Tasks, teams, equipment, dates | Sections and sticky action; queued edits except access grants |
| Dependency impact `/app/expeditions/:e/impact/:id` | A,C,L,S scoped; D; Detail | Explain affected path; open related entity | Graph edges, dates, reasons | Text path works without graph; deterministic cached calculation |
| Cargo `/app/expeditions/:e/cargo` | A,C,L; O; List | Find cargo; L/A create | Cargo, containers, statuses | Rows become cards; search cached records offline |
| Cargo create/edit `/app/expeditions/:e/cargo/new`, `/:id/edit` | A,L; D; Form | Register/edit; save draft | Quantity, weight, dimensions, handling, priority, destination | Numeric keyboards, labeled units; queued local writes |
| Cargo detail `/app/expeditions/:e/cargo/:id` | A,C,L; S linked; D; Detail | Move/receive; flag damage, QR label | Lifecycle, location, container, audit/dependencies | Sticky permitted action; cached read and queued movement |
| Lookup `/app/lookup` | All scoped; O; Form | Enter identifier; open record | Identifier index; search field/result | Large entry field; exact offline lookup; uncached differs from nonexistent |
| Containers `/app/expeditions/:e/containers` and `/:id` | A,C,L; O/D; List/Detail | Open; A/L assign contents | Container manifest, cargo | Item list; queued permitted changes |
| Inventory `/app/expeditions/:e/inventory` and `/:id` | A,C,L; M medical supplies; O/D | Adjust stock; inspect movement | Stock/batch/unit/expiry/rate/reserve | Labeled adjustment form; local transaction/outbox |
| Assets `/app/expeditions/:e/assets` and `/:id` | A,C,L; S/F assigned view | Assign/maintain; change location/condition | Equipment, handling, maintenance, owner | Readable detail and actions; queued changes |
| Supply runway `/app/expeditions/:e/runway` | A,C,L; M relevant read; O; Dashboard | Inspect remaining days; configure policy A/C | Stock, consumption, thresholds | Accessible numeric list; local deterministic values |
| Personnel `/app/expeditions/:e/personnel` and `/:id` | A,C,M; S/F own/team summary | Inspect readiness; assign A/C | Operational profiles, eight readiness flags | No sensitive notes in general route; cached minimal summary |
| Clearance `/app/expeditions/:e/personnel/:id/clearance` | M only; D; Form | Review/update clearance; acknowledge | Restricted notes/clearance fields | Separate payload; no persistent sensitive browser cache in V1 demo architecture |
| Teams `/app/expeditions/:e/teams` and `/:id` | All scoped; O/D; List/Detail | Assess team; check in or open incident | Team, mission, latest check-in, expected time | Last-known context before optional map; offline available |
| Check-in `/app/expeditions/:e/teams/:id/check-in` | Assigned F/S; C/M authorized on behalf | Submit; use last context | Full PRD payload, interval/device | One-column form, manual GPS fallback; queued locally |
| Incidents `/app/expeditions/:e/incidents` | A,C,M manage; L vehicle; S/F related | Open/triage; filter | Incidents, severity, ownership | Severity text and compact rows; cached list |
| Incident create `/app/expeditions/:e/incidents/new` | Any scoped reporter | Report overdue/vehicle issue | Type, team, context, mission, severity | Defaults from context; queued create with stable ID |
| Incident detail `/app/expeditions/:e/incidents/:id` | Authorized scoped roles; D; Detail | Add action/assign/resolve; inspect timeline | Last check-in, location, weather, owner/actions | Critical context first; offline timeline append |
| Alerts `/app/expeditions/:e/alerts` | All scoped; O; List | Open actionable issue; acknowledge if permitted | Overdue/runway/delay/readiness/conflict | No alert means explicit healthy/unknown summary; cached stale marker |
| Sync `/app/sync` | All own-device; O; List | Sync/retry; inspect pending/failed | Outbox, status, last contact | Visible statuses; offline retries explain network requirement |
| Conflicts `/app/admin/conflicts` and `/:id` | A; A/D; List/Detail | Compare and resolve | Base/local/server state, actors/versions | Stacked comparison; online resolution only |
| Users `/app/admin/users` | A; A; List/Form | Create/disable/assign scope | Users, roles, expedition grants | Online-only mutations; never editable role self-selection |
| Audit `/app/admin/audit` | A; C expedition-limited view | Review/filter; export permitted subset | Actor/time/device/change/result | Mobile rows; cached limited non-sensitive subset |
| Providers `/app/admin/providers` | A; A; Utility | Inspect mock provider capability/status | GeM/doc/identity/signature metadata | Explicit Mock/Sandbox labels; no credentials in browser |
| Settings `/app/settings` | All; O; Form | Preferences/storage status; session actions | Device ID, locale, storage, sync | Offline settings local; logout protects unsent work |
| Forbidden `/forbidden`, missing `*`, offline help `/offline` | Public or session-aware; Utility | Recover navigation/reconnect | Safe status text | Cached fallback; no disclosure of unauthorized record metadata |

Route groups with create/update dialogs must use the same form behavior as dedicated form routes. Editing a selected record must preserve a meaningful deep link and browser Back behavior.

## Verification and acceptance

- [ ] Every inventory row has a implemented route or explicitly tracked dialog; no orphan screen.
- [ ] Every route has permission, loading, error and empty behavior from the matrix.
- [ ] Forms validate UTC dates, quantities/units, battery range and required assignments.
- [ ] Deep links, Back, unknown IDs and unauthorized navigation work.
- [ ] Review fixture data for medical-detail leaks and internal developer copy.
- [ ] Component tests cover form validation and permission-sensitive actions.

## Exit condition

Checkpoint B: all required frontend surfaces exist against typed fixtures, with state variants and navigation verified. Do not claim backend authorization or synchronization works yet.

## Risks and recovery

Large route inventories can encourage shallow screens. Implement in demo order, retain specific state profiles, and reject nonfunctional visible actions.

## Work excluded from this phase

Real backend, production identity, live government providers, camera capture and native packaging.

Return to [overall workflow](../../plan.md). Failed gates return to this phase's implementation owner; they do not silently become completed work.
