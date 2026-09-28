# Phase 08 — Backend implementation

Status: planned; implementation is not complete.
Priority: P0/P1. Owner: Backend Lead.

## Objective, prerequisites and ownership

Implement the reviewed backend, including authorization from the first protected endpoint. Requires Phase 07 contract review and frontend gate F.

Affected areas: backend modules, database migrations, seed data, containers, API tests and OpenAPI output.
Agents/skills: Backend Lead owns writes; QA/Security reviewer inspects transactions and permission tests.
Dependencies: FastAPI, Pydantic, SQLAlchemy, Alembic, PostgreSQL driver, Argon2 password hashing and pytest; container runtime for reproducibility. Pin compatible versions when implementation is authorized.

## Work sequence

- [ ] Create reproducible API/database development setup and migrations; configuration validates required secrets and environment.
- [ ] Implement admin-provisioned identity, hashed passwords, opaque sessions, CSRF protections and scope/capability checks before operational endpoints.
- [ ] Seed the same fictional expedition and stable IDs as frontend fixtures. Keep demonstration accounts confined to the demo environment.
- [ ] Implement expedition/missions/personnel, logistics/inventory/assets and incidents with validated domain commands.
- [ ] Implement runway and dependency calculations; cross-language golden fixtures ensure frontend offline outputs agree with authoritative server outputs.
- [ ] Implement idempotent push, committed-cursor pull, bootstrap, tombstones and explicit conflicts/resolution.
- [ ] All state changes append audit records with actor, device, receive/event time and result. No general audit update/delete endpoints.
- [ ] Add a restart-safe overdue evaluator. Claim work using database coordination; unique episode constraints prevent duplicate alerts/incidents.
- [ ] Add mock provider adapters, with Mock status in responses and no live credentials.
- [ ] Bound request size, event batch count and pagination; rate-limit login and expensive endpoints. Use safe structured logs with request IDs.
- [ ] Provide readiness/liveness endpoints and documented setup/reset commands for fictional demo data.
- [ ] Generate client contract types and compare with the frontend interface; resolve drift through the architect.

## Verification and acceptance

- [ ] Fresh database upgrades from zero and reproducible seed pass.
- [ ] Role/expedition denial tests cover every protected endpoint and sync payload.
- [ ] Parallel conflicting requests accept one version and expose the other; replay does not duplicate stock or actions.
- [ ] Event-ID content mismatch is rejected; malformed/cross-expedition references fail safely.
- [ ] Worker restart/retry does not duplicate overdue episodes.
- [ ] Date, consumption, unit and graph fixtures match frontend expected outputs.
- [ ] Transaction rollback leaves no partially applied event or misleading acknowledgement.
- [ ] Health endpoints distinguish running API from unavailable database.

## Exit condition

Checkpoint G: APIs, migrations, seed and worker run reproducibly; authorization and sync invariants have automated evidence.

## Risks and recovery

An endpoint that omits authorization is a blocker even if frontend navigation hides it. Use centralized checks and negative API tests. Record migrations and back up before any shared database change.

## Work excluded from this phase

Public production exposure before integration/security gates, native work, real personal data and live external platform credentials.

Return to [overall workflow](../../plan.md).
