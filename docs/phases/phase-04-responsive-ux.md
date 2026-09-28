# Phase 04 — Responsive and mobile-first refinement

Status: planned; no implementation completed by this document.
Priority: P1. Owner: Frontend Lead.

## Objective, prerequisites and ownership

Make field and command workflows intentional at each viewport. Requires complete frontend journeys. Responsive and accessibility work already starts in Phase 01.

Affected areas: shell, list/detail layouts, forms, dialogs/sheets and focus behavior.
Agents/skills: UX/Accessibility Reviewer read-only; Frontend Lead applies fixes.
Dependencies: Playwright viewport checks; axe integration when automated accessibility checks are introduced. Add dependencies only when this phase needs them; pin compatible versions and commit the lockfile.

## Ordered tasks

- [ ] Exercise 320, 360, 375, 390 and 412px widths; 768px tablet; 1024px laptop; 1440 and 1920px desktop.
- [ ] Keep the incident's last check-in/context and primary action above low-priority content on phones.
- [ ] Convert wide tables into labeled summaries with detail routes; preserve comparable values and sort/filter controls.
- [ ] Use role-specific bottom navigation, accessible More menu and safe-area padding. Sticky actions must not cover fields or the final list item.
- [ ] Check portrait/landscape, browser zoom, 200% text, long names, long IDs, empty lists and dense records.
- [ ] Test mobile keyboard overlap and input types; numeric fields include labels and units. Never depend on hover or drag gestures for a required action.
- [ ] Dialogs trap focus, expose title/description, close accessibly and restore focus. Sheets are a responsive presentation of the same semantics.
- [ ] Keep scroll position when returning to lists; deep links and Back behave predictably.
- [ ] Ensure focus order follows visual order and dynamic success/error messages are announced.

## Verification and acceptance

- [ ] Complete check-in, incident action and cargo lookup at 320px using touch-sized controls.
- [ ] No page overflow except deliberately contained data views with an accessible alternative.
- [ ] Full keyboard journey plus screen-reader smoke check.
- [ ] Contrast and target-size checks use actual rendered states.
- [ ] Reduced motion works; selected, warning and error states are understandable without color.
- [ ] Capture approved mobile and desktop reference screenshots.

## Exit condition

Checkpoint D: the same core journeys work at all specified widths and with keyboard/large text; critical content is never hidden behind overlays.

## Risks and recovery

Emulation misses device keyboards and safe areas. Add actual phone checks before release; retain browser checks for rapid regression.

## Work excluded from this phase

New features, animation library, full visual redesign or native gesture implementation.

Return to [overall workflow](../../plan.md). Failed gates return to this phase's implementation owner; they do not silently become completed work.
