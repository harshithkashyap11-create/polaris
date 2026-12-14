# POLARIS Command Center: information architecture and operational UX

Prepared 28 September 2026. Status: proposed product architecture; no frontend implementation authorized or supplied by this document.

## 1. Scope and authority

This document defines the intended navigation, screens, roles, interactions, operational states, and implementation acceptance criteria for POLARIS. The supplied Command Center brief is the primary source. Its attachment ends during section 23, at “expe”; the component, responsive, and implementation-planning sections below complete the explicitly requested scope without assuming additional unseen instructions.

Repository context: the current application has a demo session, workspace, Command Center fixture, and identifier lookup. It does not yet provide operational authentication or PolarSync. Some older phase documents still describe a Flutter scaffold; that description is not the current frontend. This proposal does not mark any implementation phase complete.

Retained product decisions from the existing project: responsive web/PWA first; fictional demonstration data; manual identifier lookup and printable QR identities in V1; camera scanning later; deterministic calculations; no automatic rescue dispatch. This brief expands the earlier six-persona model with explicit headquarters, station management, asset management, and observer experiences. These are proposed permission bundles, not evidence that those permissions already exist.

Operational thresholds, escalation recipients, check-in grace periods, offline-access duration, and retention remain institutional policy decisions. Examples below explain behavior and are not NCPOR operating procedures. A frontend engineer must not invent policy values.

## 2. Product model and non-negotiable behavior

The operator's recurring questions are: What needs attention? Where is it? Who owns the response? How current is this information? What can I do next?

Use one application shell and one canonical page for each operational object. Dashboards are scoped summaries linking to those pages, not parallel implementations of cargo, incidents, or personnel.

| Concept | UX meaning and relationships |
|---|---|
| Organization | Access boundary containing expeditions and operational locations. Command sees only its authorized subset. |
| Expedition | Mission with dates, lifecycle, personnel participation, cargo, assets, tasks, milestones, and multiple destinations. |
| Operational location | Station, camp, field site, vessel, aircraft, warehouse, or staging point. Has a stable identity, type, parent where appropriate, operating status, and optional geographic position. |
| Location assignment | Participation or responsibility relationship; distinct from physical presence. A person assigned to Bharati may currently be at a field camp. |
| Position observation | Last reported coordinates and observation time. A vessel is a location whose position changes; coordinates are not its identity. |
| Shipment / transport leg | Planned movement and its successive sea, air, or ground stages. Links cargo and custody events. |
| Manifest / container | Manifest records declared contents for a movement; container physically groups items. Neither substitutes for individual item records. |
| Cargo | Goods being transported. Receipt may add consumable stock or place serialized assets into custody. |
| Inventory | Quantities of a resource by location, unit, batch, and availability. Reserved, expired, or quarantined quantity is distinguished from usable stock. |
| Asset | Individually tracked reusable equipment with identity, condition, availability, assignment, and maintenance. |
| Person / team | Operational identity and membership; check-ins provide observations, not continuous tracking. |
| Operation / dependency | Work and explicit prerequisites. A blocker can be a task, cargo delivery, asset, personnel availability, or recorded external condition. |
| Incident / alert | Incident is a managed response record. Alert is an attention signal linked to a source; acknowledging an alert does not resolve the source. |
| Operational event | Attributed observation or action with occurrence time, recording time, receipt time, and delivery state. Corrections preserve history. |

Locations can serve multiple expeditions. A station overview can show all authorized expedition activity, while an expedition overview shows that expedition's use of several locations. Do not nest station identity permanently under one expedition. Do not assume Maitri and Bharati are the only selectable locations or that every location is Antarctic.

Cargo category, handling flags, mission priority, transport state, and condition are separate dimensions. For example: scientific goods; fragile and temperature-sensitive; critical priority; in transit; condition unverified. Hazardous classification is separately controlled and carries handling information where applicable.

## 3. Roles and capability model

Permissions combine capability, organization/expedition/location scope, object relationship, and any restricted-data grant. Role labels alone do not grant universal access. A person with several responsibilities receives the union of explicitly granted capabilities within each scope, not every capability everywhere.

| Role | Default landing and priority | Typical permitted work | Boundaries |
|---|---|---|---|
| System Administrator | Administration: access problems, sync failures, configuration | Manage accounts, grants, locations, policy configuration, audit, authorized conflicts | Operational management and restricted medical information require separate grants. |
| Command / Headquarters Officer | Command Overview across permitted expeditions | Inspect risks, coordinate owners, review escalations; manage responses where granted | Does not automatically edit stock or clinical records. |
| Expedition Leader | Selected expedition overview | Manage expedition plan, team assignments, operations, milestones, and authorized incident response | Works inside assigned expeditions; does not inherit system administration. |
| Station Manager | Assigned location overview | Manage local assignments, movements, resupply needs, check-in follow-up, and local response | Cross-location transfers require applicable authority at both ends or a receiving handoff. |
| Logistics Officer | Logistics attention queue | Register cargo, prepare manifests, dispatch, receive, transfer, record exceptions | Cannot silently resolve personnel incidents or alter safety policy. |
| Safety / Emergency Officer | Safety accountability and incident queue | Follow up overdue teams, triage, acknowledge, assign, escalate, record response, resolve where granted | Emergency contacts and clinical details are separate permissions. |
| Inventory / Asset Manager | Resources exceptions | Record stock movement, adjustments, equipment assignments, inspections, and maintenance | Threshold editing and sensitive resource access are explicit grants. |
| Observer / Read-only Authority | Command or expedition summary | Read authorized summaries, drill down, download approved reports | No edit, acknowledgement, assignment, or resolution controls. |
| Existing scientist / field personas | My team and assigned operations | Submit own/team check-in, report incident, inspect assigned cargo/assets | Preserved from project scope; not forced into one of the eight command roles. |

Capability families: operational read; expedition planning; personnel assignment; check-in reporting/on-behalf reporting; logistics movement; stock adjustment; asset management; incident reporting; incident management; policy management; account/grant administration; conflict resolution; audit read; restricted-contact read; restricted-medical access; export.

Hide actions a user can never perform. Disable actions temporarily unavailable due to state or connectivity with a specific reason and recovery path. Deep links still enforce authorization. Unauthorized results, previews, counts, exports, and search suggestions must not leak object existence or private fields. UI visibility is not a security boundary.

## 4. Global information architecture

Use seven operational primary destinations: **Overview, Expeditions, Locations, Logistics, Resources, People & Safety, Mission Operations**. Place **Sync Center, Alerts, Reports**, and permitted **Administration** in a labeled utility group. A persistent emergency indicator opens incidents directly, without navigating through People & Safety.

This groups cargo with its transport workflow, inventory with assets and runway, and check-ins with people and incidents. Dependencies belong to the operations they constrain. They are not a second task system.

In the table, “read” always means authorized scoped read; actions need the named capability. Every row names the information shown and its links, rather than implying universal access from a role.

