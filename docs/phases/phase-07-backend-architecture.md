# Phase 07 — Backend architecture and data contracts

Status: planned; implementation is not complete.
Priority: P0. Owner: Backend Lead with Product Architect.

## Objective, prerequisites and ownership

Deepen the API and data contracts established in Phase 01 after the frontend quality gate passes. Design only; implementation follows in Phase 08.

Affected areas: ARCHITECTURE.md/API contract section, entity model, migrations design, permissions and sync protocol.
Agents/skills: Backend Lead designs; Product Architect reviews; security reviewer checks auth and isolation boundaries.
Dependencies: planned FastAPI/Pydantic, SQLAlchemy/Alembic, PostgreSQL; no database schemas are created by this planning document. Pin compatible versions when implementation is authorized.

## Architecture and work order

- [ ] Use a modular monolith: identity, expedition, logistics, personnel, incidents, policy/calculation and sync modules. No microservices, Redis or Kubernetes requirement.
- [ ] Define `/api/v1` REST endpoints and OpenAPI contracts; keep browser calls same-origin and use a development proxy.
- [ ] Generate TypeScript response/request types from the reviewed OpenAPI contract when implementation begins; preserve runtime Zod validation for untrusted inputs.
- [ ] Model UUID identifiers, UTC timestamps, integer server versions, actor/device metadata and expedition scope consistently.
- [ ] Use database transactions for business changes, processed-event deduplication, audit and delta log.
- [ ] Design one server worker for overdue evaluation using PostgreSQL coordination. A missing worker health signal is visible in operations; no claim of 24/7 monitoring before deployment verification.
- [ ] Define provider interfaces for procurement, document verification, identity, environmental context and signature; V1 supplies labeled mock implementations.
- [ ] Keep PII and restricted clearance payloads in separate projections/endpoints; server authorization also applies to bootstrap, deltas, audit and conflicts.

## Public interfaces

| Interface | Minimum behavior |
|---|---|
| `POST /auth/login`, `POST /auth/logout`, `GET /auth/me` | Server session, current capabilities/scopes, explicit unauthorized state |
| `GET /expeditions`, `POST /expeditions`, `GET /expeditions/:id` | Scoped list, admin creation, baseline detail |
| `/expeditions/:id/{missions,milestones,cargo,containers,inventory,assets,personnel,teams,incidents}` | Typed list/detail operations; direct writes use same command handler as sync |
| `/personnel/:id/clearance` | Medical-capability-only payload; not included in general personnel reads |
| `POST /sync/push` | Event batch; per-event accepted/duplicate/conflict/rejected result; server version and canonical result |
| `GET /sync/pull?cursor=...` | Authorized changed records/tombstones, stable watermark and pagination; never full DB upload |
| `GET /sync/bootstrap?expedition_id=...` | Consistent authorized snapshot + cursor; used once or explicit recovery |
| `GET /conflicts`, `POST /conflicts/:id/resolve` | Admin escalation and version-checked explicit resolution |
| `/alerts`, `/audit`, `/admin/users` | Role/scoped reads; controlled admin changes; audit append-only |
| `GET /health/live`, `GET /health/ready` | Process health vs dependency/migration readiness; no secrets |

Read-list contract: `items`, `nextCursor`, `hasMore`; filters/search/sort are allowlisted. Stable ID tie-breaker prevents pagination gaps. Responses include schema version where persisted/offline compatibility requires it.

Error contract: stable code, safe message, field errors when appropriate, request ID and retriable indicator. Validation=422, unauthenticated=401, forbidden=403, missing=404, version conflict=409, throttled=429. Transient 5xx/timeouts are retryable within bounds; invalid input is not.

Browser transport uses fetch + AbortController, credentials and normalized errors. Read timeout default 15 seconds; sync timeout 30 seconds, configurable. Retry only transient operations safely: bounded exponential backoff with jitter, same event ID, respect Retry-After. Never blindly retry authentication or validation failures. There is one domain event replay mechanism.

## Planned entities and constraints

All expedition entities reference their owning expedition; cross-expedition foreign references are rejected. UUIDs allow offline creation. Ordinary operational removal uses audited tombstones; no cascade erases audit or unsynced dependencies.

