# POLARIS visual system

## Visual authority

The user's two reference images establish the visual world: an Antarctic panorama, dark navy sky and surfaces, cyan mission emphasis, a compass identity, a centered landing message and six landscape role cards. These override the earlier light prototype. Public entry is atmospheric; operational screens keep this identity while prioritizing legible task data.

## Typography and layout

Manrope Variable is self-hosted through Fontsource. Operational numerals use tabular figures. Public headings scale responsively; operational headings are compact and body/table text has explicit hierarchy. Desktop shell: 214px sidebar, 56px context bar, scoped main content and a secondary rail. Navigation collapses to icons with accessible names and tooltips. Under 760px it becomes a keyboard-contained drawer; the hidden drawer is inert. Below 1000px the dashboard rail reflows; a selected issue moves above the queue. Location tables scroll inside labeled keyboard-accessible regions.

## Tokens and semantics

`src/styles/polaris.css` owns semantic surfaces, text, borders, accent, severity, spacing, radii and motion tokens. The core palette is navy `#091e34`, pale text `#f0f5fa`, muted text `#9cb5cc`, cyan `#39d5ed`. Success, information, warning, critical, offline and pending states have separate foreground/surface pairs. Status always includes a label and icon; color alone carries no operational meaning. Public buttons use a blue-to-teal fill with white text. Panels use mostly opaque navy surfaces so landscape changes do not undermine readability.

Spacing uses 4/8/12/16/20/24/32px anchors. Controls use 5px corners, panels 8px; circular/pill treatments belong to the reference entry screens, avatars and compass. Lucide icons share stroke weight; the compass is an original SVG, not a government emblem.

## Interaction patterns

Native tables and selects support the small fixture dataset without a table framework. Shared Status, Panel, DataTable, Notice and DataState primitives sit in `src/shared/operational-ui.tsx`. Radix Dialog and Tooltip implement the shadcn-style accessible modal and hint patterns. Search uses Ctrl/Cmd K, Tab/Enter and Escape. Selected issue evidence stays beside the dashboard and includes an explicit close action. Tabs use arrow/Home/End keys. Native disclosures expose resource assumptions. Filters, sort, scope and selected issue are URL state, supporting browser back and direct links.

## Sun journey

One decorative scene persists across routes, preventing an image reload during navigation. Sunrise begins at the landing horizon; the role screen raises the sun, and Command Center reaches midday. Expeditions/Locations/Lookup move into afternoon; Logistics/Resources into late afternoon; People/Mission Operations into evening; Sync/Alerts/Administration into twilight; Reports and Exit demo reach sunset. At sunset the disc descends and fades, leaving a warm horizon. Returning to an earlier page restores that page's phase. Position, light and glow transition over 1400ms. `prefers-reduced-motion` removes animation. This is a visual journey, not a live solar calculation.

## State contract

Loading, empty, read error, offline snapshot, stale, partial coverage, denied, syncing and failed exchange are inspectable through Demo states. Errors retain prior readable evidence when available. Access denial removes command evidence. Missing/empty data has no healthy counters. Sync surfaces explicitly distinguish connectivity, last exchange, pending operations, remote uncertainty and freshness. No action claims to send rescue requests or perform a real exchange.

## Assets and provenance

The panorama is a generated, fictional Antarctic scene converted to local WebP. The sun and its glow are CSS layers over a sunless image. Assets load locally; no runtime stock-photo or remote-font dependency. See `docs/visual-assets.md` and `docs/frontend-foundation.md` for provenance and validation.
