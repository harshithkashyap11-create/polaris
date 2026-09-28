# Phase 15 — Monitoring and measured improvements

Status: planned; implementation is not complete.
Priority: P1/P2. Owner: Implementation Lead.

## Objective, prerequisites and ownership

Keep deployed behavior observable and improve verified weak points. Basic health/error monitoring begins in Phase 13; this phase maintains it.

Affected areas: operations dashboards/runbooks, safe logs, issue backlog, dependency maintenance and product feedback.
Agents/skills: owner triages; scoped QA/security/performance reviewers investigate concrete issues.
Dependencies: hosting health/log tooling first; optional error-monitoring provider only after privacy review. Pin compatible versions when implementation is authorized.

## Work

- [ ] Track availability, API failure rate/latency, worker heartbeat, last successful sync, pending age, conflict volume, failed events and storage errors without logging sensitive payloads.
- [ ] Keep client failures scoped by release and safe request ID; redact names, coordinates, medical details, notes and credentials.
- [ ] No session replay or third-party behavioral analytics by default. Add Sentry or similar only if scrubbed diagnostics solve a measured problem; no blanket telemetry deployment.
- [ ] Define alert owners/actions: unavailable service, stalled worker, growing pending queue, migration failure and abnormal auth failures.
- [ ] Rehearse backup restoration and release rollback on a schedule appropriate to the deployed environment.
- [ ] Triage feedback against original goals; keep a bounded backlog and distinguish defect, usability improvement and new feature.
- [ ] Review dependencies/releases and security advisories; test updates against offline migration and outbox compatibility.
- [ ] Track real completion time of lookup/check-in/incident tasks; optimize observed friction.
- [ ] Validate production policies with NCPOR/mentors before introducing real personnel data or operational use.
- [ ] Revisit mobile conversion only with evidence from Phase 14 criteria.

## Monitoring ownership and incident response

The implementation owner receives hosting alerts and acknowledges investigation. Preserve logs and pending data, identify the affected version, restore a known-good service when safe, then document cause and regression coverage. Product incidents in Polaris and software-service incidents must be distinct.

Use small releases from `main` with tagged versions and rollback notes. Experimental V2 work stays off the submitted stable tag until verified.

## Verification and acceptance

- [ ] Controlled failure triggers a useful alert with no sensitive data.
- [ ] Worker outage, API outage and client offline state are distinguishable.
- [ ] Restore/rebuild procedure works on a clean environment.
- [ ] A sampled dependency update preserves local data and synchronization behavior.
- [ ] Backlog priorities are linked to evidence and current release goals.

## Exit condition

Ongoing phase: each maintenance release closes its specific acceptance cases. No permanent claim of “done” for monitoring.

## Risks and recovery

Excess telemetry can expose sensitive information or create noise. Prefer operational metrics and explicit retention/redaction; expand only for a diagnosed need.

## Work excluded from this phase

Automatic feature expansion, unreviewed agent/tool installations, unbounded analytics and production-policy assumptions.

Return to [overall workflow](../../plan.md).
