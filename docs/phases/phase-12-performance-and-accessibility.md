# Phase 12 — Performance and accessibility release review

Status: planned; implementation is not complete.
Priority: P1. Owner: UX/Accessibility Reviewer and Frontend Lead.

## Objective, prerequisites and ownership

Validate the final integrated UI against measured usability and performance goals. Requires candidate acceptance evidence; accessibility was built from Phase 01.

Affected areas: route loading, bundles/assets, lists, rendered semantics, responsive behavior and release reports.
Agents/skills: frontend-a11y/design-system review; performance reviewer diagnoses; Frontend Lead makes bounded fixes.
Dependencies: Lighthouse, Playwright/axe and browser performance tools; no monitoring SDK required. Pin compatible versions when implementation is authorized.

## Work

- [ ] Measure production build on a representative phone and throttled network; record hardware/browser/network, not an unexplained score.
- [ ] Track LCP, CLS, INP, FCP and backend TTFB. Use LCP ≤2.5s, CLS ≤0.1 and INP ≤200ms as targets, not claims before measurement.
- [ ] Preserve PRD's ≤2-second cached identifier lookup target on the actual demo device.
- [ ] Inspect route bundle composition; lazy-load admin/complex views while explicitly preparing offline-critical chunks.
- [ ] Use local/system fonts, appropriately sized assets, stable dimensions and compression. Remove unused dependencies before adding memoization/virtualization.
- [ ] Paginate/bound lists; virtualize only if measurement shows a large-list issue, preserving keyboard/screen-reader behavior.
- [ ] Check all critical screens against WCAG 2.2 AA expectations: semantics, contrast, keyboard, visible focus, names/labels, status/error announcements and reflow.
- [ ] Verify 200% text, 400% browser zoom/reflow where applicable, all specified viewport widths, reduced motion and color-independent status.
- [ ] Audit dialog focus trapping/restoration, skip link, headings and meaningful page titles.
- [ ] Verify production CSP/service worker and offline startup still work after performance changes.

Reference: [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/). Preferred 44–48px field targets exceed the AA minimum in many circumstances; do not confuse an automated pass with conformance certification.

## Verification and acceptance

- [ ] No serious/critical automated accessibility finding in core journeys; manual keyboard/screen-reader checks pass.
- [ ] No clipped actions, hidden form errors or layout overflow at required widths.
- [ ] Record measured baseline and improvement; avoid unsupported performance guarantees.
- [ ] Offline lookup remains within target; core E2E smoke remains green.

## Exit condition

Performance/accessibility release gate passes or explicitly documented nonblocking deviations are accepted for the fictional demonstration.

## Risks and recovery

Lighthouse scores do not prove offline correctness or accessibility. Optimize observed bottlenecks; avoid late structural rewrites.

## Work excluded from this phase

Premature optimization, decorative motion work, synthetic score chasing and unmeasured caching changes.

Return to [overall workflow](../../plan.md).
