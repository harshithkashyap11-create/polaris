# Inventory & Assets implementation

## Scope and routes

`/app/resources` is the Resources workspace. The `section` URL parameter selects Overview, Inventory, Assets, Receiving, Movements or the Survival Runway handoff. The Inventory and Assets registries use URL state for search, station, category/type, stock/availability state, sync state, view, sort, page and selected detail. The global expedition and location scope remains part of the shared shell.

This is a fictional, local demo module. No quantities, thresholds, identities or events here represent official NCPOR records.

## Domain boundary

Inventory is a quantity of a SKU held at a station and store. Available, reserved and quarantined quantities remain separate; unknown is not zero. The fixture supplies a policy minimum and critical limit for each stock record. The repository derives a new stock state after a transaction; UI components only present the resulting state. Different units are never aggregated or converted.

Assets are individually identified equipment records. Availability, observed condition, maintenance, assignment and sync state remain separate. A damaged or inspection-pending asset is not available for assignment. Assignment is singular. Inspection can return an unassigned, received asset to service or mark it damaged.

Cargo remains the transport record. The two arrived demo cargo identifiers `CG-052` and `CG-053` link from identifier lookup directly to their Resources receiving task. Lookup reflects partial and completed receipt state. `CG-047` is still in transit and cannot be received. Receiving records a stock credit or places a serialized asset in station custody. The asset requires inspection before it becomes available. A partial stock receipt retains its remainder and requires a discrepancy note. This handoff is backed by local fixtures, not a Logistics shipment API.

## Transactions and permissions

Stock adjustment records a signed delta, before/after quantity, reason, actor, timestamp and event. Stock transfer moves known available quantity between structured stations, credits an existing matching SKU or creates a new station row, and records source and destination. A new destination row has an unknown stock state until a station policy is supplied. Asset assignment, release, transfer and inspection append history. Revision checks reject writes against an outdated record. The demo repository enforces role and expedition scope: admin and logistics may mutate permitted records; other roles have read access within their assigned expedition. A UI button is not the permission boundary.

Changes are saved in browser `localStorage` under `polaris-resources-demo-v1`, labeled **Local demo · pending**. No operation is sent to a server or claimed as synchronized. Offline and non-normal demo states are read-only. Stale record observations cannot be changed from the detail UI. Production requires backend authorization, transactional stock ledgers, cargo receipt/version contracts, shared durable storage, offline outbox and conflict resolution, policy configuration, and authoritative audit identity.

## Reused interface

The module reuses AppShell, contextual navigation, `Status`, `Panel`, `DataTable`, `Notice`, `DataState` and Radix-backed `Overlay` from POLARIS. Controls and CSS use the existing navy/cyan semantic tokens, spacing and radii. The registry keeps native semantic tables and labeled horizontal scroll regions. Detail and receiving dialogs inherit existing focus containment, Escape close and focus return.

## Verification

`src/data/resources.test.ts` covers permission/offline rejection, unknown and insufficient stock, revision conflicts, adjustment and transfer history, partial receipt, asset inspection, single assignment/release, and expedition-scoped activity. `tests/browser/resources.spec.ts` keeps repeatable Playwright coverage for browsing, filtering, detail, receiving, adjustment, transfer, history, offline read-only behavior and the desktop viewport matrix. Additional browser workflows were exercised with Playwright against a fixed Vite production preview: critical stock, asset assignment/release, serialized asset receipt and inspection, cargo deep link, empty/error/denied/stale states, keyboard Tab/Enter/Escape, and Command Center/Expeditions/Cargo route regression. The 1366×768, 1440×900 and 1920×1080 desktop widths had no page-level horizontal overflow. A full screen-reader audit was not performed.
