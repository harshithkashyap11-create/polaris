# Phase 10 — Authentication, authorization and privacy hardening

Status: planned; implementation is not complete.
Priority: P0. Owner: QA/Security Reviewer; implementation owners fix findings.

## Objective, prerequisites and ownership

Verify already-implemented controls end to end. Security began in Phase 01 and backend authorization in Phase 08. Requires integrated checkpoint H.

Affected areas: session middleware, permissions, cache isolation, restricted payloads, input handling, CSP/headers and SECURITY.md.
Agents/skills: read-only security reviewer; use installed Codex Security skill under its actual instructions when conducting the scan; owners implement bounded fixes.
Dependencies: existing application stack and dependency audit tooling; no new security platform by default. Pin compatible versions when implementation is authorized.

## Permissions matrix

All permissions are also expedition-scoped; an account's role alone never grants every expedition. Admin does not automatically receive restricted medical detail. “Report” does not imply resolve or administer.

| Capability | Admin | Commander | Logistics | Medical/Safety | Scientist | Field |
|---|---|---|---|---|---|---|
| Create expedition/users/grants | Yes | No | No | No | No | No |
| Configure missions/milestones/teams | Yes | Own expedition | No | No | No | No |
| View operational overview | Yes | Own expedition | Logistics scope | Safety scope | Assigned mission | Assigned team |
| Create/move cargo and assets | Yes | View | Yes | View relevant supplies | View assigned | View assigned |
| Adjust consumables | Yes | View | Yes | Medical supplies only | No | No |
| Configure runway thresholds | Yes | Own expedition | View | View relevant | No | No |
| View eight readiness summary flags | Yes | Own expedition | Operational minimum | Yes | Own/team minimum | Own minimum |
| View/edit restricted clearance | Only additional medical grant | No | No | Yes | No | No |
| Assign despite readiness warning | Yes, audited | Yes, audited | No | Acknowledge safety context | No | No |
| Submit check-in | Authorized on behalf | Authorized on behalf | Own assignment | Authorized on behalf | Assigned team | Assigned team |
| Report incident | Scoped | Scoped | Scoped | Scoped | Scoped | Scoped |
| Manage/resolve missing-team incident | Yes | Yes | No | Yes | No | No |
| Manage vehicle incident | Yes | Yes | Assigned vehicle scope | Safety action | Report/update own observations | Report/update own observations |
| View/retry own outbox | Yes | Yes | Yes | Yes | Yes | Yes |
| Resolve version conflicts | Yes | No by default | No | No | No | No |
| Review audit/export | Authorized full operational | Own expedition subset | Own movements | Own restricted actions | Own actions | Own actions |
| Delete/purge operational history | No ordinary API | No | No | No | No | No |

User disabling/revocation is immediate server-side. Offline devices cannot learn changes until connected; reflect that limitation in the policy. Authorized operational deletion uses tombstones, not history removal. No generic moderation workflow is needed.

## Work

- [ ] Verify role and object authorization at endpoints, bootstrap, pull, push, conflict comparison and exports; reject arbitrary requested roles/actors.
- [ ] Cookie session is Secure/HttpOnly with suitable SameSite policy; rotate at login/privilege change, revoke at logout; hash server session secrets and passwords appropriately.
- [ ] CSRF controls and exact-origin checks cover unsafe methods; no broad credentialed CORS wildcard.
- [ ] No auth tokens in localStorage, application URLs, logs or service-worker caches.
- [ ] Render user content as text; avoid unsafe HTML. Restrict external links/redirects and validate every backend input.
- [ ] Use production CSP and other appropriate response headers; allow only required script/connect/media origins. Test PWA worker execution under the final policy.
- [ ] Review error/log redaction, environment exposure, dependency vulnerabilities and debug endpoints.
- [ ] Ensure general personnel, audit and conflict payloads do not indirectly leak clearance detail.
- [ ] Namespace local storage by account and expedition; logout locks access while retaining same-account pending work for recovery.
- [ ] No real PII enters public demo; use fictional emergency contacts and location histories. No third-party analytics or replay recording by default.
- [ ] Define retention/deletion policy before real deployment; user-requested erasure and immutable operational audit need institution-specific reconciliation.
- [ ] Document threat boundaries, reporting contact, accepted prototype limitations and remediation owners in SECURITY.md.

## Verification and acceptance

- [ ] Attempt forbidden route and direct API requests for each role, including altered IDs and cross-expedition references.
- [ ] Test login throttling, invalid session, logout, expired session, CSRF and open redirects.
- [ ] Inspect browser storage/cache/network payloads after role changes and logout.
- [ ] Test XSS strings in names/notes, oversized payloads and invalid coordinates.
- [ ] Confirm no secrets in repository or frontend bundle.
- [ ] Fix and reproduce verification for every blocking security finding; record accepted fictional-demo limitations.

## Exit condition

Security release gate passes for the fictional demo; no known exploitable authorization, sensitive-data disclosure or secret-exposure blocker remains.

## Risks and recovery

PWA local data is accessible to the browser/device owner; client checks are not robust access control against that owner. Real medical caching and operational deployment require stronger device and offline-access policy.

## Work excluded from this phase

Claims of government certification, production medical-data readiness, speculative compliance claims or broad unsolicited rewrites.

Return to [overall workflow](../../plan.md).