| Navigation item / placement | Purpose and primary users | Information and common actions | Permission and relationships |
|---|---|---|---|
| Overview — primary | Role-appropriate start; Command, leaders, observers | Prioritized risks, accountability, resource constraints, freshness; inspect and drill down | Operational read; links to every operational module |
| Expeditions — primary | Mission registry; Command, leaders, Admin | Lifecycle, dates, leader, locations, unresolved risks; create with planning grant, open, filter | Read or expedition planning; people, cargo, resources, operations |
| Expedition tabs — contextual | Manage one mission; leaders and scoped specialists | Overview, Plan & Milestones, Team, Logistics, Resources, Operations, Safety, Activity | Per-tab capability; filtered canonical records |
| Locations — primary | Scalable operational geography; station managers, Command | Type, parent, current status, associated expeditions, last report; open/filter | Read; create/configure requires location administration |
| Location tabs — contextual | One site's or vehicle's operations | Overview, People, Logistics, Resources, Operations, Safety, Activity | Scoped read and relevant mutation grants; cross-expedition authorized aggregation |
| Logistics / Overview — primary landing | Act on movement exceptions; Logistics | Delays, dispatch/receipt work, critical cargo, next arrivals; open exception | Read/logistics movement; operations, resources, incidents |
| Cargo — secondary under Logistics | Find and track goods | Registry, classification, custody, status; register, move, receive, label | Read/logistics movement; shipment, manifest, inventory/assets |
| Shipments — secondary | Coordinate transport and legs | Origin/destination, mode, planned/actual dates, capacity information when known; plan, dispatch, receive | Read/logistics movement; cargo and locations |
| Manifests & Containers — secondary | Reconcile declared and physical contents | Versions, totals, discrepancies, sealed state where recorded; prepare, finalize, reconcile | Read/logistics movement; cargo/shipment history |
| Transfers & Exceptions — secondary | Work queue for custody and discrepancies | Awaiting acceptance, partial receipts, damage, missing items; accept, investigate, link incident | Logistics movement in relevant scope; stock/assets/incidents |
| Identifier Lookup — global quick action and Logistics secondary | Direct access in the field; all operational roles | Exact cargo/container/asset identifier or QR payload; open known record, print authorized label | Object read; never grants access through possession of a code |
| Resources / Overview — primary landing | Resource readiness; station and resource managers | Shortages, unusable assets, restock needs, runway risks; open reason | Resource read; logistics and operations |
| Inventory — secondary under Resources | Consumable accounting | Stock by location/batch/unit, low stock, movements, requests; issue, receive, count, adjust | Stock adjustment plus scoped read; cargo receipt/runway |
| Assets — secondary | Individually tracked equipment | Availability, assignment, condition, maintenance; assign, inspect, transfer, retire | Asset management plus read; operations/incidents/logistics |
| Survival Runway — secondary | Explain resource endurance; Command, station managers | Quantity, rate, reserve, estimate, resupply, uncertainty; inspect inputs/scenario | Resource read; policy edits separately granted |
| People & Safety / Overview — primary landing | Accountability; Safety, leaders, station managers | Overdue teams, unresolved communications, active incidents; follow up | Scoped people/safety read; incidents and operations |
| Personnel & Teams — secondary | Find operational assignments | Directory, membership, location observations, availability; assign or inspect | Personnel assignment; restricted contact/medical access separate |
| Check-ins — secondary, pinnable shortcut | Continuous accountability workflow | Due/overdue groups, latest observation, communications context; report, follow up | Check-in reporting/on-behalf grant; personnel/incidents |
| Incidents — secondary and global emergency access | Response coordination | Severity, owner, age, next action, escalation; report/acknowledge/manage | Incident report/manage; linked operational entities |
| Mission Operations / Workboard — primary landing | Deliver activities and milestones | Due, ready, blocked, in progress, owner; create, assign, update | Expedition planning/operation management; all blocker sources |
| Dependencies — secondary | Explain and clear blockers | Blocked operations, responsible owner, expected resolution, chain; link/review | Operation management; cargo/assets/people/external conditions |
| Timeline — secondary | Sequence operations | Milestones, planned/actual dates, dependencies; inspect scheduling impact | Scoped read/planning; expedition plan |
| Sync Center — utility, global indicator shortcut | Understand data delivery; all users, Admin | Device queue, location freshness, failures/conflicts; retry, inspect, resolve if granted | Own queue; wider monitoring and resolution separately granted |
| Alerts — utility and top-bar tray | Single attention inbox | Severity, source, owner, acknowledgement, escalation; open/acknowledge where permitted | Source read plus source-action grant |
| Reports — utility | Snapshot and handoff; leaders, Command, observers | Situation, accountability, logistics, resources, incidents, sync reports; filter, export | Report read/export plus underlying field permissions |
| Administration — utility, permission-aware | Configure system; Admin | Users & Access, Organizations & Locations, Operational Policies, Sync Conflicts, Audit, Integrations | Separate admin capabilities; no implied clinical access |
| Preferences & Device — profile/settings | Personal/device behavior; all users | Time display, density, accessibility, offline coverage, storage, notification preferences | Own settings; policy cannot be weakened here |
| Profile / Session — profile menu | Identity and session clarity | Active identity, grants summary, expiry, sign out | Own session; no production role switcher |

Administration integrations show configuration/status only if such providers exist. Do not fabricate live government connectivity. Notifications and alerts are one destination; the tray is its compact presentation, not a competing inbox.

## 5. Navigation and context contract

Desktop: persistent grouped sidebar; top command bar; contextual tabs under an entity header; breadcrumbs above the page title. Keep primary destinations stable across roles; hide inaccessible groups rather than reorder remaining items unpredictably. A role's default landing can differ without changing canonical navigation.

Always visible in the authenticated shell:

- Organization and explicit expedition/location scope: “All permitted expeditions · All permitted locations” is a valid state, never a blank selection.
- Current page or entity identity; on write screens, the target location and expedition responsibility.
- Critical incident indicator across all authorized scopes, including outside the currently selected filters.
- Device connectivity and a concise delivery/freshness summary; opening it reveals affected datasets and locations.
- Search/command access and user/session access. The fictional-data label remains present in demonstration mode.

Context selectors filter views; they do not silently reassign objects. Selecting an expedition narrows compatible locations; incompatible old selections prompt an explicit reset. A location can be viewed across permitted expeditions. Never interpret “all locations” as a write destination.

On entity navigation, its canonical context becomes visible immediately. If outside the prior filter, show “Viewing this record outside your previous filter” with a return link. Browser Back restores filters, sorting, pagination, and scroll position. Deep links preserve shareable scope, but not sensitive personal fields or secrets.

For create/edit/move forms, freeze the target in the form header: for example “Receive cargo → Bharati warehouse · Expedition …”. A context switch while editing offers Keep editing, Save draft, or Discard; changing a global filter cannot change a draft's target. A transfer review names origin, destination, quantities/units, and custody recipient. Before confirmation, show the action's destination, not just a generic “Are you sure?”

Breadcrumbs represent hierarchy: Logistics → Cargo → CG-… → History. Context chips represent filters, not fake ancestry. Cross-module links retain a “Return to incident / operation” reference without duplicating the target page.

The command palette provides navigation, exact lookup, and permission-aware action entry points. It never executes stock adjustment, dispatch, incident resolution, or other consequential actions directly from a fuzzy match.

## 6. Dashboard hierarchy

