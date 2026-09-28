# Phase 05 — PWA, local persistence and offline behavior

Status: planned; no implementation completed by this document.
Priority: P0. Owner: Frontend Lead with PWA Reviewer.

## Objective, prerequisites and ownership

Turn stable frontend journeys into an installable application that reloads offline and preserves accepted operations. Requires Checkpoint D and the command/repository interface.

Affected areas: manifest, service worker, local repository, storage/version migrations, sync coordinator interface and install/update UI.
Agents/skills: PWA Reviewer audits; Frontend Lead owns changes; QA checks restart/update scenarios.
Dependencies: Vite PWA with Workbox injectManifest, Dexie/IndexedDB; no separate mutation queue or background-sync dependency. Add dependencies only when this phase needs them; pin compatible versions and commit the lockfile.

## Work sequence

- [ ] Add brand icons including maskable variants, start URL, scope, standalone display, theme/background colors and an offline fallback. Do not lock orientation without a demonstrated need.
- [ ] Precache a bounded application shell and core operational route chunks needed for offline use, including lazy chunks selected for offline readiness.
- [ ] Persist expedition snapshot, authorized minimal personnel context, cargo/assets/inventory, missions/check-ins/incidents, local audit, outbox and sync cursor in account-scoped IndexedDB.
- [ ] A local command writes projection + outbox + local audit atomically. Announce acceptance only after commit. Quota/transaction failure yields a visible recoverable error.
- [ ] Request persistent storage where supported, show availability/capacity issues and record failure. Explain that browser/site-data deletion can still remove local work.
- [ ] Offline readiness appears only after core resources and required expedition records are present. An initial offline visit cannot invent data.
- [ ] Implement foreground sync triggers on startup, resume, connectivity recovery and manual request. Online status alone does not prove API reachability.
- [ ] Cross-tab sync obtains one coordinator lease; event idempotency remains mandatory if two tabs race. Cache updates notify other tabs.
- [ ] Stop network replay on 401; preserve pending work and ask for reauthentication. Different accounts never read each other's cache.
- [ ] Implement versioned, transactional local migrations; preserve unacknowledged events across upgrades. New release must understand the previous supported outbox format.
- [ ] Offer an unobtrusive install action only when applicable; support manual iOS instructions and already-installed/standalone states. Never block core work on install.
- [ ] Service-worker update prompts at an idle point. Do not force reload during a dirty form or active write. Keep pending events intact, and do not purge old caches until the new release is active and verified.

## Cache policy

| Resource | Strategy | Bounds and reason |
|---|---|---|
| Versioned JS/CSS/core local fonts/icons | Precache / Cache First | Release-versioned; finite build assets, verified before ready |
| Navigation shell | Cached app-shell fallback | Covers app deep links; API paths never receive HTML fallback |
| Noncritical public illustrations | Stale While Revalidate | Same-origin allowlist, limited count/age; avoid unnecessary network media |
| Login/session/clearance/API transport | Network Only; no-store | Never store sensitive API responses in service-worker caches |
| Operational records | Explicit IndexedDB repository | Validate authorized snapshots; transaction/outbox controls durability |
| Optional maps/weather | Not required for V1 | Later bounded/licensed cache; visible freshness; last-known textual context works without it |
| Translation bundles | Versioned assets when introduced | English initially; no runtime translation dependency |
| User uploads | Not implemented in V1 | Future dedicated quota, authorization and retention design |

Do not cache the entire origin, every GET response or private documents. Do not clear the operational database to fix a stale asset cache.

## Browser behavior and limits

Baseline: current Android Chrome and desktop Chrome/Edge; functional Safari/iOS support assessed on a real device. Installation and available background APIs differ. Use capability checks, not user-agent assumptions. Background Sync and Push are optional enhancements, never prerequisites for durable writes or overdue detection.

A closed browser is not an always-running emergency monitor. Local overdue evaluation runs on open/resume and while visible. The later server worker evaluates synchronized expected times; disconnected check-ins cannot be known to it until uploaded. Display that uncertainty.

References: [MDN storage quotas and eviction](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria), [MDN PWA installability](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable), [MDN Background Sync](https://developer.mozilla.org/en-US/docs/Web/API/Background_Synchronization_API), [Vite PWA documentation](https://vite-pwa-org.netlify.app/).

## Logout and recovery policy

Logging out immediately removes access to operational screens. Pending events remain quarantined for the same account until reauthentication and sync, or explicit informed discard; they are never transferred to a different identity. Ordinary logout does not silently erase accepted writes. Public demo stores only fictional information. Strong offline authentication/encryption for real sensitive data is a separate operational-release gate.

## Verification and acceptance

- [ ] Install and launch from icon on target browsers; test standalone and ordinary tabs.
- [ ] Load the expedition, physically disconnect, enter known identifier, change stock, add a check-in and incident action, close/reopen, verify all remain.
- [ ] Unknown/uncached identifier explains the difference; no false not-found assertion from an incomplete cache.
- [ ] Test quota failure, private browsing/unavailable storage and interrupted migration.
- [ ] Upgrade with unsynced events and dirty forms; no forced reload or lost changes.
- [ ] Verify cache inspection contains no auth/session/clearance responses.
- [ ] Verify account isolation and reauthentication behavior.
- [ ] Mock transport tests pass; label real server replay as pending Phase 09.

## Exit condition

Checkpoint E: installability, offline restart, local durability and safe update behavior are demonstrated on the declared browser matrix. This is a frontend/PWA milestone, not production authorization or real sync certification.

## Risks and recovery

Browser eviction, unsupported APIs, update races and duplicate coordinators are material risks. Use atomic transactions, persistent-storage request, explicit pending state, idempotency and recovery tests. Do not promise native durability from a web install.

## Work excluded from this phase

Mandatory background sync, push-based rescue guarantees, camera scanning, unlimited map caches, native plugins or real medical data.

Return to [overall workflow](../../plan.md). Failed gates return to this phase's implementation owner; they do not silently become completed work.
