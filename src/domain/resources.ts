import type { DemoSession } from './models';

export type StockState = 'healthy' | 'warning' | 'critical' | 'unknown';
export type SyncState = 'normal' | 'stale' | 'pending' | 'offline';
export type StockItem = {
  id: string; sku: string; name: string; category: string; locationId: string; zone: string;
  expeditionId: string; unit: string; available: number | null; reserved: number; quarantined: number;
  minimum: number | null; criticalLimit: number | null; stockState: StockState; batch?: string;
  expiry?: string; nextResupply?: string; updatedAt: string; sync: SyncState; version: number;
};
export type AssetAvailability = 'available' | 'assigned' | 'maintenance' | 'unavailable';
export type AssetCondition = 'serviceable' | 'needs inspection' | 'damaged' | 'unknown';
export type AssetItem = {
  id: string; name: string; type: string; serial: string; locationId: string; zone: string;
  expeditionId: string; availability: AssetAvailability; condition: AssetCondition;
  maintenance: 'current' | 'due' | 'in progress' | 'overdue'; assignedTo?: string;
  custodian?: string; nextInspection?: string; updatedAt: string; sync: SyncState; version: number;
};
export type Receipt = {
  id: string; cargoId: string; title: string; kind: 'stock' | 'asset'; targetId: string;
  expected: number; remaining: number; unit: string; locationId: string; expeditionId: string;
  source: string; arrivedAt: string; issue?: string;
};
export type ResourceEvent = {
  id: string; at: string; entityId: string; entity: string; kind: 'stock' | 'asset' | 'receipt';
  action: string; detail: string; from?: string; to?: string; quantity?: number; unit?: string;
  actor: string; sync: SyncState; reference?: string;
};
export type ResourceSnapshot = { stock: StockItem[]; assets: AssetItem[]; receipts: Receipt[]; events: ResourceEvent[] };

export function resourceCapabilities(session: DemoSession) {
  const manage = session.role === 'admin' || session.role === 'logistics';
  return { read: true, receive: manage, adjust: manage, transfer: manage, assign: manage };
}

export const resourceLocations = [
  { id: 'bharati', name: 'Bharati Station' }, { id: 'maitri', name: 'Maitri Station' },
  { id: 'himadri', name: 'Himadri Station' }, { id: 'goa', name: 'Goa staging base' },
];
export function locationName(id: string) { return resourceLocations.find(item => item.id === id)?.name ?? id; }
export function formatQuantity(value: number | null, unit: string) { return value === null ? 'Unknown' : `${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(value)} ${unit}`; }
export function formatResourceTime(value?: string) { return value ? new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(value)) + ' UTC' : 'Not recorded'; }
export function resourceLabel(value: string) { return value.charAt(0).toUpperCase() + value.slice(1); }
export function stockTone(state: StockState) { return state === 'unknown' ? 'partial' : state; }
export function assetTone(state: AssetAvailability) { return state === 'available' ? 'healthy' : state === 'assigned' ? 'informational' : state === 'maintenance' ? 'warning' : 'blocked'; }
export function conditionTone(state: AssetCondition) { return state === 'serviceable' ? 'healthy' : state === 'damaged' ? 'critical' : state === 'unknown' ? 'partial' : 'warning'; }