| Level | Objective / users | Top information and actions | Drill-down | Excluded |
|---|---|---|---|---|
| 0 Command | Compare authorized missions; HQ/observer | Critical response, accountability exceptions, constrained locations, freshness; open/coordinate | Expedition, location, incident, source exception | Full manifests, personal contacts, raw sync logs, routine event feed above risks |
| 1 Expedition | Deliver one mission; leader | Mission state, next milestones, safety, blockers, logistics/resource constraints; plan/assign | Locations and scoped module views | Organization administration, unrelated missions |
| 2 Location | Sustain local operation; station manager | Accountability, incidents, usable supplies, serviceable equipment, next movements, local data age | Team, resource, shipment, operation | Full organization rollups and every stock row |
| 3 Module | Work an operational queue; specialists | Filtered records, exceptions, owners, next actions; perform scoped workflows | Canonical entity detail | Unrelated KPI cards and cross-module editing replicas |
| 4 Entity | Understand and act on one object | Identity, context, current state, freshness, relationships; validated actions | History, linked entities, supporting observations | Broad dashboard widgets |
| 5 History / Audit | Reconstruct events; operators/auditors | Occurred/recorded/received times, actor, source, change, delivery outcome; filter/export if allowed | Event detail and originating entity | Editable past events or unexplained overwrites |

Levels describe information depth, not mandatory click counts. Search, emergency indicators, and entity links can jump directly to level 4.

## 7. Command Overview composition

Order the first viewport for a typical desktop operations display:

1. Context/title plus snapshot time and coverage: which locations have reported, which are stale, which are unknown.
2. When present, one persistent critical-incident banner: count, highest-priority incident summary, location, ownership, and Open response. Multiple incidents open a sorted drawer.
3. Main attention table: severity, issue, location/expedition, operational consequence, owner, age/freshness, next action. Default top five with full queue count; never hide an additional critical issue behind routine items.
4. Compact accountability summary alongside or below: expected to report, recently reported, overdue, unverified due to communications, and explicit coverage denominator. At narrow heights this follows the attention table.

Next viewport: location situation table and upcoming operational commitments. Location rows show active incidents, accountability exceptions, earliest usable-resource reserve crossing, next resupply, blocked critical activity, and last data receipt. Each cell links to the explaining list. Sort by explicit severity then oldest unowned issue, with a stable location tie-breaker; user sorting remains possible and visible.

Use no more than three compact headline summaries: unresolved critical incidents, accountability exceptions, and locations requiring action. They open lists and expose missing coverage. “Active expeditions” is a small registry link, not a dominant success metric.

| Presentation | Appropriate content |
|---|---|
| Banner | Active critical emergency or a failure that prevents local saving |
| Table / work queue | Risks, location comparison, delayed cargo, blocked operations |
| Timeline | Next resupply, movement windows, upcoming milestones; distinguish planned/confirmed/actual |
| Resource strip | Earliest reserve crossing and resource identity, with estimate age |
| Optional map | Geographic relations and last-reported locations; time labels and matching accessible list |
| Drill-down | Full inventory, all personnel, complete dependencies, full event history |

A map is secondary and never necessary to identify an emergency. No animated globe, decorative radar, opaque health score, or aggregate green status when coverage is incomplete. Routine recent activity is lower on the page and can be collapsed. Critical severity alone does not prove confirmed facts; each issue retains its evidence state.

## 8. Expedition experience

Registry columns: name/code, lifecycle, operational assessment, dates, leader, destinations, critical exceptions, next milestone, data age. Filters: lifecycle, date range, leader, destination, exception type. Lifecycle and risk are separate: an Active expedition may have Critical incidents.

Proposed lifecycle: Draft → Preparing → Active → Closing → Closed; Cancelled is an explicit terminal outcome. Each transition shows outstanding work and who can authorize it. Closed records remain readable; late-arriving events remain attributable and flagged for review rather than silently discarded.

Expedition overview header: identity, mission summary, lifecycle, leader, dates, destination chips, freshness. Body order: emergencies and accountability; next milestone plus blocking prerequisites; location situation table; cargo/resupply and resource exceptions; recent significant activity.

Context tabs:

- **Plan & Milestones:** mission objectives, dates, destinations, transport plan, supplies, milestones, readiness summary. Timeline has an equivalent list.
- **Team:** personnel participation, teams, roles, assignment and availability; links to check-ins and authorized readiness summaries.
- **Logistics:** filtered shipments, cargo, manifests, delays, dispatch/receipt work.
- **Resources:** assigned assets, relevant stock and runway; distinguish station-owned stock from expedition reservations.
- **Operations:** tasks, owners, prerequisites, dates, status, milestone consequences.
- **Safety:** check-in exceptions and incidents; no duplicate incident editor.
- **Activity:** important changes, full history link, filters by event type/source.

Primary action is contextual: Continue planning for a draft, Review exceptions for active missions, Review closure for closing missions. Secondary actions include edit plan, add milestone, assign team, link shipment, export situation report.

Creation is a resumable sequence: mission and dates → destinations/transport → leadership/team → cargo/resources → milestones/readiness → review. Save incomplete drafts with missing sections labeled; do not require every resource to be available merely to record a plan. Activation review distinguishes advisory readiness gaps from configured hard requirements and records authorized overrides. The existing eight readiness checks must be preserved from the project requirements; this IA does not invent replacements or turn every warning into a block.

## 9. Location / station experience

Registry columns: name/code, type, region, parent, operational status, associated expeditions, manager, priority exceptions, last report. Filters include type and region, supporting Himadri, temporary camps, mobile transport, and warehouses without separate applications.

Location overview header: identity/type, operating status, parent or region, responsible manager, active expedition scope, last observed position where relevant, dataset freshness.

Content order:

1. Active emergency and overdue/unverified teams.
2. People present, outside location, and expected arrivals/departures; label these as reported observations with timestamps.
3. Food/fuel/critical medical-resource runway exceptions and next resupply, with unusable stock excluded.
4. Equipment unavailable for required operations and blocked critical work.
5. Incoming/outgoing movements and receipt tasks.
6. Routine inventory/resource details and significant activity.

Do not total personnel across locations if membership or last-known presence overlaps; use unique people and show uncertain locations separately. Shared stock must not be counted in full for each participating expedition.

Tabs reuse People, Logistics, Resources, Operations, Safety, Activity. Station-only resource sections can be unavailable with explanation on an aircraft or staging point. Show relevant modules based on configured location capabilities, not hard-coded names. Station manager actions: record local check-in, receive cargo, request resupply, inspect equipment, report incident, assign local work—each permission-aware.

## 10. Logistics, cargo, manifests, and transfers

Logistics overview starts with exceptions: critical overdue cargo, unaccepted custody transfers, partial receipts, damaged goods, and shipments threatening milestones. A compact state summary shows pending dispatch, in transit, delivered, delayed, and exception counts; delay and exception are overlays and may overlap lifecycle counts. Label overlapping totals rather than implying a partition.

Cargo registry default columns: ID/description, category, handling flags, priority, quantity/unit, transport state, current reported location, destination, shipment/leg, expected arrival, owner, freshness. Weight, origin, container, condition, and last movement are optional columns. Pin identity and exception status in wide tables.