| Entity | Core fields and relationships | Index / ownership / lifecycle |
|---|---|---|
| User, RoleGrant, Session | Identity, password hash, role, expedition grants, disabled state; opaque session hash/expiry | Unique normalized username; grants by user+expedition; admin manages, session revocable |
| Expedition | Name/station/year, commander, dates, transport, mission summary | Commander/station/date indexes; admin creates, archived after operation |
| Mission, Task, Objective | Expedition, assigned teams, interval, planned/affected dates, status, description | Expedition/status and team indexes; A/C manage; retained historically |
| Personnel, Team, TeamMembership | Fictional profile, role, emergency contact, mission assignment, membership | Expedition/team; minimize emergency contact exposure; membership dated |
| ReadinessSummary, ClearanceDetail | Eight checklist results/acknowledgements; restricted medical/psych notes separate | Personnel ID; clearance M only; no general sync of restricted notes |
| Cargo, Container | Identifier, quantity/weight/dimensions, handling, priority, location, status, container, destination, hazard/temp | Unique scoped identifier; expedition/status/container; audited transitions |
| InventoryItem, StockMovement | Resource/unit/batch/expiry, usable stock, rate, reserve; delta/source/destination | Expedition/resource/location; transactional quantity constraints; append movements |
| Asset | Category/handling/condition/location, assignment, maintenance dates/status | Expedition/assignment/status; cargo linkage; auditable retirement |
| CheckIn | Team/person, mission, timestamp, coordinates, status, vehicle, battery, weather, expected next, device/note | Team+timestamp and expected-time indexes; append, corrections auditable |
| Incident, IncidentAction | Type/severity/context/owner/status/resolution; chronological actions | Expedition/status and overdue episode key; actions append-only |
| Milestone, Dependency | Planned date, predecessor links, source/target/type | Expedition; unique edge; acyclic domain validation |
| ResourcePolicy | Warning/critical thresholds, resource and revision | Expedition/resource unique active policy; history retained |
| ProcessedEvent, ChangeLog, Conflict | Event ID/digest/outcome; committed delta sequence; base/local/server values | Unique event ID scoped tenant; cursor index; admin resolves conflict with current version |
| Alert, AuditEvent | Episode/source/severity/ack; actor/device/UTC/change/outcome | Unique alert episode; expedition/time/source; audit immutable in ordinary APIs |

Use relational fields for queried invariants. JSON may hold typed event payloads and provider metadata, not replace core relationships. PostGIS is deferred unless a concrete spatial query needs it; numeric validated latitude/longitude suffice for V1 last-known location.

## PolarSync protocol and consistency

1. Client creates UUID event, original actor/device/expedition, entity type/ID, operation, base server version, UTC time and changed payload. Operational projection, local audit and outbox commit atomically.
2. Keep last acknowledged server state separate from local pending projection. Pulling remote data never overwrites pending work invisibly.
3. Send events in per-entity order. Multiple local edits retain ordering/predecessor references; after an acknowledged earlier local edit, rebase the next event onto that acknowledged version. Do not rebase over a conflicting remote edit automatically.
4. Server authenticates the current session, validates expedition/capability and payload, then deduplicates event ID + payload digest. Reuse of an ID with different content is rejected. Client-supplied actor identity cannot impersonate another user.
5. For mutable records compare base version under a transaction/row lock. Match: apply once, increment version, append audit/change log and remember outcome. Mismatch: persist conflict, retain both versions and block dependent events for that entity.
6. Append-only events still enforce uniqueness and domain constraints. Check-ins do not bypass assignment authorization.
7. Return per-event acknowledgement. Client transaction records canonical version and status; transport failure keeps events pending. Duplicate replay returns original outcome without repeating business effects.
8. Pull committed authorized deltas by cursor, including tombstones. Use a commit-safe watermark, not an unconstrained pre-commit sequence: V1 can serialize change-log cursor allocation with a transaction-locked counter row. Never advance cursor past invisible in-flight changes.
9. Admin resolution specifies conflict and expected current server version, retained/merged values and reason. If server changed again, resolution conflicts again. Result is auditable and broadcast through deltas.
10. A permission change or expired session halts unauthorized replay. Preserve original event actor and explicit rejected reason; do not silently relabel another user's work as the new session.

## Authentication and offline scope

Use institutional-style admin-provisioned accounts with password hashing and server sessions for V1. No public signup, email service, OTP or government SSO dependency. Browser session cookie: Secure, HttpOnly, SameSite with appropriate policy; unsafe requests require CSRF protection and exact-origin checks. Native credential transport is reviewed later.

Offline continuity is available only after a successful authorized bootstrap on the same device/account. It provides cached operational functionality, not current server authentication. Reauthenticate before server sync when required. Real-world offline lease/revocation and at-rest protection need institutional policy; use fictional data until then.

## Verification and acceptance

- [ ] Map every frontend command to endpoint/event and permission.
- [ ] Review entity lifecycle, unique IDs, indexes, tombstones and cross-expedition references.
- [ ] Walk through duplicate replay, two-client conflict, out-of-order events, stale resolution, clock skew and interrupted pull.
- [ ] Confirm bootstrap/pull cannot reveal restricted notes or another expedition.
- [ ] Check OpenAPI examples against frontend fixtures and errors.
- [ ] Document policy assumptions explicitly instead of writing schemas prematurely.

## Exit condition

Backend architecture is decision-complete for V1: endpoints, event ordering, ownership, auth, data boundaries and recovery are documented and compatible with frontend services.

## Risks and recovery

Outbox ordering and cursor races can lose data even when individual requests succeed. Review transaction boundaries and committed-cursor semantics before implementation.

## Work excluded from this phase

Database creation in this planning task, microservices, real government connections, AI pipelines, generic uploads and production sensitive-data rollout.

Return to [overall workflow](../../plan.md).
