import type { OperationalStatus } from './operations';
import type { Role } from './models';

export type SyncSection = 'Overview' | 'Pending operations' | 'Failed operations' | 'Conflicts' | 'Stale data' | 'Sync history' | 'Connectivity';
export const syncSections: SyncSection[] = ['Overview', 'Pending operations', 'Failed operations', 'Conflicts', 'Stale data', 'Sync history', 'Connectivity'];
export type SyncOperationState = 'pending' | 'failed' | 'conflict' | 'syncing';
export type SyncOperation = {
  id: string; module: string; entity: string; kind: string; scope: string; expeditionId: string; locationId: string;
  createdAt: string; state: SyncOperationState; detail: string; failure?: string; retry?: string;
  localValue?: string; serverValue?: string; localVersion?: string; serverVersion?: string;
  relatedPath: string;
};
export type SyncDataset = {
  id: string; module: string; name: string; scope: string; expeditionId: string; locationId: string;
  lastSyncedAt?: string; freshness: 'normal' | 'stale' | 'partial' | 'unknown'; impact: string; relatedPath: string;
};
export type SyncHistory = { id: string; at: string; event: string; outcome: 'complete' | 'failed' | 'partial'; scope: string; detail: string };
export type SyncLocation = { id: string; name: string; lastReportAt?: string; state: 'normal' | 'stale' | 'unknown'; detail: string };
export type SyncSnapshot = {
  capturedAt: string; lastSuccessAt?: string; lastAttemptAt?: string; operations: SyncOperation[];
  datasets: SyncDataset[]; history: SyncHistory[]; locations: SyncLocation[];
};
export function syncStateStatus(state: SyncOperationState): OperationalStatus { return state === 'conflict' ? 'unresolved' : state; }
export function syncHealth(snapshot: SyncSnapshot, offline: boolean): { status: OperationalStatus; label: string } {
  if (offline) return { status: 'offline', label: 'Exchange unavailable' };
  if (!snapshot.lastSuccessAt || snapshot.datasets.length === 0) return { status: 'informational', label: 'Unverified' };
  if (snapshot.operations.some(item => item.state === 'failed' || item.state === 'conflict')) return { status: 'warning', label: 'Attention required' };
  if (snapshot.operations.some(item => item.state === 'pending' || item.state === 'syncing') || snapshot.datasets.some(item => item.freshness !== 'normal')) return { status: 'partial', label: 'Incomplete' };
  return { status: 'healthy', label: 'Sample healthy' };
}
export function canPreviewRetry(role: Role) { return role === 'admin' || role === 'commander' || role === 'logistics'; }
export function syncTime(value?: string) {
  if (!value) return 'Not reported';
  return new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' }).format(new Date(value)) + ' UTC';
}
export function syncAge(value: string | undefined, asOf: string) {
  if (!value) return 'Unknown';
  const minutes = Math.max(0, Math.floor((Date.parse(asOf) - Date.parse(value)) / 60000));
  if (!Number.isFinite(minutes)) return 'Unknown';
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  return hours < 24 ? `${hours} hr ${minutes % 60} min` : `${Math.floor(hours / 24)} d ${hours % 24} hr`;
}