Filters: expedition, location, category, handling/classification, priority, transport state, exception, condition, mode, origin, destination, shipment, manifest/container, responsible team, planned/actual date range, stale/pending/conflicted. Default sort favors action-required cargo, then arrival time; saved views include Awaiting dispatch, Due to receive, Delayed critical cargo, and My transfers.

Cargo detail:

- Header: stable cargo ID, description, current state, handling/priority, current location observation and time, sync state.
- Overview: category, quantity/unit, weight/unit, condition, origin/destination, expedition responsibility, custodian, shipment and active leg.
- Movement: planned vs actual legs, custody handoffs, partial quantities, dispatch/receipt evidence.
- Contents/Identification: QR and human-readable ID, container relations, printable label; malformed/unknown/uncached lookup states.
- Related: inventory receipts/assets, blocked operations, incidents, attachments, manifest versions.
- History: occurrence and receipt times, actor, changed quantities/location, correction references, pending events.

Actions: register, edit descriptive fields, assign shipment/container, dispatch, transfer custody, receive fully/partially, report damage/discrepancy, print label, view history. Logistics grants control movement; observers see no mutation controls. Historical movements are corrected by attributed correction events, not editable history rows.

Movement flow: select records → specify destination/leg and quantities → validate compatibility and available quantity → review source/destination and consequences → confirm → show local/remote delivery state. A transfer remains Awaiting receipt until an authorized destination acknowledgement is observed. Dispatch is not proof of arrival.

Receipt flow: open shipment/manifest → compare expected with observed items → enter accepted/damaged/missing quantities → identify receiving location → link consumables to stock receipts and serialized equipment to asset records → review discrepancies → save → offer incident or exception follow-up. Repeated submission must not create repeated stock credit; the UI exposes the original transaction result after uncertain delivery.

Manifest detail shows shipment, version, preparation/finalization status, declared totals, content lines, reconciliation, and history. Finalized amendments produce a visible revision; the dispatched version remains inspectable. Container detail shows identity, current contents, location/custody, linked manifests, and contents history. Never infer that moving a container updated every child's verified observation when some items were removed or reconciliation is unresolved.

## 11. Inventory and assets

### Inventory

Inventory overview: critical/low stock queue, pending receipts/issues, expiring or quarantined stock, restock requirements, consumption trend links. Station inventory is the same registry filtered by location.

Default columns: resource, location, usable quantity/unit, reserved quantity, minimum threshold, stock state, next resupply, last count, freshness. Expand a row for batches, expiry, quarantine, and custody. Category breakdown is a drill-down rather than a pie chart occupying the primary workspace.

Detail contains stock composition, count evidence, minimum/reserve settings, consumption observations, pending changes, linked runway, restock requests, and movement history. Show observed stock and projected balance after pending local changes separately when remote acceptance is outstanding.

Flows: receipt, issue/consume, transfer, reserve/release, physical count, adjustment with reason, and restock request. Keep units explicit throughout. Incompatible units cannot be added; a conversion requires a defined factor and provenance. A physical count that disagrees with the ledger opens reconciliation. Conflicting stock movements are not resolved through a generic “latest value wins.” Partial receipt preserves the remaining requirement.

### Assets

Asset registry columns: ID/name, type, serial, condition, availability, reported location, assignment, maintenance state, next inspection, freshness. Filters include expedition/location/team, type, condition, availability, maintenance, overdue inspection, unaccounted, and retired.

Separate dimensions: condition (serviceable/damaged/unknown), use state (available/assigned/in use), maintenance (not due/due/under maintenance), accountability (located/unaccounted), and lifecycle (active/retired). Avoid mutually exclusive labels that make an assigned but damaged asset look available.

Detail: ID and QR, type/serial, current observation, expedition/station/team/person assignments, condition, maintenance, last inspection, linked operations, movements, incidents, attachments, and sync/history. Actions: assign/release, check out/in, transfer, inspect, mark damage or unaccounted, begin/complete maintenance, retire. Show blocked operations before a consequential state change; only authorized exceptions can bypass operational restrictions, with a reason.

Twenty boxes of medical gloves are inventory. Satellite terminal SAT-021 is an asset. A transported terminal can have a cargo link without becoming a second asset identity. Cargo receipt, stock credit, and asset placement should remain traceable as one operational handoff.

## 12. Personnel, teams, and check-ins

Personnel overview prioritizes accountability exceptions, then unique personnel count, station distribution, field teams, availability, and assignment gaps. “Available” is an operational status and does not expose its private medical cause.

Directory columns: name/operational ID, role, expedition participation, assigned station, last reported operational location/time, team, latest check-in, availability. Filters: expedition, assignment, observed location, team, role, check-in state, availability. Keep assignment separate from current reported location.

Person detail: operational profile, assignments/participation periods, team, relevant qualifications and validity, latest check-in, movement timeline, readiness summary, related incidents, restricted emergency-contact panel. Clinical/psychological detail remains outside ordinary personnel, search, reports, and audit summaries. Log restricted access where policy requires it; do not cache restricted clinical details by default.

Team detail: roster with membership periods, leader, assigned mission, expected route/location, last group check-in and reporting member, next due time, equipment/vehicle links, open incidents. A group report identifies covered members; it must not automatically mark absent or unconfirmed members safe.

### Dedicated check-in board

Default grouping is team within location, with alternate location and individual views. Columns: team/person, expected report time, state, elapsed overdue time, last observation/time, last-known location and age, communication condition, last receipt/sync, owner, follow-up action. Keep overdue and unverified groups above recently checked-in groups.

Check-in dimensions:

| Dimension | Meaning |
|---|---|
| Schedule | Not scheduled, checked in, due soon, overdue; derived from an approved schedule and grace rule |
| Accountability | Confirmed observation, unverified, explicitly declared missing, or not expected to report with reason |
| Communications | Connected/reachable, unavailable, or unknown; an overlay, not proof of safety |
| Delivery | Saved locally, pending, received, failed, conflicted; independent of schedule |

“Missing” is an authorized operational declaration, not an automatic synonym for overdue. Delayed sync may explain an overdue signal but does not prove a team safe. Show “No report received; source last synced …; local report may be pending.” A recently received old report does not reset freshness to its receipt time.

Record flow: choose team/person and scope → confirm covered members → observation time, location/GPS or manual location, status, vehicle, battery, weather, mission, next expected check-in, device/source, note → review → save. Optional unavailable fields are marked unknown; never manufacture coordinates. On-behalf reporting names both reporter and observed person/team.

Timeline shows expected windows, observations, arrivals at headquarters, follow-up attempts, and incident links. Editing a schedule requires an owner and reason; preserve the rule used when an overdue episode began. On reconnection, link late reports to that episode. A later qualifying report can clear a derived overdue alert, but does not silently close an associated incident that needs review. One episode should not spawn a new incident on every refresh or device.

Follow-up flow: inspect evidence and data age → attempt/record contact → assign owner → create or link incident if required → monitor response → record outcome. Communication actions distinguish a locally logged contact attempt from an actually delivered message.

## 13. Survival runway

Station view shows one row per resource with usable quantity/unit, consumption rate and method/window, estimated days to depletion, minimum reserve, days to reserve crossing, expected resupply/date certainty, projected balance at arrival, risk, trend, and input freshness. Command sees the earliest material reserve crossings and their locations, not an average of unrelated resources.

