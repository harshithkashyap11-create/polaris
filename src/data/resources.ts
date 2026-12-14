import type { DemoSession } from '../domain/models';
import type { DemoScenario } from '../domain/operations';
import { locationName, resourceCapabilities, type AssetItem, type Receipt, type ResourceEvent, type ResourceSnapshot, type StockItem, type StockState } from '../domain/resources';
import { ServiceError } from './contracts';

const at = '2026-09-29T06:38:00Z';
const expeditionId = 'EXP-2026-27';
const stock: StockItem[] = [
  { id: 'ST-101', sku: 'SUP-FOOD-02', name: 'Field food packs', category: 'Food', locationId: 'maitri', zone: 'Dry Store A', expeditionId, unit: 'packs', available: 18, reserved: 12, quarantined: 0, minimum: 45, criticalLimit: 20, stockState: 'critical', batch: 'FP-0926', expiry: '2027-02-18', nextResupply: '04 Oct · planned', updatedAt: '2026-09-29T05:55:00Z', sync: 'stale', version: 1 },
  { id: 'ST-102', sku: 'FUEL-ANT-01', name: 'Winter diesel', category: 'Fuel', locationId: 'bharati', zone: 'Tank Farm 2', expeditionId, unit: 'L', available: 2240, reserved: 400, quarantined: 0, minimum: 1400, criticalLimit: 700, stockState: 'healthy', nextResupply: '02 Oct · confirmed', updatedAt: at, sync: 'normal', version: 1 },
  { id: 'ST-103', sku: 'MED-GLOVE-04', name: 'Medical gloves · insulated', category: 'Medical', locationId: 'bharati', zone: 'Medical Store', expeditionId, unit: 'boxes', available: 84, reserved: 16, quarantined: 0, minimum: 100, criticalLimit: 40, stockState: 'warning', batch: 'MG-411', expiry: '2028-04-15', nextResupply: 'CG-052 · arrived', updatedAt: at, sync: 'normal', version: 1 },
  { id: 'ST-104', sku: 'FUEL-ADD-02', name: 'Cold start diesel additive', category: 'Fuel', locationId: 'maitri', zone: 'Engineering Bay', expeditionId, unit: 'L', available: 0, reserved: 0, quarantined: 0, minimum: 60, criticalLimit: 15, stockState: 'critical', nextResupply: 'No confirmed delivery', updatedAt: '2026-09-29T06:18:00Z', sync: 'stale', version: 1 },
  { id: 'ST-105', sku: 'PART-FILT-01', name: 'Generator intake filters', category: 'Spare parts', locationId: 'bharati', zone: 'Engineering Store', expeditionId, unit: 'units', available: 640, reserved: 20, quarantined: 0, minimum: 80, criticalLimit: 25, stockState: 'healthy', batch: 'GF-18', updatedAt: at, sync: 'normal', version: 1 },
  { id: 'ST-106', sku: 'MED-ORS-03', name: 'Oral rehydration salts', category: 'Medical', locationId: 'maitri', zone: 'Medical Store', expeditionId, unit: 'sachets', available: 30, reserved: 10, quarantined: 0, minimum: 50, criticalLimit: 15, stockState: 'warning', batch: 'ORS-26A', expiry: '2026-12-20', updatedAt: '2026-09-29T06:18:00Z', sync: 'stale', version: 1 },
  { id: 'ST-107', sku: 'SUP-RATION-01', name: 'Extended field rations', category: 'Food', locationId: 'bharati', zone: 'Expedition Staging', expeditionId, unit: 'packs', available: 126, reserved: 24, quarantined: 0, minimum: 80, criticalLimit: 30, stockState: 'healthy', batch: 'EFR-266', expiry: '2027-05-30', updatedAt: at, sync: 'normal', version: 1 },
  { id: 'ST-108', sku: 'COM-CELL-09', name: 'Long-life satellite radio cells', category: 'General supplies', locationId: 'maitri', zone: 'Radio Locker', expeditionId, unit: 'cells', available: null, reserved: 0, quarantined: 0, minimum: 40, criticalLimit: 10, stockState: 'unknown', updatedAt: at, sync: 'normal', version: 1 },
  { id: 'ST-109', sku: 'MED-OXY-04', name: 'Portable oxygen cylinders', category: 'Medical', locationId: 'bharati', zone: 'Medical Store', expeditionId, unit: 'cylinders', available: 9, reserved: 3, quarantined: 1, minimum: 16, criticalLimit: 10, stockState: 'critical', updatedAt: at, sync: 'normal', version: 1 },
  { id: 'ST-110', sku: 'FUEL-ARC-01', name: 'Arctic generator fuel', category: 'Fuel', locationId: 'himadri', zone: 'Tank Farm', expeditionId: 'EXP-ARC-26', unit: 'L', available: 2940, reserved: 200, quarantined: 0, minimum: 3200, criticalLimit: 1600, stockState: 'warning', nextResupply: '08 Oct · unconfirmed', updatedAt: at, sync: 'normal', version: 1 },
];
const assets: AssetItem[] = [
  { id: 'AS-014', name: 'Portable ice-core drill', type: 'Scientific equipment', serial: 'PICD-4471', locationId: 'bharati', zone: 'Equipment Bay', expeditionId, availability: 'assigned', condition: 'serviceable', maintenance: 'due', assignedTo: 'Team Alpha', custodian: 'P. Sen', nextInspection: '2026-10-04', updatedAt: at, sync: 'normal', version: 1 },
  { id: 'AS-002', name: 'Snowcat-02', type: 'Vehicle', serial: 'SN-02-193', locationId: 'bharati', zone: 'Field route · unverified', expeditionId, availability: 'unavailable', condition: 'damaged', maintenance: 'overdue', assignedTo: 'Team Alpha', custodian: 'R. Nair', nextInspection: '2026-09-28', updatedAt: '2026-09-29T06:12:00Z', sync: 'stale', version: 1 },
  { id: 'AS-021', name: 'Portable power system', type: 'Equipment', serial: 'PPS-2210', locationId: 'bharati', zone: 'Equipment Bay', expeditionId, availability: 'available', condition: 'serviceable', maintenance: 'current', custodian: 'Station logistics', nextInspection: '2026-11-10', updatedAt: at, sync: 'normal', version: 1 },
  { id: 'AS-023', name: 'HF radio transceiver', type: 'Communications', serial: 'HF-90821', locationId: 'maitri', zone: 'Radio Room', expeditionId, availability: 'available', condition: 'needs inspection', maintenance: 'due', custodian: 'Station communications', nextInspection: '2026-10-02', updatedAt: '2026-09-29T06:18:00Z', sync: 'stale', version: 1 },
  { id: 'AS-024', name: 'Ice thickness radar array', type: 'Scientific equipment', serial: 'ITR-24-6', locationId: 'bharati', zone: 'Science Lab', expeditionId, availability: 'maintenance', condition: 'needs inspection', maintenance: 'in progress', custodian: 'Science team', nextInspection: '2026-10-01', updatedAt: at, sync: 'normal', version: 1 },
  { id: 'AS-025', name: 'Emergency field shelter', type: 'Safety equipment', serial: 'EFS-0093', locationId: 'maitri', zone: 'Field Store', expeditionId, availability: 'assigned', condition: 'serviceable', maintenance: 'current', assignedTo: 'Team Delta', custodian: 'S. Rao', nextInspection: '2026-12-18', updatedAt: '2026-09-29T06:18:00Z', sync: 'stale', version: 1 },
  { id: 'AS-030', name: 'Satellite terminal', type: 'Communications', serial: 'SAT-030-225', locationId: 'bharati', zone: 'Cargo custody · CG-053', expeditionId, availability: 'unavailable', condition: 'unknown', maintenance: 'current', custodian: 'Cargo receiving', updatedAt: '2026-09-29T05:48:00Z', sync: 'normal', version: 1 },
];
const receipts: Receipt[] = [
  { id: 'RC-052', cargoId: 'CG-052', title: 'Medical gloves · insulated', kind: 'stock', targetId: 'ST-103', expected: 24, remaining: 24, unit: 'boxes', locationId: 'bharati', expeditionId, source: 'Goa staging base', arrivedAt: '2026-09-29T06:02:00Z' },
  { id: 'RC-053', cargoId: 'CG-053', title: 'Satellite terminal', kind: 'asset', targetId: 'AS-030', expected: 1, remaining: 1, unit: 'asset', locationId: 'bharati', expeditionId, source: 'Goa staging base', arrivedAt: '2026-09-29T05:48:00Z', issue: 'Inspect unit and confirm serial before availability.' },
];
const events: ResourceEvent[] = [
  { id: 'EV-R1', at: '2026-09-29T06:24:00Z', entityId: 'ST-103', entity: 'Medical gloves · insulated', kind: 'stock', action: 'Stock counted', detail: '84 boxes usable, 16 reserved. Count recorded at Medical Store.', actor: 'P. Sen', sync: 'normal' },
  { id: 'EV-R2', at: '2026-09-29T06:18:00Z', entityId: 'ST-101', entity: 'Field food packs', kind: 'stock', action: 'Station observation retained', detail: 'Latest Maitri quantity has not been refreshed.', actor: 'Station source', sync: 'stale' },
  { id: 'EV-R3', at: '2026-09-29T06:12:00Z', entityId: 'AS-002', entity: 'Snowcat-02', kind: 'asset', action: 'Damage reported', detail: 'Transmission fault; location and recovery remain unverified.', actor: 'R. Nair', sync: 'stale', reference: 'INC-026' },
  { id: 'EV-R4', at: '2026-09-29T05:48:00Z', entityId: 'AS-030', entity: 'Satellite terminal', kind: 'asset', action: 'Cargo arrived', detail: 'Awaiting receipt and inspection. Asset not available for assignment.', from: 'Goa staging base', to: 'Bharati Station', actor: 'Cargo handoff', sync: 'normal', reference: 'CG-053' },
];
const initial: ResourceSnapshot = { stock, assets, receipts, events };
const key = 'polaris-resources-demo-v1';

