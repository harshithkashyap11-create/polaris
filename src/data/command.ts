import type { CommandSnapshot, DemoScenario } from '../domain/operations';
import { ServiceError } from './contracts';
import { incidentAttention } from './incidents';

// These statuses are supplied fixtures, never inferred from presentation thresholds.
const snapshot: CommandSnapshot = {
  capturedAt: '2026-09-29T06:40:00Z', lastSync: '2026-09-29T06:38:00Z', pendingOperations: 2, failedOperations: 1,
  expeditions: [
    { id: 'EXP-2026-27', name: 'Antarctic Expedition 2026–27', shortName: 'Antarctic 2026–27' },
    { id: 'EXP-ARC-26', name: 'Arctic Research Programme', shortName: 'Arctic 2026' },
  ],
  locations: [
    { id: 'bharati', name: 'Bharati', type: 'Antarctic station', expeditionId: 'EXP-2026-27', status: 'warning', reported: 40, expected: 40, overdue: 0, unverified: 0, cargoMoving: 8, cargoDelayed: 2, incidents: 1, blockers: 1, lastReceived: '2026-09-29T06:38:00Z', resource: 'Fuel', daysToReserve: 18.2, resupply: '02 Oct · confirmed' },
    { id: 'maitri', name: 'Maitri', type: 'Antarctic station', expeditionId: 'EXP-2026-27', status: 'stale', reported: 20, expected: 26, overdue: 6, unverified: 6, cargoMoving: 4, cargoDelayed: 1, incidents: 0, blockers: 0, lastReceived: '2026-09-29T06:18:00Z', resource: 'Food', daysToReserve: 24.5, resupply: '04 Oct · planned' },
    { id: 'himadri', name: 'Himadri', type: 'Arctic research station', expeditionId: 'EXP-ARC-26', status: 'warning', reported: 12, expected: 12, overdue: 0, unverified: 0, cargoMoving: 2, cargoDelayed: 0, incidents: 0, blockers: 0, lastReceived: '2026-09-29T06:35:00Z', resource: 'Fuel', daysToReserve: 8.6, resupply: '08 Oct · unconfirmed' },
  ],
  attention: [
    { id: 'INC-026', title: 'Snowcat-02 immobilized in the field', kind: 'incident', severity: 'critical', status: 'acknowledged', locationId: 'bharati', expeditionId: 'EXP-2026-27', owner: 'R. Nair', ownerInitials: 'RN', observedAt: '2026-09-29T06:12:00Z', receivedAt: '2026-09-29T06:14:00Z', action: 'Review response', consequence: 'Team Alpha’s return to station is interrupted. Four personnel reported sheltered; recovery remains open.', evidence: 'Radio report received at 06:14 UTC. Vehicle transmission fault reported by the team lead. Last personnel observation: 06:12 UTC.', nextStep: 'Response lead to confirm the recovery plan and the next scheduled radio contact. No rescue has been automatically dispatched.', related: ['Team Alpha · 4 personnel', 'AS-002 · Snowcat-02', 'MSN-402 · Ice-core retrieval'] },
    { id: 'CHK-014', title: 'Team Delta check-in overdue', kind: 'check-in', severity: 'warning', status: 'overdue', locationId: 'maitri', expeditionId: 'EXP-2026-27', owner: 'S. Rao', ownerInitials: 'SR', observedAt: '2026-09-29T05:30:00Z', receivedAt: '2026-09-29T06:18:00Z', action: 'Inspect check-in', consequence: 'Six personnel have no current confirmed observation. Communications delay may explain the missing report; accountability is unverified.', evidence: 'Expected report: 06:00 UTC. Last observation: 05:30 UTC. Station source last received: 06:18 UTC. A local report may still be pending.', nextStep: 'Inspect available observations and record a contact attempt through the approved communication channel.', related: ['Team Delta · 6 personnel', 'MSN-411 · Weather instruments'] },
    { id: 'CG-047', title: 'Ice-core sensor package delayed', kind: 'cargo', severity: 'warning', status: 'delayed', locationId: 'bharati', expeditionId: 'EXP-2026-27', owner: 'P. Sen', ownerInitials: 'PS', observedAt: '2026-09-29T06:05:00Z', receivedAt: '2026-09-29T06:08:00Z', action: 'Inspect cargo', consequence: 'Instrument delivery is blocking calibration for the ice-core sampling operation.', evidence: 'Vessel hold · Bay 04. Revised arrival: 30 Sep, 09:00 UTC, planned. Contents unreceived; stock has not been credited.', nextStep: 'Verify the revised transport window with the shipment owner before updating the mission plan.', related: ['CT-03 · Science instruments', 'MSN-402 · Ice-core retrieval'] },
    { id: 'RES-008', title: 'Fuel reserve crossing before resupply', kind: 'resource', severity: 'warning', status: 'warning', locationId: 'himadri', expeditionId: 'EXP-ARC-26', owner: 'M. Olsen', ownerInitials: 'MO', observedAt: '2026-09-29T06:20:00Z', receivedAt: '2026-09-29T06:35:00Z', action: 'Review estimate', consequence: 'Estimated reserve crossing in 8.6 days. The proposed delivery falls after reserve crossing and remains unconfirmed.', evidence: 'Usable stock: 2,940 L. Observed consumption: 140 L/day. Configured reserve: 1,736 L. Illustrative resource policy DEMO-01.', nextStep: 'Inspect stock and consumption observations and confirm a replenishment window with logistics.', related: ['Fuel · Himadri', 'SH-018 · Planned resupply'] },
    { id: 'OP-402', title: 'Sampling preparation blocked', kind: 'operation', severity: 'warning', status: 'blocked', locationId: 'bharati', expeditionId: 'EXP-2026-27', owner: 'A. Mehta', ownerInitials: 'AM', observedAt: '2026-09-29T06:08:00Z', receivedAt: '2026-09-29T06:10:00Z', action: 'Inspect dependency', consequence: 'Calibration cannot begin until the sensor package is received and verified. The 01 Oct milestone is at risk.', evidence: 'Recorded prerequisite: CG-047 receipt and inspection. Verification state: not satisfied. No scheduling duration has been supplied.', nextStep: 'Coordinate the prerequisite owner and review the affected milestone; do not infer a precise completion date.', related: ['CG-047 · Sensor package', 'MSN-402 · Ice-core retrieval', '01 Oct · Sampling milestone'] },
    { id: 'SYNC-019', title: 'Custody update awaiting retry', kind: 'sync', severity: 'informational', status: 'failed', locationId: 'maitri', expeditionId: 'EXP-2026-27', owner: 'L. Thomas', ownerInitials: 'LT', observedAt: '2026-09-29T06:16:00Z', receivedAt: '2026-09-29T06:18:00Z', action: 'Inspect delivery', consequence: 'The last reported station delivery queue contains one rejected custody operation. Current remote queue size is unknown.', evidence: 'Last reported failure: destination version changed. Operation identity TX-019 is retained for reconciliation.', nextStep: 'Review the accepted destination record before retrying the original operation in the future Sync Center.', related: ['TX-019 · Custody update', 'CT-012 · Station equipment'] },
  ],
  resources: [
    { id: 'fuel-h', name: 'Fuel', locationId: 'himadri', expeditionId: 'EXP-ARC-26', daysToReserve: 8.6, status: 'warning', trend: 'Consumption rising', resupply: '08 Oct · unconfirmed', reason: 'Planned resupply occurs after reserve crossing. DEMO-01 policy; configurable domain result.', inputAt: '2026-09-29T06:20:00Z' },
    { id: 'fuel-b', name: 'Fuel', locationId: 'bharati', expeditionId: 'EXP-2026-27', daysToReserve: 18.2, status: 'healthy', trend: 'Consumption stable', resupply: '02 Oct · confirmed', reason: 'Within the configured reserve buffer using current fixture inputs.', inputAt: '2026-09-29T06:30:00Z' },
    { id: 'food-m', name: 'Food', locationId: 'maitri', expeditionId: 'EXP-2026-27', daysToReserve: 24.5, status: 'stale', trend: 'Inputs need refresh', resupply: '04 Oct · planned', reason: 'Station observations are stale. The estimate is retained without a healthy assessment.', inputAt: '2026-09-29T05:55:00Z' },
  ],
  events: [
    { id: 'EV-01', title: 'Recovery lead assigned', detail: 'R. Nair took ownership of INC-026.', time: '2026-09-29T06:32:00Z', locationId: 'bharati', expeditionId: 'EXP-2026-27', status: 'acknowledged', source: 'Station operations' },
    { id: 'EV-02', title: 'Medical supplies received', detail: 'CG-051 · 12 boxes accepted into warehouse custody.', time: '2026-09-29T06:24:00Z', locationId: 'bharati', expeditionId: 'EXP-2026-27', status: 'complete', source: 'P. Sen · logistics' },
    { id: 'EV-03', title: 'Station link interrupted', detail: 'Maitri data retained from the last received exchange.', time: '2026-09-29T06:18:00Z', locationId: 'maitri', expeditionId: 'EXP-2026-27', status: 'stale', source: 'Reported sync state' },
    { id: 'EV-04', title: 'Sensor arrival window revised', detail: 'CG-047 · 30 Sep, 09:00 UTC. Delivery remains planned.', time: '2026-09-29T06:08:00Z', locationId: 'bharati', expeditionId: 'EXP-2026-27', status: 'delayed', source: 'P. Sen · logistics' },
  ],
};