Expedition view groups by location and allocation; do not sum days of endurance across sites. Resource detail explains batches/usable stock, exclusions, consumption observations, chosen rate, thresholds, planned resupply, and calculation time. A trend view shows observed quantity separately from projected quantity, with reserve and resupply markers and a textual equivalent.

Deterministic calculation language:

- Days to depletion = usable quantity divided by a positive daily consumption rate.
- Days to reserve = quantity above the configured reserve divided by that rate, floored at zero.
- Projected balance before resupply = usable quantity minus expected consumption until arrival. Show an unmet requirement when it would go below zero, rather than implying usable negative stock.
- Projected balance after resupply additionally includes only the explicitly selected delivery quantity, labeled planned/confirmed/received.

These are planning estimates, not promises of survival. Show whether rate is observed, manually supplied, or a mission assumption. Unknown rate yields “Cannot estimate”; zero recorded consumption yields “No consumption observed in this window,” not infinite endurance. Uncertain dates show ranges or separate scenarios. An offline estimate includes its input timestamp; a fresh calculation does not make old stock observations fresh.

Proposed configurable state rule, with critical-days threshold C and warning-days threshold W where 0 ≤ C < W:

| State | Explicit reason shown |
|---|---|
| Critical | Usable quantity at/below reserve, or days to reserve ≤ C |
| Warning | Not Critical, and days to reserve ≤ W, or expected resupply occurs after reserve crossing |
| Monitor | Not Critical/Warning, but resupply is unconfirmed or consumption exceeds a configured trend tolerance |
| Healthy | Valid sufficiently fresh inputs, above configured buffers, and no higher rule applies |
| Unknown / stale overlay | Missing, incompatible, conflicted, or older-than-policy inputs; no unsupported Healthy label |

Apply the most severe matching rule and display its threshold and policy version. If only some rules can be evaluated, show the known risk plus incomplete-assessment warning. Preserve a previously known critical state visibly as stale until evidence changes it; lack of new data must not imply recovery.

Manual what-if rate/resupply changes are labeled Scenario and do not update operational stock or published policy. Authorized policy changes show affected resources, effective date, and audit reason. Medical resources may require resource-specific units and demand assumptions; do not imply that unlike supplies are interchangeable or derive clinical sufficiency from a simple aggregate count.

## 14. Mission operations and dependencies

Workboard default columns: operation, status, priority, owner, location/expedition, due time, blocking prerequisite count, nearest milestone consequence, expected unblock time, freshness. Views: My work, Ready, Blocked, Due soon, In progress, Completed. Readiness and execution status remain separate so completed work is not silently rolled backward by a later asset failure.

Operation detail: objective, owner/team, planned/actual dates, progress evidence, prerequisites, dependent work, assigned cargo/assets/personnel, external conditions, milestone links, decisions, and history. Completion records evidence and actor. External weather/logistics prerequisites carry an observation source, time, validity, and accountable owner; POLARIS does not invent a weather decision.

Dependency row: blocker identity/type, blocked operation, responsible owner/team, severity/priority, expected resolution or Unknown, verification state, last update, expedition/location, and consequence. Distinguish Not satisfied, Satisfied, Unknown, Waived, and No longer applicable. Unknown data is not a satisfied prerequisite.

Primary representation is a filterable list with a readable chain: Cargo arrival → equipment availability → field task → milestone. Timeline is useful for temporal consequences. Graph is optional inside a selected operation, initially limited to immediate prerequisites/dependents with progressive expansion and a list equivalent. Never make an entire expedition graph the default screen.

Create dependency flow: choose blocked operation → select prerequisite entity and explicit condition → owner/expected resolution → review impact → save. Reject cycles and explain the cycle path. Do not propagate precise dates without supplied durations/calendars; show affected milestones and “Resolution date unknown.”

An observed prerequisite update recalculates readiness deterministically; it does not start an operation or assign people automatically. Authorized waiver captures who, why, scope, expiry, and impact. The UI must prevent bypass of non-waivable rules and clearly label Waived rather than Satisfied. Concurrent changes require review before claiming the operation is ready.

## 15. Incident and emergency UX

Incident Command View is a response queue, sorted by severity, unacknowledged state, then age. Columns: severity, ID/summary, status, location/expedition, affected personnel count, assigned response lead, incident age, escalation, latest substantive update/time, next action, freshness/delivery. Filter by severity, location, owner, status, type, and pending delivery.

Incident detail header keeps severity, location, status, lead, affected personnel, report time/age, data age, and next action visible. Main area holds chronological updates/actions; adjacent or following panel holds response ownership, linked people/assets/cargo/operations, last-known check-in context, and communications. Additional sections: responders, attachments/evidence, escalation history, and resolution. Restricted information appears only to specifically authorized roles.

Lifecycle: Reported → Acknowledged → Responding → Monitoring → Resolved → Closed. Acknowledgement means an authorized operator has taken notice; assignment names who owns the response. Monitoring is optional when follow-up remains; Resolved requires outcome/evidence and remaining actions; Closed records review completion. Reopen preserves the earlier resolution and its reason. Duplicate reports link to a retained master record rather than vanish.

Quick report asks for minimum usable facts: incident type/summary, location or explicit Unknown, observed/reported time, severity assessment, affected people if known, and immediate note. Report first, enrich afterward. Unknown location never silently defaults to the currently filtered station. After saving, show the incident ID and exact delivery state.

| Severity | Global behavior | Contextual behavior |
|---|---|---|
| Critical | Persistent banner and global count across authorized scopes; one announced arrival, optional policy-approved sound | Top of incident/attention queues, direct response drawer |
| High | Prominent alert tray entry/count; scoped banner when immediate action is required | High-priority queue row and owner/escalation |
| Medium | Notification center without stealing focus | Module queue and source detail |
| Low | Batched notification or contextual activity | Source detail/history, no global interruption |

The banner is compact and nonmodal. It never covers form controls, redirects the operator, or erases drafts. The emergency drawer provides critical incidents, location, age, owner, latest update, and Open response; acknowledgement is inline only when authorized. On mobile it becomes a full-screen panel with a clear return path.

Acknowledgement flow: inspect essential facts → acknowledge with identity/time and optional note → assign/confirm owner → display accepted or pending delivery. An offline acknowledgement says “Acknowledged on this device; headquarters not yet notified.” It cannot remove the remote unacknowledged state before receipt.

Escalation shows the responsible next role/channel, trigger, due time, attempted time, delivery state, and acknowledgement if supported. “Logged escalation” and “Message delivered” are distinct. If no communication integration exists, provide policy-defined contact instructions and record manual attempts; never show simulated dispatch as real.

Resolution requires an outcome, authoritative observation, and outstanding actions. A new check-in or restored asset does not automatically prove an incident resolved. Resolved incidents leave the active banner after confirmed state is available, remain in recent history, and can be reopened by authorized operators. Stale clients show their stale active state until reconciliation.

## 16. PolarSync and offline behavior

Do not force connectivity, delivery, and freshness into one badge. A device can be online while a record is pending, and a synced record can still be stale.

