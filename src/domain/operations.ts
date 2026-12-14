export type OperationalStatus = 'healthy' | 'normal' | 'complete' | 'informational' | 'warning' | 'critical' | 'emergency' | 'delayed' | 'overdue' | 'blocked' | 'offline' | 'syncing' | 'partial' | 'stale' | 'pending' | 'acknowledged' | 'unresolved' | 'sensitive' | 'failed';
export type DemoScenario = 'normal' | 'loading' | 'empty' | 'error' | 'offline' | 'stale' | 'partial' | 'denied' | 'syncing' | 'failed';
export type Scope = { expedition: string; location: string };
export type LocationSummary = {
  id: string; name: string; type: string; expeditionId: string; status: OperationalStatus;
  reported: number; expected: number; overdue: number; unverified: number;
  cargoMoving: number; cargoDelayed: number; incidents: number; blockers: number;
  lastReceived: string; resource: string; daysToReserve: number; resupply: string;
};
export type AttentionItem = {
  id: string; title: string; kind: 'incident' | 'check-in' | 'cargo' | 'resource' | 'operation' | 'sync';
  severity: 'critical' | 'warning' | 'informational'; status: OperationalStatus;
  locationId: string; expeditionId: string; owner: string; ownerInitials: string;
  observedAt: string; receivedAt: string; action: string; consequence: string; evidence: string;
  nextStep: string; related: string[];
};
export type RunwayResource = {
  id: string; name: string; locationId: string; expeditionId: string; daysToReserve: number | null;
  status: OperationalStatus; trend: string; resupply: string; reason: string; inputAt: string;
};
export type OperationalEvent = {
  id: string; title: string; detail: string; time: string; locationId: string; expeditionId: string;
  status: OperationalStatus; source: string;
};
export type CommandSnapshot = {
  capturedAt: string; lastSync: string; pendingOperations: number; failedOperations: number;
  expeditions: { id: string; name: string; shortName: string }[];
  locations: LocationSummary[]; attention: AttentionItem[]; resources: RunwayResource[]; events: OperationalEvent[];
};
export function inScope(record: { locationId: string; expeditionId: string }, scope: Scope) {
  return (scope.expedition === 'all' || record.expeditionId === scope.expedition) && (scope.location === 'all' || record.locationId === scope.location);
}
export function utcTime(iso: string) {
  return new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', hour: '2-digit', minute: '2-digit' }).format(new Date(iso));
}
export const demoScenarios: { value: DemoScenario; label: string }[] = [
  { value: 'normal', label: 'Normal snapshot' }, { value: 'loading', label: 'Initial loading' },
  { value: 'empty', label: 'No configured records' }, { value: 'error', label: 'Read error' },
  { value: 'offline', label: 'Offline snapshot' }, { value: 'stale', label: 'Stale data' },
  { value: 'partial', label: 'Partial coverage' }, { value: 'denied', label: 'Access unavailable' },
  { value: 'syncing', label: 'Sync in progress' }, { value: 'failed', label: 'Sync failed' },
];
