# Phase 14 — PWA-to-mobile evaluation and conversion

Status: planned; implementation is not complete.
Priority: P2/P3. Owner: Product Architect then Mobile Owner.

## Objective, prerequisites and ownership

Evaluate native delivery after the PWA has working workflows and measured limitations. Requires checkpoint J plus a concrete mobile requirement. Do not install a wrapper during frontend development.

Affected areas: platform adapter interfaces, native shell if selected, device storage/auth/deep links and Android build setup.
Agents/skills: Mobile owner handles only platform integration; PWA and security reviewers verify behavior.
Dependencies: Android Studio first-run SDK setup and real phone; chosen runtime only after the checkpoint; iOS requires a later Apple build/signing environment. Pin compatible versions when implementation is authorized.

## Evaluation matrix

| Option | Reuse | Strength | Cost/limit | Decision rule |
|---|---|---|---|---|
| PWA only | All web UI/domain | URL/install delivery with least packaging work | Browser storage/background limits | Keep if requirements are met and app-store delivery is unnecessary |
| Capacitor | Most web UI/domain | Native plugins and packaged assets | Plugin/security/device testing; background work still OS-limited | Leading candidate if camera/native storage/distribution justify packaging |
| Ionic + Capacitor | Web logic, potential component changes | Mobile-styled component set | Existing design system may need rework | Add only if measured mobile UI gaps justify it |
| Trusted Web Activity | Hosted PWA | Android store wrapper with web reuse | Retains web constraints; verified domain relationship | Choose only for distribution without substantial native API needs |
| React Native / Expo | Some types/calculations/services | Native UI ecosystem | DOM/CSS UI requires rebuilding; browser DB adapter replaced | Choose only when measured native UX/performance/background needs outweigh rewrite |
| Fully native | Concept/contracts | Maximum platform control | Highest implementation/maintenance cost | Only institutional requirements warrant it |

Check current primary documentation at this gate: [Capacitor](https://capacitorjs.com/docs), [Android Trusted Web Activities](https://developer.chrome.com/docs/android/trusted-web-activity), [React Native](https://reactnative.dev/docs/getting-started), [Expo](https://docs.expo.dev/).

## Required checkpoint questions and proof

- [ ] Record actual PWA usage, offline retention incidents, required camera/push/background/file APIs and app-store requirements.
- [ ] Test a narrow device proof for camera lookup and offline persistence before selecting packaging.
- [ ] Set up Android SDK/build tools in Android Studio; Flutter's earlier missing SDK result is not evidence that Android Studio is absent.
- [ ] Decide whether native durable SQLite is required; repository contract permits IndexedDB replacement without rewriting screens/domain commands.
- [ ] Revisit secure credentials: native keystore-backed storage and supported login/session flow; do not copy browser localStorage token patterns.
- [ ] Define native platform adapters for storage, connectivity, camera, notifications, lifecycle, file export and deep links. Keep domain logic independent.
- [ ] Ensure native transport respects origin/cookie/token protections; use explicit allowed API origins.
- [ ] Implement only the selected platform slice, then run all offline/sync/conflict/role tests on actual devices.
- [ ] Reassess service-worker use inside native shell; packaged assets and web service-worker caches must not compete.
- [ ] Add camera QR in V2 using the same identifier lookup service; permission denial retains manual entry.
- [ ] Validate signing, release build, upgrades with pending events, safe areas, Back behavior and deep-link authorization.

## Verification and acceptance

- [ ] Device restart/update preserves queued operations and account isolation.
- [ ] Camera scans known code offline; denied camera permission gives manual fallback.
- [ ] Network transitions and expired auth behave as on web; real conflict test still passes.
- [ ] Native capabilities satisfy the reason for conversion; background behavior is tested under OS restrictions.
- [ ] Compare measured effort/performance before approving a broad migration.

## Exit condition

Checkpoint K: a documented mobile decision and working device proof justify conversion. A native release is complete only after its own distribution and acceptance evidence.

## Risks and recovery

No framework guarantees zero platform-specific work. Avoid promising background emergency monitoring or native performance solely because a wrapper is installed.

## Work excluded from this phase

Premature runtime lock-in, simultaneous Android/iOS rewrites, unverified store submission or replacing the web app without evidence.

Return to [overall workflow](../../plan.md).