| Dimension | States and visible meaning |
|---|---|
| Device connectivity | Online, reconnecting, offline, unknown; says nothing by itself about headquarters receipt |
| Change delivery | Local draft, saved locally/pending, syncing, synced successfully, failed, conflict |
| Dataset freshness | Current within configured policy, stale, never received, partial coverage |
| Knowledge boundary | Device-local view, last received shared view, or combined view with pending changes marked |

Sync Center tabs: **This device**, **Locations & datasets**, **Failures**, **Conflicts**, **History**. Everyone sees their authorized local queue; organization-wide monitoring requires a grant. Conflicts can be visible to the affected operator in a redacted form while resolution remains with an authorized resolver.

This device shows connection, last attempted/successful exchange, cached scopes, pending operations and age, attachments separately, storage capacity/readiness, retry state, and progress. Location view shows reporting source/location, last report received, expected freshness, datasets missing, oldest queue age if actually reported, and coverage. Headquarters cannot know an offline device's current queue length; show last reported value/time or Unknown.

Queue rows: operation, target/context, originating actor/device, local save time, retry count, delivery state, dependency on another pending operation, and last failure/recovery. Progress counts accepted/rejected/pending, not merely bytes uploaded. Partial success leaves unresolved operations visible. Retrying preserves the original operation identity.

Failure reasons and recovery: no network → wait/retry; authentication expired → reconnect and sign in; permission revoked → preserve rejected draft for authorized recovery; validation changed → inspect and correct; storage failure → “Not saved” with recovery options; conflicting edit → compare versions. Never show Saved locally until durable persistence succeeds.

Conflict view compares base, this device, and latest accepted values, with actors, observation times, and operational consequences. Simple descriptive fields may allow selecting values; stock, custody, accountability, and incident status need domain-specific reconciliation with an audit reason. Only one confirmed resolution is accepted; if data changes during review, reload comparison. Shared resolution is online-only; offline investigation/notes can remain local.

| Workflow | Offline behavior |
|---|---|
| Read/search | Cached authorized subset; show coverage and observation ages; uncached is not nonexistent |
| Check-in/incident report | Save locally if permitted and storage ready; keep “Not delivered” prominent; provide approved alternate contact guidance |
| Movement/stock/asset change | Queue permitted commands; show provisional balance/custody and validation pending; never claim shared reservation guarantees |
| Incident acknowledgement/update | Local pending event; others may continue seeing unacknowledged incident |
| Account/grant/policy changes | Online-only accepted change; allow non-operative draft only if useful |
| Conflict resolution | View available evidence; commit only after live version check |
| Dashboards | Partial/stale coverage visible; no aggregate “all clear” from missing data |
| Reports | “Local snapshot” with cached scope, pending changes, and data cutoff; no claim of organization-wide completeness |
| Attachments | Queued separately from the report; text can save successfully while evidence upload remains pending |

Before field use, device readiness shows cached shell, selected operational records, last complete refresh, local write capability, storage status, and session/offline access validity. A service-worker install alone is not proof of operational offline readiness.

Sign-out/account switch locks account data and protects pending work from accidental deletion or disclosure. Explain pending operations before a user-requested cache clear; do not silently purge them. App updates preserve drafts/outbox and avoid forced reload during response. If storage fails or offline access expires, display the limitation and available recovery; never invent a successful submission.

## 17. Unified alerts

Every alert exposes severity, type, source link, consequence, location/expedition, owner, first observed time, latest update, acknowledgement actor/time, source state, escalation, and data freshness. Source-specific capability controls acknowledgement and action.

States: New → Acknowledged → Action in progress → Cleared, with audited dismissal only for classified false/duplicate alerts. Clearing derives from source recovery or authorized outcome; acknowledgement does not clear risk. Personal read/unread is separate from operational acknowledgement.

| Source | Default attention treatment, subject to explicit policy |
|---|---|
| Critical incident | Persistent global banner and one arrival announcement |
| Overdue check-in | Safety queue + responsible owner notification; communications uncertainty shown |
| Critical stock/runway | Resource queue and location/Command attention; links to the exact threshold/input |
| Cargo delay / missed milestone | Logistics/operations queue; promote if a critical dependency is affected |
| Asset failure / dependency block | Owning operation/resource queue with impact path |
| Sync failure | Sync queue; elevate when safety reporting is undelivered or coverage fails policy |
| Routine changes | Batched notifications or contextual history |

Interruptions are reserved for immediate critical arrival announcements and failures preventing the operator's current save. Do not use repeated modal alerts. Alert ownership is operational and shared; personal muting changes optional delivery only. Critical banners remain visible until source state permits removal.

Deduplicate by source condition/episode and scope. Group related symptoms under a primary cause with affected items expandable: one failed station sync should not create hundreds of identical notifications. Re-notify on severity increase, new required action, ownership/escalation deadline, or recurrence after recovery—not every polling cycle. Threshold recovery uses explicit configured hysteresis or sustained recovery rules to prevent flapping. Show suppressed/grouped counts so grouping does not conceal impact.

## 18. Search and identifier lookup

Search covers expeditions, locations, cargo/QR IDs, containers, assets, personnel, shipments, incidents, and operations. Default scope follows visible context; a clearly labeled “Search all permitted scopes” broadens it. Never silently search only Bharati while displaying a global-looking result count.

Exact identifier matches lead; grouped results then show entity type, name/ID, location/expedition, relevant status, and freshness. Stable explicit ranking precedes fuzzy relevance. Each group has a small preview and View all. Filters: entity type, scope, location, status, date where meaningful, and cached-only.

Keyboard: open shortcut plus visible button; arrows move results; Enter opens; Escape closes; focus returns to origin. Preview is read-only and permission-filtered. Opening an entity exposes its actual context. Recent searches are account/device scoped, clearable, and avoid retaining restricted personal terms by default.

Lookup states distinguish invalid format, no exact match in downloaded records, unavailable while offline, access unavailable, and verified not found after an authorized online search. Do not tell an offline user a physical item does not exist merely because its record was not downloaded. Manual ID entry remains first-class; future camera scanning feeds the same lookup flow.

## 19. Common component families

These are behavior specifications, not component code or a mandated library.

| Family | Members | Shared behavior contract |
|---|---|---|
| Navigation | Sidebar, command bar, breadcrumbs, scope selector, contextual tabs, command palette | Visible context, permission filtering, deep links, Back restoration, keyboard access |
| Status | Severity badge, lifecycle chip, delivery badge, freshness marker, communication indicator | Text + symbol + color; dimensions never conflated; timestamps available |
| Attention | Critical banner, emergency drawer, alert row, attention queue | Stable priority, owner/next action, no forced navigation, deduplication |
| Summaries | Metric summary, accountability strip, location situation row | Denominator/coverage, source link, timestamp, unknown values distinct from zero |
| Operational | Runway row, dependency chain, custody step, milestone, readiness list | Reasons and evidence visible; deterministic states; no implied certainty |
| Data | Registry table, compact record list, filter bar, saved view, sort, pagination, column controls | Stable identity, accessible headers, filter counts, explicit selection scope |
| Entity | Header, metadata panel, relationships panel, activity timeline, history comparison | Canonical ID, target context, latest observation, authorized actions, traceability |
| Forms | Single-step form, resumable sequence, location/person selectors, quantity/unit entry, observation time, reason field | Required/optional clarity, explicit units/timezone, drafts, field + summary errors |
| Offline | Delivery receipt, outbox row, storage readiness, conflict comparison, stale-data panel | Local vs shared success; per-operation recovery; partial coverage |
| Feedback | Inline validation, toast, durable result panel, confirmation, destructive confirmation | Toast is never the only record of a consequential result; focus recovery |
| Evidence | Attachment list, upload state, observation/source label, export provenance | File state independent of parent record; accessible text alternative |
| Utilities | Loading skeleton, empty/error panel, permission/uncached page | Unknown ≠ empty ≠ zero; retry where meaningful; preserve work |