export interface CommandRepository {
  read(scenario: DemoScenario, signal: AbortSignal): Promise<CommandSnapshot>;
}
export const demoCommandRepository: CommandRepository = {
  async read(scenario, signal) {
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(resolve, 240);
      signal.addEventListener('abort', () => { clearTimeout(timer); reject(new DOMException('Aborted', 'AbortError')); }, { once: true });
    });
    if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
    if (scenario === 'error') throw new ServiceError('unavailable', 'The command snapshot could not be refreshed.', true);
    if (scenario === 'denied') throw new ServiceError('forbidden', 'Your current demo access does not include this snapshot.');
    if (scenario === 'empty') return { ...snapshot, locations: [], attention: [], resources: [], events: [] };
    const live = { ...snapshot, attention: [...snapshot.attention.filter(item => item.kind !== 'incident'), ...incidentAttention()] };
    if (scenario === 'partial') return { ...live, locations: live.locations.slice(0, 2), attention: live.attention.filter(item => item.locationId !== 'himadri'), resources: live.resources.filter(item => item.locationId !== 'himadri') };
    if (scenario === 'stale') return {
      ...live,
      locations: live.locations.map(item => ({ ...item, status: 'stale' })),
      resources: live.resources.map(item => ({ ...item, status: 'stale', trend: 'Inputs need refresh', reason: 'The retained estimate uses stale inputs. A current resource assessment is unavailable.' })),
    };
    return live;
  },
};
