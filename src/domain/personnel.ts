import type { DemoSession } from './models';
import type { Scope } from './operations';

export type PersonnelState = 'active' | 'deployed' | 'planned' | 'unavailable' | 'inactive' | 'archived';
export type CheckInState = 'not_due' | 'expected' | 'completed' | 'overdue' | 'missed' | 'unknown';
export type Freshness = 'current' | 'stale' | 'unknown';
export type Assignment = {
  id: string; expeditionId: string; teamId: string | null; locationId: string;
  duty: string; start: string; end: string | null; actor: string; reason: string;
};
export type Person = {
  id: string; name: string; roleId: string; status: PersonnelState; assignment: Assignment | null;
  version: number; updatedAt: string; lastSync: string | null; freshness: Freshness;
};
export type Team = { id: string; name: string; leadId: string | null; expeditionId: string; locationId: string; duty: string };
export type CheckInWindow = {
  id: string; personId: string; expeditionId: string; teamId: string | null; locationId: string;
  expectedAt: string | null; window: string; state: CheckInState; overdueMinutes: number | null;
  coordinator: string; freshness: Freshness; incidentId: string | null;
};
export type CheckIn = {
  id: string; operationId: string; windowId: string; personId: string; expeditionId: string; teamId: string | null;
  observedAt: string; recordedAt: string; receivedAt: string | null; locationId: string;
  method: 'manual' | 'operator'; source: 'self' | 'on_behalf'; reporterId: string; reporterName: string;
  note: string; delivery: 'fixture' | 'pending';
};
export type PersonnelEvent = {
  id: string; personId: string; personName: string; expeditionId: string; locationId: string;
  at: string; actor: string; title: string; detail: string; local: boolean;
};
export type PersonnelRow = Person & { checkIn: CheckInWindow | null; lastCheckIn: CheckIn | null; pending: CheckIn | null };
export type CheckInRow = CheckInWindow & { person: Person; lastCheckIn: CheckIn | null; pending: CheckIn | null };
export type PersonnelDetail = { person: PersonnelRow; assignments: Assignment[]; history: CheckIn[]; events: PersonnelEvent[] };
export type PersonnelOptions = {
  roles: { id: string; name: string }[]; teams: Team[];
  expeditions: { id: string; name: string; destinationIds: string[] }[];
  locations: { id: string; name: string; type: string }[];
};
export type PersonnelQuery = Scope & {
  q: string; team: string; role: string; state: string; status: string; sync: string; freshness: string;
  person: string; from: string; until: string; method: string; sort: string; descending: boolean; page: number;
};
export type Accountability = {
  total: number; deployed: number; assigned: number; completed: number; expected: number;
  overdue: number; missed: number; pending: number; stale: number; unknown: number; incidents: number;
};
export type PageResult<T> = { records: T[]; total: number; page: number; pages: number; summary: Accountability; options: PersonnelOptions; capturedAt: string };
export type TeamRow = Team & { members: number; completed: number; outstanding: number; overdue: number; missed: number; pending: number; stale: number; leadName: string };
export type AssignmentInput = { expeditionId: string; teamId: string | null; locationId: string; roleId: string; duty: string; reason: string };
export type CheckInInput = { operationId: string; windowId: string; observedAt: string; locationId: string; note: string };
export const checkInLabels: Record<CheckInState, string> = { not_due: 'Not yet due', expected: 'Expected', completed: 'Completed', overdue: 'Overdue', missed: 'Missed', unknown: 'Unknown' };
export const personnelLabels: Record<PersonnelState, string> = { active: 'Active', deployed: 'Deployed', planned: 'Planned', unavailable: 'Unavailable', inactive: 'Inactive', archived: 'Archived' };
export const attentionOrder: Record<CheckInState, number> = { missed: 0, overdue: 1, unknown: 2, expected: 3, not_due: 4, completed: 5 };

// Explicit demo capability bundles. Production permissions must come from the API.
export function personnelCapabilities(session: DemoSession, person?: Person) {
  const inScope = !person || session.role === 'admin' || person.assignment?.expeditionId === session.expeditionId;
  return {
    assign: inScope && ['admin', 'commander'].includes(session.role),
    record: inScope && (!!person && !['inactive', 'archived', 'unavailable'].includes(person.status)) &&
      (['admin', 'commander', 'medical'].includes(session.role) || person.id === selfPersonnelId(session)),
  };
}
export function selfPersonnelId(session: DemoSession) {
  return session.role === 'field' ? 'DEMO-P-006' : session.role === 'scientist' ? 'DEMO-P-005' : null;
}
export function personnelTime(value: string | null, full = true) {
  if (!value) return 'Not supplied';
  return new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', ...(full ? { day: '2-digit', month: 'short', year: 'numeric' } as const : {}), hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(value)) + ' UTC';
}