All tables share default/filtered empty, initial loading, refresh-in-place, partial/offline, denied, failed, and stale states. Operational tables keep existing rows during refresh and label age; they do not flash a zero count. Bulk actions state “Selected 12 on this page” versus “All 840 matching records,” preview affected scopes, and report per-item outcomes. Only expose bulk workflows actually supported; do not add bulk incident resolution by default.

Confirmation dialogs are reserved for irreversible or consequential transitions. Routine reversible edits use inline validation and durable result feedback. Dialogs name entity, location, action, and consequence; restore focus on exit. A pending operation cannot be “undone” by deleting its history—offer a supported cancellation or correction with delivery status.

## 20. Cross-application state and interaction rules

| State | Required presentation / recovery |
|---|---|
| Initial loading | Skeleton/content placeholder; no fabricated counts or green health |
| Background refresh | Retain existing content and timestamp; show refresh state without losing focus |
| No configured records | Explain setup and offer permitted next action |
| No filter matches | Show active filters and Clear filters; no setup prompt |
| Partial dataset | Coverage statement; totals marked partial; direct recovery/download link |
| Offline uncached | Explain missing download and reconnection need; no false Not found |
| Read error | Preserve available content, identify failed section, offer retry |
| Save rejected | Keep form/draft, explain reason, focus actionable error |
| Outcome uncertain | “Delivery confirmation pending”; inspect/retry same operation, do not duplicate |
| Stale / conflicted | Keep evidence visible with warning; disable only dependent unsafe actions |
| Unauthorized / revoked | Safe access-unavailable page; no revealing object preview; recover session/context |
| Deleted / retired / closed | Historical record or safe unavailable message according to permission; explain permitted next step |
| Storage full / unavailable | “Not saved”; preserve in-session text where possible and expose recovery |
| Session expires | Preserve permitted draft; reconnect/sign in; do not claim fresh authorization offline |

Observation time, recording time, and receipt time remain distinguishable. Default operational time is UTC; optional local display always includes zone and does not alter stored meaning. Use absolute times alongside relative age at critical decision points. Device clock discrepancy makes temporal certainty explicit and prompts correction; do not silently reorder evidence as if clocks were reliable.

Forms preserve user input after errors. Revalidate changing permissions, versions, quantities, and destination at acceptance. Show only authorized choices in selectors. Long forms use visible progress and resumable drafts; emergencies and check-ins use short paths. No workflow depends only on hover, drag-and-drop, color, or an undiscoverable shortcut.

## 21. Responsive, accessibility, and field use

Wide desktop supports sidebar, main work area, and optional secondary context panel. Medium screens collapse the secondary panel below content before shrinking operational text. Small screens use a compact persistent context/emergency/sync header, full-width task flow, and a short bottom navigation: Home, role-relevant work queue, Lookup, More. Full navigation lives in More; emergency access never depends on it.

On narrow screens, tables become ordered record lists exposing identity, severity/state, location, age, owner, and next action. Comparison-heavy tables may retain labeled horizontal scrolling with identity fixed, but emergency/check-in tasks must not require sideways scrolling. Secondary fields expand on demand; all important actions remain available.

Scope selectors and emergency drawers use full-screen sheets on small screens. Quantity fields support appropriate keyboards and explicit units. Provide large, separated controls suitable for hurried use and reduced dexterity. Avoid tiny icon-only controls for acknowledge, report, receive, or location selection. Save state remains visible near the submit/result area.

Target accessible contrast, visible keyboard focus, semantic headings/table labels, screen-reader status announcements, reduced motion, zoom/reflow, and meaningful touch targets. Validate to WCAG 2.2 AA during implementation; this document does not claim conformance. Critical arrivals use a concise live announcement once, not constant reading of timers. Sound is supplemental, never the sole signal. Charts and graphs have equivalent tables/lists. A map failure cannot block response.

Use restrained operational styling: neutral surfaces, strong typography hierarchy, reserved emergency color, text labels on states, consistent numeric alignment, and clear unit/time notation. Density can be comfortable or compact without changing priority or removing evidence. Avoid perpetual motion, decorative telemetry, blinking dashboards, and color-coded certainty unsupported by data.

Low bandwidth: prioritize text/status over imagery, load attachments on demand, make download coverage explicit, and keep emergency/check-in forms usable without maps. Thousands of registry records require bounded pages or accessible windowing, server/cached filtering as applicable, stable selection, and explicit total/coverage. Do not require downloading all assets to open an incident.

## 22. Reports, administration, and session entry

Reports start with purpose-based templates: situation handoff, personnel accountability, cargo/manifest reconciliation, inventory/restock, asset availability, resource runway, incident summary, mission blockers, and sync coverage. Each report records scope, filters, observation cutoff, generation time, coverage, pending/conflicted data, and author/source. A downloaded report is a snapshot; subsequent recovery does not rewrite it. Restricted fields are excluded unless separately authorized for export.

Administration landing shows access requests/problems, failed synchronization, unresolved conflicts, and configuration completeness. Daily cargo and personnel statistics appear only through a separately granted operational workspace. Policy screens show effective scope/version, owner, thresholds, escalation rules, preview of affected cases, and change history. Location configuration allows new types and capabilities without adding new primary navigation.

Session entry distinguishes demo role selection from real sign-in. Real users land in their default authorized context, or a context chooser when no default exists. No assignments produces a clear access/setup state, not an empty mission dashboard. First online sign-in establishes authorized data coverage; offline entry requires a previously provisioned account/device and valid offline policy. Profile shows identity and scope; sensitive authentication recovery follows the actual identity provider once selected.

## 23. End-to-end journey contracts

| Journey | Entry → main steps → result | Failure/edge requirement |
|---|---|---|
| Command triages station risk | Overview → location exception → source incident/resource → assign/follow up | Every step retains scope and data age; observer has read-only path |
| Leader prepares expedition | Registry → resumable plan → people/resources/milestones → readiness review → lifecycle transition | Missing information remains explicit; no invented readiness approval |
| Logistics receives partial shipment | Manifest → reconcile actual quantities → destination review → stock/asset links → discrepancy queue | Duplicate submission cannot duplicate receipt; pending acceptance visible |
| Station requests resupply | Runway warning → inspect stock/rate/reserve → restock request → linked shipment → receipt | Planned resupply does not increase actual stock |
| Field team reports offline | My team → record observation → durable local save → outbox → receipt | Local success never claims headquarters awareness |
| Safety follows overdue team | Check-ins → evidence/communications → owner/contact attempt → incident → response/outcome | Stale sync does not declare safe or missing automatically |
| Manager marks required asset damaged | Asset → condition report → review affected tasks → save → blocker/incident links | Operation readiness updates; no autonomous cancellation/dispatch |
| Operator resolves conflicting custody | Pending transfer → conflict evidence → authorized reconciliation → confirmed result/history | Preserve both observations; do not overwrite with latest timestamp alone |
| HQ switches locations mid-edit | Form with locked target → context switch prompt → keep/save/discard | No silent retargeting from Maitri to Bharati |
| Observer produces handoff | Scoped report → preview permissions/coverage → export | No edit controls or unauthorized personal data in output |

