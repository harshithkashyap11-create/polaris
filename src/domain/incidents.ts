import type { DemoSession, Role } from './models';

export type IncidentSeverity = 'critical' | 'high' | 'medium' | 'low';
export type IncidentStatus = 'reported' | 'acknowledged' | 'responding' | 'monitoring' | 'resolved' | 'closed';
export type IncidentType = 'overdue_team' | 'vehicle' | 'logistics' | 'other';
export type IncidentDelivery = 'fixture' | 'pending' | 'failed' | 'conflict';
export type IncidentFreshness = 'current' | 'stale' | 'unknown';
export type IncidentEventKind = 'reported' | 'acknowledged' | 'assigned' | 'action' | 'monitoring' | 'resolved' | 'closed' | 'reopened' | 'duplicate' | 'context';

export type IncidentEvent = {
  id: string; kind: IncidentEventKind; at: string; actor: string; text: string;
  delivery: IncidentDelivery;
};
export type LastKnownTeam = {
  team: string; mission: string; expectedCheckIn: string; lastCheckIn: string;
  lastReportedLocation: string | null; locationObservedAt: string | null;
  vehicle: string | null; battery: string | null; environment: string | null;
  assignedBase: string | null; assignment: string; nextExpectedCheckIn: string | null;
};
export type IncidentRecord = {
  id: string; type: IncidentType; severity: IncidentSeverity; status: IncidentStatus;
  summary: string; locationId: string | null; locationLabel: string | null;
  expeditionId: string | null; teamId: string | null; affectedCount: number | null;
  reportedAt: string; observedAt: string; freshness: IncidentFreshness;
  delivery: IncidentDelivery; acknowledgedAt: string | null; acknowledgedBy: string | null;
  lead: string | null; assignedAt: string | null; assignedBy: string | null;
  nextAction: string; escalation: string | null; lastKnownTeam: LastKnownTeam | null;
  assetId: string | null; cargoId: string | null; operationId: string | null;
  timeline: IncidentEvent[];
};
export type IncidentAlert = {
  id: string; severity: IncidentSeverity; title: string; sourceType: string;
  sourceId: string; incidentId: string | null; expeditionId: string | null;
  locationLabel: string | null; owner: string | null; observedAt: string;
  freshness: IncidentFreshness; sourceState: string; consequence: string;
  acknowledgedAt: string | null; acknowledgedBy: string | null;
  clearedAt?: string | null;
};
export type NewIncident = Pick<IncidentRecord, 'type' | 'severity' | 'summary' | 'locationId' | 'locationLabel' | 'expeditionId' | 'teamId' | 'affectedCount' | 'observedAt'> & { note: string };

export const incidentTypeLabels: Record<IncidentType, string> = {
  overdue_team: 'Overdue team', vehicle: 'Vehicle / equipment', logistics: 'Logistics', other: 'Other operational',
};
export const incidentSeverityLabels: Record<IncidentSeverity, string> = {
  critical: 'Critical', high: 'High', medium: 'Medium', low: 'Low',
};
export const incidentStatusLabels: Record<IncidentStatus, string> = {
  reported: 'Reported', acknowledged: 'Acknowledged', responding: 'Responding', monitoring: 'Monitoring', resolved: 'Resolved', closed: 'Closed',
};
export const incidentDeliveryLabels: Record<IncidentDelivery, string> = {
  fixture: 'Synced demo fixture', pending: 'Saved locally · pending sync', failed: 'Saved locally · delivery failed', conflict: 'Review conflict',
};
export function isActiveIncident(record: IncidentRecord) { return record.status !== 'resolved' && record.status !== 'closed'; }
export function canReportIncident(session: DemoSession) { return !!session.expeditionId; }
export function canManageIncident(session: DemoSession, record: IncidentRecord) {
  if (record.expeditionId && session.role !== 'admin' && session.expeditionId !== record.expeditionId) return false;
  return ['admin', 'commander', 'medical'].includes(session.role) || session.role === 'logistics' && ['vehicle', 'logistics'].includes(record.type);
}
export function canAcknowledgeAlert(role: Role) { return ['admin', 'commander', 'medical', 'logistics'].includes(role); }
export function relativeAge(iso: string, now = Date.now()) {
  const minutes = Math.max(0, Math.floor((now - Date.parse(iso)) / 60000));
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  return hours < 24 ? `${hours} h ${minutes % 60} min` : `${Math.floor(hours / 24)} d ${hours % 24} h`;
}
export function incidentTime(iso: string) {
  return new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(iso)) + ' UTC';
}
export function latestEvent(record: IncidentRecord) { return [...record.timeline].sort((a, b) => Date.parse(b.at) - Date.parse(a.at))[0]; }
export function operationalPriority(a: IncidentRecord, b: IncidentRecord) {
  const rank: Record<IncidentSeverity, number> = { critical: 0, high: 1, medium: 2, low: 3 };
  return rank[a.severity] - rank[b.severity] || Number(!!a.acknowledgedAt) - Number(!!b.acknowledgedAt) || Date.parse(a.reportedAt) - Date.parse(b.reportedAt) || a.id.localeCompare(b.id);
}