function copy(): ResourceSnapshot { return structuredClone(initial); }
function load(): ResourceSnapshot {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return copy();
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== 'object' || !('stock' in value) || !('assets' in value) || !('receipts' in value) || !('events' in value) || !Array.isArray(value.stock) || !Array.isArray(value.assets) || !Array.isArray(value.receipts) || !Array.isArray(value.events)) throw Error();
    return value as ResourceSnapshot;
  } catch { throw new ServiceError('storage', 'Local resource demo data could not be read. Existing records were not changed.'); }
}
function save(value: ResourceSnapshot) {
  try { localStorage.setItem(key, JSON.stringify(value)); window.dispatchEvent(new Event('polaris-resources-changed')); }
  catch { throw new ServiceError('storage', 'Change was not saved because browser storage is unavailable. No stock or asset record was changed.'); }
}
function checkScope(session: DemoSession, expedition: string) {
  if (session.role !== 'admin' && expedition !== session.expeditionId) throw new ServiceError('forbidden', 'This record is outside your demo expedition scope.');
}
function writeAllowed(session: DemoSession, scenario: DemoScenario, capability: 'receive' | 'adjust' | 'transfer' | 'assign') {
  if (!resourceCapabilities(session)[capability]) throw new ServiceError('forbidden', 'Your demo role cannot perform this resource action.');
  if (!navigator.onLine || scenario !== 'normal') throw new ServiceError('unavailable', 'Changes require the Normal online demo state. The retained snapshot was not changed or queued for sync.');
}
function quantity(value: number) { if (!Number.isFinite(value) || value <= 0 || !Number.isInteger(value)) throw new ServiceError('validation', 'Enter a positive whole quantity in the displayed unit.'); }
function reason(value: string) { if (value.trim().length < 5) throw new ServiceError('validation', 'Record a reason of at least five characters.'); }
function fresh<T extends { id: string; version: number; expeditionId: string }>(session: DemoSession, items: T[], id: string, version: number) {
  const item = items.find(value => value.id === id);
  if (!item) throw new ServiceError('not_found', 'The selected resource is no longer available. Refresh the workspace.');
  checkScope(session, item.expeditionId);
  if (item.version !== version) throw new ServiceError('conflict', 'This record changed after you opened it. Refresh and review the latest quantity or assignment.');
  if ('sync' in item && (item.sync === 'stale' || item.sync === 'offline')) throw new ServiceError('unavailable', 'The retained observation is stale or offline. Refresh it before changing custody or quantity.');
  return item;
}
function stateFor(item: StockItem): StockState {
  if (item.available === null || item.minimum === null || item.criticalLimit === null) return 'unknown';
  if (item.available <= item.criticalLimit) return 'critical';
  if (item.available < item.minimum) return 'warning';
  return 'healthy';
}
function event(session: DemoSession, entity: { id: string; name: string }, kind: ResourceEvent['kind'], action: string, detail: string, extra: Partial<ResourceEvent> = {}): ResourceEvent {
  return { id: crypto.randomUUID(), at: new Date().toISOString(), entityId: entity.id, entity: entity.name, kind, action, detail, actor: session.name, sync: 'pending', ...extra };
}
async function delay(signal: AbortSignal) {
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, 180);
    signal.addEventListener('abort', () => { clearTimeout(timer); reject(new DOMException('Aborted', 'AbortError')); }, { once: true });
  });
  if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
}
export interface ResourceRepository {
  list(session: DemoSession, scenario: DemoScenario, signal: AbortSignal): Promise<ResourceSnapshot>;
  adjust(session: DemoSession, scenario: DemoScenario, id: string, version: number, delta: number, explanation: string): Promise<void>;
  transferStock(session: DemoSession, scenario: DemoScenario, id: string, version: number, count: number, destination: string, explanation: string): Promise<void>;
  receive(session: DemoSession, scenario: DemoScenario, id: string, count: number, destination: string, explanation: string): Promise<void>;
  assign(session: DemoSession, scenario: DemoScenario, id: string, version: number, assignee: string, explanation: string): Promise<void>;
  release(session: DemoSession, scenario: DemoScenario, id: string, version: number, explanation: string): Promise<void>;
  transferAsset(session: DemoSession, scenario: DemoScenario, id: string, version: number, destination: string, explanation: string): Promise<void>;
  inspect(session: DemoSession, scenario: DemoScenario, id: string, version: number, condition: AssetItem['condition'], explanation: string): Promise<void>;
}
export const demoResourceRepository: ResourceRepository = {
  async list(session, scenario, signal) {
    await delay(signal);
    if (scenario === 'loading') await new Promise<void>((_, reject) => signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')), { once: true }));
    if (scenario === 'error') throw new ServiceError('unavailable', 'Resource records could not be refreshed. Previously loaded records remain available.', true);
    if (scenario === 'denied') throw new ServiceError('forbidden', 'Resource access is unavailable in this demo state.');
    const data = scenario === 'empty' ? { stock: [], assets: [], receipts: [], events: [] } : load();
    const scopedStock = data.stock.filter(item => session.role === 'admin' || item.expeditionId === session.expeditionId);
    const scopedAssets = data.assets.filter(item => session.role === 'admin' || item.expeditionId === session.expeditionId);
    const visibleIds = new Set([...scopedStock, ...scopedAssets].map(item => item.id));
    const scoped = {
      stock: scopedStock,
      assets: scopedAssets,
      receipts: data.receipts.filter(item => session.role === 'admin' || item.expeditionId === session.expeditionId),
      events: data.events.filter(item => visibleIds.has(item.entityId)),
    };
    if (scenario === 'stale' || scenario === 'offline') return { ...scoped, stock: scoped.stock.map(item => ({ ...item, sync: scenario })), assets: scoped.assets.map(item => ({ ...item, sync: scenario })) };
    return scoped;
  },
  async adjust(session, scenario, id, version, delta, explanation) {
    writeAllowed(session, scenario, 'adjust'); quantity(Math.abs(delta)); reason(explanation);
    const data = load(); const item = fresh(session, data.stock, id, version);
    if (item.available === null) throw new ServiceError('validation', 'Unknown stock cannot be adjusted until a physical count establishes a quantity.');
    if (item.available + delta < 0) throw new ServiceError('validation', 'The adjustment exceeds available stock. Reserved or quarantined quantity cannot be consumed.');
    item.available += delta; item.stockState = stateFor(item); item.version++; item.updatedAt = new Date().toISOString(); item.sync = 'pending';
    data.events.unshift(event(session, item, 'stock', delta > 0 ? 'Stock correction added' : 'Stock issued / corrected', `${delta > 0 ? '+' : ''}${delta} ${item.unit}. ${explanation.trim()}`, { quantity: delta, unit: item.unit, from: locationName(item.locationId) })); save(data);
  },
  async transferStock(session, scenario, id, version, count, destination, explanation) {
    writeAllowed(session, scenario, 'transfer'); quantity(count); reason(explanation);
    const data = load(); const source = fresh(session, data.stock, id, version);
    if (source.available === null || source.available < count) throw new ServiceError('validation', 'Transfer quantity exceeds known available stock.');
    if (destination === source.locationId || !['bharati', 'maitri', 'himadri', 'goa'].includes(destination)) throw new ServiceError('validation', 'Choose a different listed destination.');
    const target = data.stock.find(item => item.sku === source.sku && item.locationId === destination && item.expeditionId === source.expeditionId);
    if (target?.available === null) throw new ServiceError('validation', 'Destination quantity is unknown. Reconcile that stock before transfer.');
    source.available -= count; source.stockState = stateFor(source); source.version++; source.updatedAt = new Date().toISOString(); source.sync = 'pending';
    if (target) { target.available! += count; target.stockState = stateFor(target); target.version++; target.updatedAt = source.updatedAt; target.sync = 'pending'; }
    else data.stock.push({ ...source, id: `${source.id}-${destination.toUpperCase()}`, locationId: destination, zone: 'Receiving store', available: count, reserved: 0, quarantined: 0, minimum: null, criticalLimit: null, stockState: 'unknown', version: 1 });
    data.events.unshift(event(session, source, 'stock', 'Stock transferred', `${count} ${source.unit}. ${explanation.trim()}`, { quantity: count, unit: source.unit, from: locationName(source.locationId), to: locationName(destination) })); save(data);
  },
  async receive(session, scenario, id, count, destination, explanation) {
    writeAllowed(session, scenario, 'receive'); quantity(count); reason(explanation);
    const data = load(); const receipt = data.receipts.find(item => item.id === id);
    if (!receipt) throw new ServiceError('not_found', 'This receiving task is no longer open. Refresh the queue.');
    checkScope(session, receipt.expeditionId);
    if (destination !== receipt.locationId) throw new ServiceError('validation', 'Confirm the destination recorded on the cargo handoff. A different destination requires Cargo reconciliation.');
    if (count > receipt.remaining || receipt.kind === 'asset' && count !== 1) throw new ServiceError('validation', 'Received quantity cannot exceed the remaining expected quantity.');
    if (count < receipt.remaining && explanation.trim().length < 10) throw new ServiceError('validation', 'A partial receipt needs a discrepancy note of at least ten characters.');
    if (receipt.kind === 'stock') {
      const item = data.stock.find(value => value.id === receipt.targetId);
      if (!item || item.available === null) throw new ServiceError('conflict', 'Target stock needs reconciliation before this receipt can be credited.');
      item.available += count; item.stockState = stateFor(item); item.version++; item.updatedAt = new Date().toISOString(); item.sync = 'pending';
    } else {
      const item = data.assets.find(value => value.id === receipt.targetId);
      if (!item || item.availability !== 'unavailable') throw new ServiceError('conflict', 'Asset custody changed. Refresh before recording receipt.');
      item.locationId = destination; item.zone = 'Equipment Bay'; item.condition = 'needs inspection'; item.availability = 'maintenance'; item.custodian = session.name; item.version++; item.updatedAt = new Date().toISOString(); item.sync = 'pending';
    }
    receipt.remaining -= count;
    data.events.unshift(event(session, { id: receipt.targetId, name: receipt.title }, 'receipt', 'Cargo received into resources', `${count} ${receipt.unit} from ${receipt.cargoId}. ${explanation.trim()}${receipt.remaining ? ` · ${receipt.remaining} outstanding` : ''}`, { quantity: count, unit: receipt.unit, from: receipt.source, to: locationName(destination), reference: receipt.cargoId })); save(data);
  },
  async assign(session, scenario, id, version, assignee, explanation) {
    writeAllowed(session, scenario, 'assign'); reason(explanation);
    if (!assignee.trim()) throw new ServiceError('validation', 'Choose an expedition or team assignment.');
    const data = load(); const item = fresh(session, data.assets, id, version);
    if (item.availability !== 'available' || item.condition !== 'serviceable' || item.maintenance !== 'current' || item.sync === 'stale') throw new ServiceError('validation', 'Only a current, serviceable and available asset can be assigned.');
    item.availability = 'assigned'; item.assignedTo = assignee; item.version++; item.updatedAt = new Date().toISOString(); item.sync = 'pending';
    data.events.unshift(event(session, item, 'asset', 'Asset assigned', `${assignee}. ${explanation.trim()}`, { to: assignee })); save(data);
  },
  async release(session, scenario, id, version, explanation) {
    writeAllowed(session, scenario, 'assign'); reason(explanation);
    const data = load(); const item = fresh(session, data.assets, id, version);
    if (item.availability !== 'assigned') throw new ServiceError('validation', 'Only an assigned asset can be released.');
    const previous = item.assignedTo; item.assignedTo = undefined; item.availability = item.condition === 'serviceable' && item.maintenance === 'current' ? 'available' : 'maintenance'; item.version++; item.updatedAt = new Date().toISOString(); item.sync = 'pending';
    data.events.unshift(event(session, item, 'asset', 'Asset released', `${previous ?? 'Assignment'} released. ${explanation.trim()}`, { from: previous, to: locationName(item.locationId) })); save(data);
  },
  async transferAsset(session, scenario, id, version, destination, explanation) {
    writeAllowed(session, scenario, 'transfer'); reason(explanation);
    const data = load(); const item = fresh(session, data.assets, id, version);
    if (item.availability !== 'available' || item.condition !== 'serviceable' || item.sync === 'stale') throw new ServiceError('validation', 'Transfer requires a current, unassigned, serviceable asset.');
    if (destination === item.locationId || !['bharati', 'maitri', 'himadri', 'goa'].includes(destination)) throw new ServiceError('validation', 'Choose a different listed destination.');
    const from = locationName(item.locationId); item.locationId = destination; item.zone = 'Equipment Bay'; item.version++; item.updatedAt = new Date().toISOString(); item.sync = 'pending';
    data.events.unshift(event(session, item, 'asset', 'Asset transferred', explanation.trim(), { from, to: locationName(destination) })); save(data);
  },
  async inspect(session, scenario, id, version, condition, explanation) {
    writeAllowed(session, scenario, 'assign'); reason(explanation);
    const data = load(); const item = fresh(session, data.assets, id, version);
    if (item.availability === 'assigned') throw new ServiceError('validation', 'Release the current assignment before changing asset condition.');
    if (item.zone.startsWith('Cargo custody')) throw new ServiceError('validation', 'Receive this cargo into station custody before inspecting the asset.');
    if (!['serviceable', 'needs inspection', 'damaged'].includes(condition)) throw new ServiceError('validation', 'Choose a supported inspection condition.');
    item.condition = condition;
    item.maintenance = condition === 'serviceable' ? 'current' : 'due';
    item.availability = condition === 'serviceable' ? 'available' : condition === 'damaged' ? 'unavailable' : 'maintenance';
    item.version++; item.updatedAt = new Date().toISOString(); item.sync = 'pending';
    data.events.unshift(event(session, item, 'asset', 'Asset inspected', `${condition}. ${explanation.trim()}`, { to: locationName(item.locationId) })); save(data);
  },
};

export function demoReceiptRemaining(cargoId: string): number | null {
  try { return load().receipts.find(item => item.cargoId === cargoId)?.remaining ?? null; }
  catch { return null; }
}
export function demoReceiptProgress(cargoId: string): { remaining: number; expected: number } | null {
  try { const item = load().receipts.find(receipt => receipt.cargoId === cargoId); return item ? { remaining: item.remaining, expected: item.expected } : null; }
  catch { return null; }
}
