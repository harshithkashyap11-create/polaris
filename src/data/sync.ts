import type { DemoScenario } from '../domain/operations';
import type { SyncSnapshot } from '../domain/sync';
import { ServiceError } from './contracts';
import { demoMissionRepository } from './missions';
import type { DemoSession } from '../domain/models';

const base: SyncSnapshot = {
  capturedAt: '2026-09-29T06:40:00Z', lastSuccessAt: '2026-09-29T06:38:00Z', lastAttemptAt: '2026-09-29T06:39:00Z',
  operations: [
    { id: 'SYNC-204', module: 'Cargo', entity: 'CG-047 · Ice-core sensor package', kind: 'Transfer custody', scope: 'Bharati Station', expeditionId: 'EXP-2026-27', locationId: 'bharati', createdAt: '2026-09-29T06:14:00Z', state: 'failed', detail: 'A cargo transfer was recorded in this sample but the exchange was rejected.', failure: 'The receiving location did not accept the custody change. Review the cargo record and the receiving manifest before trying again.', retry: 'Retry is permitted only after the receiving location is verified.', relatedPath: '/app/lookup/CG-047' },
    { id: 'SYNC-205', module: 'Check-ins', entity: 'Team Alpha · field check-in', kind: 'Record check-in', scope: 'Maitri Station', expeditionId: 'EXP-2026-27', locationId: 'maitri', createdAt: '2026-09-29T06:21:00Z', state: 'pending', detail: 'Check-in completed locally in this sample. Headquarters receipt has not been confirmed.', relatedPath: '/app/people/check-ins' },
    { id: 'SYNC-206', module: 'Inventory', entity: 'Fuel drum count · South store', kind: 'Adjust stock', scope: 'Bharati Station', expeditionId: 'EXP-2026-27', locationId: 'bharati', createdAt: '2026-09-29T06:27:00Z', state: 'pending', detail: 'A sample stock adjustment awaits exchange. Local quantity is provisional.', relatedPath: '/app/resources?section=Inventory' },
    { id: 'SYNC-207', module: 'Inventory', entity: 'Generator spares · shelf B', kind: 'Adjust stock', scope: 'Maitri Station', expeditionId: 'EXP-2026-27', locationId: 'maitri', createdAt: '2026-09-29T05:47:00Z', state: 'conflict', detail: 'The local and server examples contain different available quantities. No automatic choice is configured.', localValue: '12 units available', serverValue: '10 units available', localVersion: 'sample local revision 8', serverVersion: 'sample server revision 9', relatedPath: '/app/resources?section=Inventory' },
  ],
  datasets: [
    { id: 'DS-CARGO', module: 'Cargo', name: 'Cargo movements', scope: 'Bharati Station', expeditionId: 'EXP-2026-27', locationId: 'bharati', lastSyncedAt: '2026-09-29T06:38:00Z', freshness: 'normal', impact: 'No reported freshness exception', relatedPath: '/app/lookup/CG-047' },
    { id: 'DS-PEOPLE', module: 'People & Safety', name: 'Personnel assignments', scope: 'Maitri Station', expeditionId: 'EXP-2026-27', locationId: 'maitri', lastSyncedAt: '2026-09-29T04:52:00Z', freshness: 'stale', impact: 'Assignment changes require confirmation before relying on this list.', relatedPath: '/app/people/assignments' },
    { id: 'DS-CHECK', module: 'Check-ins', name: 'Team check-ins', scope: 'Maitri Station', expeditionId: 'EXP-2026-27', locationId: 'maitri', lastSyncedAt: '2026-09-29T06:10:00Z', freshness: 'partial', impact: 'A locally completed check-in has no confirmed remote receipt.', relatedPath: '/app/people/check-ins' },
    { id: 'DS-INVENTORY', module: 'Inventory', name: 'Stock balances', scope: 'Maitri Station', expeditionId: 'EXP-2026-27', locationId: 'maitri', freshness: 'unknown', impact: 'The source did not supply a last exchange time.', relatedPath: '/app/resources?section=Inventory' },
  ],
  history: [
    { id: 'HX-031', at: '2026-09-29T06:39:00Z', event: 'Cargo transfer exchange', outcome: 'failed', scope: 'Bharati Station', detail: 'Receiving location rejected a sample custody change.' },
    { id: 'HX-030', at: '2026-09-29T06:38:00Z', event: 'Snapshot exchange', outcome: 'complete', scope: 'Bharati Station', detail: 'Last successful exchange in the fictional source snapshot.' },
    { id: 'HX-029', at: '2026-09-29T06:10:00Z', event: 'Check-in dataset', outcome: 'partial', scope: 'Maitri Station', detail: 'One sample check-in still has no confirmed remote receipt.' },
  ],
  locations: [
    { id: 'bharati', name: 'Bharati Station', lastReportAt: '2026-09-29T06:38:00Z', state: 'normal', detail: 'Latest sample dataset report received.' },
    { id: 'maitri', name: 'Maitri Station', lastReportAt: '2026-09-29T06:10:00Z', state: 'stale', detail: 'Personnel coverage is stale in the sample.' },
    { id: 'field', name: 'Field device identity', state: 'unknown', detail: 'Device identity and reachability are not provided by this frontend.' },
  ],
};
const healthy: SyncSnapshot = { ...base, operations: [], datasets: base.datasets.map(item => ({ ...item, freshness: 'normal', lastSyncedAt: base.lastSuccessAt, impact: 'No reported freshness exception' })), history: base.history.filter(item => item.outcome === 'complete'), locations: base.locations.filter(item => item.state === 'normal') };
const fieldWork: SyncSnapshot = { ...base, operations: [
  ...base.operations,
  { id: 'SYNC-208', module: 'Personnel', entity: 'Team Delta · assignment change', kind: 'Update assignment', scope: 'Maitri Station', expeditionId: 'EXP-2026-27', locationId: 'maitri', createdAt: '2026-09-29T06:29:00Z', state: 'pending', detail: 'A fictional assignment change was saved locally. The shared roster has not acknowledged it.', relatedPath: '/app/people/assignments' },
  { id: 'SYNC-209', module: 'Incidents', entity: 'INC-031 · field communications note', kind: 'Record incident action', scope: 'Maitri Station', expeditionId: 'EXP-2026-27', locationId: 'maitri', createdAt: '2026-09-29T06:33:00Z', state: 'pending', detail: 'A fictional incident note is locally complete. Response staff may not have received it; use the approved communication channel for urgent action.', relatedPath: '/app/module/people?section=Incidents' },
] };
const backlogNames = [
  ['Cargo', 'Cold-chain instrument cases for the coastal seismic survey', 'Transfer custody', '/app/module/logistics?section=Cargo'],
  ['Inventory', 'Emergency generator replacement parts · south store reserve', 'Adjust stock', '/app/resources?section=Inventory'],
  ['Personnel', 'Team Delta rotation and station assignment update', 'Update assignment', '/app/people/assignments'],
  ['Check-ins', 'Field team evening accountability report', 'Record check-in', '/app/people/check-ins'],
] as const;
const backlog: SyncSnapshot = { ...fieldWork, operations: [...fieldWork.operations, ...Array.from({ length: 12 }, (_, index) => {
  const [module, entity, kind, relatedPath] = backlogNames[index % backlogNames.length]!;
  return { id: `SYNC-${210 + index}`, module, entity: `${entity} · entry ${index + 1}`, kind, scope: index % 2 ? 'Maitri Station' : 'Bharati Station', expeditionId: 'EXP-2026-27', locationId: index % 2 ? 'maitri' : 'bharati', createdAt: `2026-09-29T05:${String(index + 5).padStart(2, '0')}:00Z`, state: 'pending' as const, detail: 'Illustrative local action awaiting remote receipt in a large sample queue.', relatedPath };
})] };
const recovered: SyncSnapshot = { ...healthy, capturedAt: '2026-09-29T06:48:00Z', lastSuccessAt: '2026-09-29T06:48:00Z', lastAttemptAt: '2026-09-29T06:48:00Z', history: [{ id: 'HX-032', at: '2026-09-29T06:48:00Z', event: 'Sample recovery', outcome: 'complete', scope: 'Bharati and Maitri stations', detail: 'Illustrative recovery after an earlier failed exchange; no real event was delivered.' }, ...healthy.history] };
function project(scenario: DemoScenario, syncCase: string): SyncSnapshot {
  if (syncCase === 'healthy') return healthy;
  if (syncCase === 'field') return fieldWork;
  if (syncCase === 'backlog') return backlog;
  if (syncCase === 'recovered') return recovered;
  if (scenario === 'empty') return { capturedAt: base.capturedAt, operations: [], datasets: [], history: [], locations: [] };
  if (scenario === 'offline') return { ...base, operations: base.operations.filter(item => item.state !== 'failed').map(item => item.state === 'conflict' ? item : { ...item, state: 'pending' as const }) };
  if (scenario === 'syncing') return { ...base, operations: base.operations.map(item => item.state === 'pending' ? { ...item, state: 'syncing' as const } : item) };
  if (scenario === 'stale') return { ...base, datasets: base.datasets.map(item => ({ ...item, freshness: 'stale' as const })) };
  if (scenario === 'failed') return { ...base, operations: base.operations.map(item => item.state === 'pending' ? { ...item, state: 'failed' as const, failure: 'Sample exchange could not complete. No server acknowledgement was recorded.' } : item) };
  if (scenario === 'partial') return { ...base, datasets: base.datasets.map(item => item.freshness === 'normal' ? { ...item, freshness: 'partial' as const } : item) };
  return base;
}
export const demoSyncRepository = {
  async read(scenario: DemoScenario, syncCase: string, signal: AbortSignal, session?: DemoSession, missionContext = false): Promise<SyncSnapshot> {
    await new Promise<void>((resolve, reject) => { const timer = window.setTimeout(resolve, 140); signal.addEventListener('abort', () => { window.clearTimeout(timer); reject(new DOMException('Aborted', 'AbortError')); }, { once: true }); });
    if (scenario === 'denied') throw new ServiceError('forbidden', 'Sync evidence is unavailable in this demo state.');
    if (scenario === 'error') throw new ServiceError('unavailable', 'The sample sync snapshot could not be read. Previously loaded evidence remains visible.', true);
    const snapshot = project(scenario, syncCase);
    if (scenario === 'empty') return snapshot;
    const saved = demoMissionRepository.pendingOperations(missionContext).filter(item => !session || session.role === 'admin' || item.expeditionId === session.expeditionId);
    return { ...snapshot, operations: [...snapshot.operations, ...saved] };
  },
  async previewRetry(): Promise<'failed'> {
    await new Promise(resolve => window.setTimeout(resolve, 850));
    return 'failed'; // This demo has no transport or server acknowledgement.
  },
};