## 24. Screen inventory and future implementation sequence

These are screen identifiers, not route code. Canonical entity screens may be reached from several filtered parents. List, detail, form, and history variants use the common state rules above.

| Screen family | Required screens / variants |
|---|---|
| Entry | Sign-in, demo entry, context chooser, no access, session recovery, offline access unavailable |
| Shell | Role home, search/results, command palette, emergency drawer, alert tray, profile/device preferences |
| Command | Organization overview, attention queue, location comparison |
| Expeditions | Registry, create/edit plan, overview, plan/milestones, team, logistics, resources, operations, safety, activity, lifecycle review |
| Locations | Registry, overview and contextual tabs, authorized configuration, position/history where applicable |
| Logistics | Overview, cargo registry/detail/create/edit/history, shipment registry/detail/legs, manifests/container registry/detail/revision, dispatch/transfer/receipt, exceptions, lookup/result/label |
| Resources | Overview, stock registry/detail/movements/count/adjustment/restock, asset registry/detail/assignment/inspection/maintenance/retirement, station/expedition/resource runway and trend/scenario |
| People & Safety | Overview, personnel directory/detail/assignment/restricted-contact view, team registry/detail, check-in board/report/timeline, incident queue/create/detail/response/resolution/history |
| Mission Operations | Workboard, operation detail/create/edit, dependencies list/link/review, impact timeline, scoped graph, milestone review |
| Sync | Device queue/detail, locations/datasets, failures/retry, conflicts/detail, history, offline readiness/storage recovery |
| Alerts / Reports | Alert center/source detail, report catalog/filter/preview/export result |
| Administration | Users/access/scopes, organization/location configuration, policies/version history, authorized conflict resolution, audit, provider status |
| Recovery | Not found, forbidden/access unavailable, uncached/offline, partial data, storage failure, expired session, retired/closed record |

Suggested build order, only after implementation authorization:

1. Shared shell, context contract, role/capability presentation, canonical navigation, global status language, and entity/list patterns.
2. Safety vertical journey: Command → check-in board → team → incident → response timeline, including stale/offline presentations.
3. Logistics vertical journey: lookup → cargo → shipment/manifest → partial receipt → inventory/asset consequence.
4. Expedition and location overview composition using those same source views; personnel and resource workflows.
5. Deterministic runway, operations/dependencies, and linked consequence explanations.
6. Complete PolarSync recovery/conflict experience, reports, administration, and role coverage. Offline state design begins in step 1, not here.
7. Responsive/accessibility validation, large-record behavior, real authorization and synchronization verification before claiming operational readiness.

Align this sequence with the existing phase plan during implementation planning. Do not silently remove earlier requirements or claim mock success proves multi-client sync. This document supplies UX contracts, not API definitions, database schemas, or a replacement technology stack.

## 25. Acceptance scenarios and policy gates

Acceptance scenarios for the implementing team:

1. A critical incident at an authorized location outside the current filter appears globally without taking focus or losing an unsaved form.
2. Switching from Bharati to Maitri cannot retarget a receipt or personnel assignment already being edited.
3. An offline check-in says Saved locally and remains pending through restart; headquarters sees no fabricated receipt.
4. A late-arriving old check-in displays observation and receipt times, does not incorrectly reset freshness, and does not silently resolve an incident.
5. A partial manifest receipt credits only accepted quantities, retains discrepancies, and is not duplicated on retry.
6. Two conflicting stock/custody changes show provisional consequences and require appropriate reconciliation.
7. Missing/stale consumption input prevents a Healthy runway conclusion; every computed risk explains its threshold.
8. One station serving two expeditions does not double-count people, shared stock, or assets in Command totals.
9. A new warehouse, vessel, or non-Antarctic station works within the same registry, context selection, and location detail structure.
10. An observer can navigate and export permitted summaries without mutation controls; an Admin without clinical access cannot retrieve restricted details.
11. Search offline differentiates uncached from verified not found and respects account/scope boundaries.
12. A dependency cycle is explained and rejected; a waiver remains visible as a waiver and does not claim the prerequisite was met.
13. Storage failure produces Not saved rather than a success toast; retry after uncertain delivery refers to the original operation.
14. Keyboard-only and narrow-screen users can report, inspect, and acknowledge emergencies without a map or horizontal table navigation.
15. A report includes coverage and data cutoff; unknown locations cannot disappear into a misleading all-clear summary.
16. Closing/reopening an incident preserves the action history and distinguishes locally pending from shared accepted state.

Policy decisions to settle before non-fictional operational use:

| Decision | Responsible stakeholder | Frontend dependency |
|---|---|---|
| Check-in schedules, grace, missing declaration, on-behalf rights | Mission leadership + Safety | Due/overdue rules, reporting form, escalation |
| Resource reserve, rate windows, C/W thresholds, recovery rules | Station/resource owners + Command | Explainable runway states and alerts |
| Incident severity, acknowledgement rights, escalation channels/deadlines | Safety + Command | Global interruption and response authority |
| Offline access duration, device restrictions, sensitive caching, retention | Organization security/data owner | Session/offline readiness and recovery |
| Scope grants, cross-location handoffs, conflict resolvers | Organization administrator + operational owners | Navigation, action and reconciliation authority |
| Readiness checks and override rules | Expedition leadership + Safety | Assignment and lifecycle review |
| Dataset freshness expectations and clock-error tolerance | Operational owners + sync lead | Coverage labels and stale/unknown behavior |
| Operational performance and usability targets | Product owner + representative operators | Measured release criteria rather than invented benchmarks |

Until approved, demonstration policies must be explicitly labeled fictional/configurable. The IA and workflows can be implemented against those examples without presenting them as institutional policy.

## 26. Brief coverage and handoff

| Supplied brief area | Architecture sections |
|---|---|
| Product/current scope/core capabilities/objectives (1–4) | 1–2, 7–16, 20–22 |
| Eight roles (5) | 3, 4, 22 |
| Global IA and navigation (6–7) | 4–5 |
| Hierarchy and three dashboard levels (8–11) | 6–9 |
| Cargo, inventory, assets (12–14) | 10–11 |
| Personnel/check-ins (15–16) | 12 |
| Runway/dependencies (17–18) | 13–14 |
| Emergency/PolarSync/alerts (19–21) | 15–17 |
| Search/components (22–23, attachment truncated) | 18–20 |
| Responsive, system states, future implementation planning requested in introduction | 20–25 |

Engineering handoff is complete at the product-structure level when every screen family uses the shared context, permission, freshness, history, and recovery contracts; the acceptance scenarios have corresponding verification plans; and unapproved operational values remain explicit policy inputs. Pixel-level design and application implementation are subsequent work.
