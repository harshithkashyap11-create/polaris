# Phase 13 — Deployment, repository and SIH submission

Status: planned; implementation is not complete.
Priority: P0/P1. Owner: Implementation Lead.

## Objective, prerequisites and ownership

Deliver a usable public demo and reproducible source repository/PPT without overstating implementation. Requires security, QA and performance gates for an integrated release; a frontend-only preview must be labeled accordingly.

Affected areas: container/build configuration, hosting, environment setup, CI, README/DEPLOYMENT.md and submission artifacts.
Agents/skills: Deployment reviewer plans read-only; implementation owner deploys within user authorization; presentations skill used when creating the actual PPT.
Dependencies: GitHub account/repository, hosting account and budget decision before provisioning; container runtime and managed PostgreSQL for integrated deployment. Pin compatible versions when implementation is authorized.

## Hosting recommendation and tradeoffs

Default target: one Render web service running the built frontend and FastAPI under the same HTTPS origin, plus managed PostgreSQL. Serve hashed static assets with immutable caching, HTML/service worker with update-friendly cache headers, and API/session responses no-store. This simplifies session cookies and avoids split-origin credential/CORS complexity. Use a supported plan appropriate for the demo; no uptime promise based on a free tier.

Alternatives: Vercel/Netlify/Cloudflare static hosting is suitable for a labeled frontend preview, but integrated deployment needs an API proxy/session plan. Railway/Fly/VPS can host the container, but add account/configuration choices without product benefit today. Do not introduce cloud-provider-specific services into domain logic.

References: [Render service types](https://render.com/docs/service-types), [Render PostgreSQL](https://render.com/docs/postgresql-creating-connecting), [FastAPI containers](https://fastapi.tiangolo.com/deployment/docker/).

## Deployment work

- [ ] Resolve exact submission cutoff, destination repo and hosting budget/account. Never infer approval to incur charges.
- [ ] Build reproducible frontend/API images with pinned dependencies; keep secrets in hosting secret configuration.
- [ ] Document migrations, seed, start, reset of fictional demo data, health checks and local reproduction.
- [ ] Run migrations as a controlled release step; configure DB connection limits and backup/restore expectations.
- [ ] Configure HTTPS, same-origin paths, CSP/security/cache headers, SPA deep-link fallback excluding `/api` and correct service-worker scope.
- [ ] Public demo uses only seeded fictional data. Limit capabilities and resource usage; do not expose unrestricted provisioning or real credentials.
- [ ] Enable readiness/uptime checks and safe request/error logs; rehearse rollback to previous image and compatible database state.
- [ ] Test new-device bootstrap/install, physical offline workflow, public URL deep links, session behavior and real conflict from separate clients.
- [ ] Tag the submission revision. Published demo, screenshots, PPT and README must refer to the same revision.

## Repository deliverable

- [ ] Clear product summary, fictional-data declaration and actual status per feature.
- [ ] Exact prerequisites and install/run/build/test commands.
- [ ] `.env.example` containing placeholders only; migration/seed instructions and API contract location.
- [ ] Architecture and phase links; acceptance evidence and original PRD amendments.
- [ ] Demo accounts/setup confined to demo environment; no secrets, build caches or private data committed.
- [ ] License choice confirmed by owner before adding one; do not assume ownership authorization for third-party assets.
- [ ] Lightweight feature/fix branches; PR review where available; squash completed changes; `main` remains runnable.

## PPT and demo story

Follow any official submission template if supplied. Otherwise use a concise 10-slide baseline: problem/context; personas; product workflow; overdue-team story; offline cargo identifier story; architecture; real PolarSync/conflict; evidence/acceptance; current limits and roadmap; repository/demo link and conclusion.

Use screenshots from the current working build, readable diagrams and honest Mock/Planned labels. Camera scanning must be described as V2. PWA persistence must not be called Android SQLite. Demonstrate: command overview → overdue team → incident action → disconnect → identifier lookup/stock/check-in → restart → reconnect → pending reconciliation/conflict → updated command overview.

## CI/CD gate

Lint + typecheck + unit/component checks + frontend build + backend tests/migrations + integrated smoke + dependency/secret checks. Run offline/service-worker tests against the built artifact. Deploy preview first; release/tag only after checks. Retain a working local demo as a fallback for venue network failure.

## Verification and acceptance

- [ ] Fresh checkout follows README successfully.
- [ ] Public URL serves correct tagged build; HTTPS/deep links/offline install work.
- [ ] Credentials, logs and artifacts expose no secrets/real PII.
- [ ] Backup/restore or documented demo rebuild is rehearsed; rollback preserves pending-event compatibility.
- [ ] Source repo and PPT links open; deck claims match acceptance evidence.
- [ ] Record a short verified demo if useful for submission reliability.

## Exit condition

Checkpoint J: agreed repository and PPT delivered; public demo usable when hosting is provisioned; claims, revision and acceptance status agree. Integrated production readiness is never inferred from publication alone.

## Risks and recovery

Unknown cutoff/budget/account can block deployment. Resolve before release day; retain reproducible local build. Never advertise mock sync as a real backend feature.

## Work excluded from this phase

Native conversion, production institutional data, unapproved paid resources and feature additions during release freeze.

Return to [overall workflow](../../plan.md).
