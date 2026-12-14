import type { DemoSession } from '../domain/models';
import { canAcknowledgeAlert, canManageIncident, canReportIncident, isActiveIncident, latestEvent, type IncidentAlert, type IncidentDelivery, type IncidentEvent, type IncidentEventKind, type IncidentRecord, type NewIncident } from '../domain/incidents';

const storageKey = 'polaris-demo-incidents-v1';
const eventName = 'polaris-incidents-changed';
const at = (time: string) => `2026-09-29T${time}:00Z`;
const entry = (id: string, kind: IncidentEventKind, time: string, actor: string, text: string): IncidentEvent => ({ id, kind, at: at(time), actor, text, delivery: 'fixture' });
function seed(): IncidentRecord[] {
  return [
    {
      id: 'INC-026', type: 'vehicle', severity: 'critical', status: 'responding', summary: 'Snowcat-02 immobilized in the field',
      locationId: 'bharati', locationLabel: 'Field route near Bharati · last reported', expeditionId: 'EXP-2026-27', teamId: 'alpha', affectedCount: 4,
      reportedAt: at('06:14'), observedAt: at('06:12'), freshness: 'current', delivery: 'fixture', acknowledgedAt: at('06:19'), acknowledgedBy: 'R. Nair',
      lead: 'R. Nair', assignedAt: at('06:32'), assignedBy: 'Station operations', nextAction: 'Confirm the recovery plan and next scheduled radio contact', escalation: 'Station response review recorded',
      lastKnownTeam: { team: 'Team Alpha', mission: 'MSN-402 · Ice-core retrieval', expectedCheckIn: at('06:00'), lastCheckIn: at('06:12'), lastReportedLocation: 'Field route near Bharati', locationObservedAt: at('06:12'), vehicle: 'AS-002 · Snowcat-02', battery: null, environment: null, assignedBase: 'Bharati', assignment: 'Ice-core field observations', nextExpectedCheckIn: null },
      assetId: 'AS-002', cargoId: null, operationId: 'MSN-402',
      timeline: [entry('INC-026-E1', 'reported', '06:14', 'Team Alpha radio report', 'Transmission fault reported. Four personnel reported sheltered; recovery remains open.'), entry('INC-026-E2', 'acknowledged', '06:19', 'R. Nair', 'Incident acknowledged. Vehicle and personnel state remain under review.'), entry('INC-026-E3', 'assigned', '06:32', 'Station operations', 'R. Nair assigned as response lead.'), entry('INC-026-E4', 'action', '06:36', 'R. Nair', 'Next radio contact and recovery plan awaiting confirmation.')],
    },
    {
      id: 'INC-027', type: 'overdue_team', severity: 'critical', status: 'reported', summary: 'Team Delta check-in overdue; contact unverified',
      locationId: null, locationLabel: null, expeditionId: 'EXP-2026-27', teamId: 'delta', affectedCount: 6,
      reportedAt: at('06:25'), observedAt: at('06:00'), freshness: 'stale', delivery: 'fixture', acknowledgedAt: null, acknowledgedBy: null,
      lead: null, assignedAt: null, assignedBy: null, nextAction: 'Review the last reported check-in and record a contact attempt', escalation: null,
      lastKnownTeam: { team: 'Team Delta', mission: 'MSN-411 · Weather instruments', expectedCheckIn: at('06:00'), lastCheckIn: at('05:30'), lastReportedLocation: 'Maitri field survey route', locationObservedAt: at('05:30'), vehicle: null, battery: null, environment: 'Weather observation not supplied', assignedBase: 'Maitri', assignment: 'Weather instrument survey', nextExpectedCheckIn: null },
      assetId: null, cargoId: null, operationId: 'MSN-411',
      timeline: [entry('INC-027-E1', 'reported', '06:25', 'Maitri coordinator', 'Expected check-in not received in the retained fixture. Communications delay remains possible; personnel status is unverified.')],
    },
    {
      id: 'INC-028', type: 'logistics', severity: 'medium', status: 'acknowledged', summary: 'Sensor package arrival exception under review',
      locationId: 'bharati', locationLabel: 'Bharati · expected destination', expeditionId: 'EXP-2026-27', teamId: null, affectedCount: null,
      reportedAt: at('05:52'), observedAt: at('05:52'), freshness: 'current', delivery: 'fixture', acknowledgedAt: at('06:08'), acknowledgedBy: 'P. Sen',
      lead: 'P. Sen', assignedAt: at('06:09'), assignedBy: 'Logistics desk', nextAction: 'Verify revised transport window with shipment owner', escalation: null,
      lastKnownTeam: null, assetId: null, cargoId: 'CG-047', operationId: 'MSN-402',
      timeline: [entry('INC-028-E1', 'reported', '05:52', 'Logistics desk', 'Sensor package delayed; calibration prerequisite remains unsatisfied.'), entry('INC-028-E2', 'acknowledged', '06:08', 'P. Sen', 'Arrival exception reviewed.'), entry('INC-028-E3', 'assigned', '06:09', 'Logistics desk', 'P. Sen assigned as response lead.')],
    },
    {
      id: 'INC-029', type: 'vehicle', severity: 'high', status: 'monitoring', summary: 'Field generator interruption under observation',
      locationId: 'maitri', locationLabel: 'Maitri field store', expeditionId: 'EXP-2026-27', teamId: 'delta', affectedCount: null,
      reportedAt: at('04:55'), observedAt: at('04:55'), freshness: 'stale', delivery: 'fixture', acknowledgedAt: at('05:02'), acknowledgedBy: 'S. Rao',
      lead: 'S. Rao', assignedAt: at('05:03'), assignedBy: 'Maitri coordinator', nextAction: 'Review the next recorded equipment observation', escalation: null,
      lastKnownTeam: null, assetId: null, cargoId: null, operationId: null,
      timeline: [entry('INC-029-E1', 'reported', '04:55', 'Maitri coordinator', 'Generator interruption reported; condition unverified.'), entry('INC-029-E2', 'acknowledged', '05:02', 'S. Rao', 'Incident acknowledged.'), entry('INC-029-E3', 'assigned', '05:03', 'Maitri coordinator', 'S. Rao assigned.'), entry('INC-029-E4', 'action', '05:14', 'S. Rao', 'Follow-up observation requested.'), entry('INC-029-E5', 'monitoring', '05:18', 'S. Rao', 'Immediate response stabilized in fixture; equipment follow-up remains open.')],
    },
    {
      id: 'INC-030', type: 'vehicle', severity: 'high', status: 'resolved', summary: 'Snowcat communications fault reviewed',
      locationId: 'bharati', locationLabel: 'Bharati vehicle bay', expeditionId: 'EXP-2026-27', teamId: 'alpha', affectedCount: 4,
      reportedAt: at('03:15'), observedAt: at('03:15'), freshness: 'current', delivery: 'fixture', acknowledgedAt: at('03:20'), acknowledgedBy: 'R. Nair',
      lead: 'R. Nair', assignedAt: at('03:24'), assignedBy: 'Station operations', nextAction: 'Final review before closure', escalation: null,
      lastKnownTeam: null, assetId: 'AS-002', cargoId: null, operationId: null,
      timeline: [entry('INC-030-E1', 'reported', '03:15', 'Station operations', 'Earlier radio check fault reported.'), entry('INC-030-E2', 'acknowledged', '03:20', 'R. Nair', 'Incident acknowledged.'), entry('INC-030-E3', 'assigned', '03:24', 'Station operations', 'R. Nair assigned.'), entry('INC-030-E4', 'resolved', '04:04', 'R. Nair', 'Fixture outcome: communications check recorded as restored. Final review remains.')],
    },
    {
      id: 'INC-031', type: 'other', severity: 'low', status: 'closed', summary: 'Station communications note completed',
      locationId: 'maitri', locationLabel: 'Maitri', expeditionId: 'EXP-2026-27', teamId: null, affectedCount: null,
      reportedAt: at('01:20'), observedAt: at('01:20'), freshness: 'stale', delivery: 'fixture', acknowledgedAt: at('01:25'), acknowledgedBy: 'S. Rao',
      lead: 'S. Rao', assignedAt: at('01:26'), assignedBy: 'Maitri coordinator', nextAction: 'No further action recorded', escalation: null,
      lastKnownTeam: null, assetId: null, cargoId: null, operationId: null,
      timeline: [entry('INC-031-E1', 'reported', '01:20', 'Maitri coordinator', 'Intermittent station communications noted.'), entry('INC-031-E2', 'acknowledged', '01:25', 'S. Rao', 'Incident acknowledged.'), entry('INC-031-E3', 'assigned', '01:26', 'Maitri coordinator', 'S. Rao assigned.'), entry('INC-031-E4', 'resolved', '02:10', 'S. Rao', 'Fixture outcome: station communications note reviewed.'), entry('INC-031-E5', 'closed', '02:30', 'Maitri coordinator', 'Final review completed in fixture.')],
    },
    {
      id: 'INC-032', type: 'other', severity: 'medium', status: 'reported', summary: 'Unverified equipment observation awaiting review',
      locationId: null, locationLabel: null, expeditionId: 'EXP-ARC-26', teamId: null, affectedCount: null,
      reportedAt: at('06:30'), observedAt: at('06:22'), freshness: 'unknown', delivery: 'failed', acknowledgedAt: null, acknowledgedBy: null,
      lead: null, assignedAt: null, assignedBy: null, nextAction: 'Review the retained local report', escalation: null,
      lastKnownTeam: null, assetId: null, cargoId: null, operationId: null,
      timeline: [{ ...entry('INC-032-E1', 'reported', '06:30', 'Field report · this device', 'Equipment observation saved locally. Incident location and current condition are unknown.'), delivery: 'failed' }],
    },
  ];
}
const alertSeed: IncidentAlert[] = [
  { id: 'ALT-014', severity: 'critical', title: 'Team Delta check-in overdue', sourceType: 'Check-in', sourceId: 'CHK-014', incidentId: 'INC-027', expeditionId: 'EXP-2026-27', locationLabel: 'Maitri · assigned base', owner: 'S. Rao', observedAt: at('06:00'), freshness: 'stale', sourceState: 'Overdue · no received report', consequence: 'Accountability is unverified. Communications delay remains possible.', acknowledgedAt: null, acknowledgedBy: null },
  { id: 'ALT-026', severity: 'critical', title: 'Snowcat-02 field interruption', sourceType: 'Incident', sourceId: 'INC-026', incidentId: 'INC-026', expeditionId: 'EXP-2026-27', locationLabel: 'Field route near Bharati · last reported', owner: 'R. Nair', observedAt: at('06:12'), freshness: 'current', sourceState: 'Response open', consequence: 'Four personnel reported sheltered; vehicle recovery remains open.', acknowledgedAt: at('06:20'), acknowledgedBy: 'R. Nair' },
  { id: 'ALT-047', severity: 'high', title: 'Sensor package delivery delayed', sourceType: 'Cargo', sourceId: 'CG-047', incidentId: 'INC-028', expeditionId: 'EXP-2026-27', locationLabel: 'Bharati · destination', owner: 'P. Sen', observedAt: at('06:05'), freshness: 'current', sourceState: 'Delivery delayed', consequence: 'Calibration prerequisite remains unsatisfied.', acknowledgedAt: null, acknowledgedBy: null },
  { id: 'ALT-008', severity: 'high', title: 'Fuel reserve crossing before resupply', sourceType: 'Resource', sourceId: 'RES-008', incidentId: null, expeditionId: 'EXP-ARC-26', locationLabel: 'Himadri', owner: 'M. Olsen', observedAt: at('06:20'), freshness: 'current', sourceState: 'Reserve warning', consequence: 'The proposed delivery remains unconfirmed.', acknowledgedAt: null, acknowledgedBy: null },
  { id: 'ALT-019', severity: 'medium', title: 'Custody update awaiting retry', sourceType: 'PolarSync', sourceId: 'SYNC-019', incidentId: null, expeditionId: 'EXP-2026-27', locationLabel: 'Maitri', owner: 'L. Thomas', observedAt: at('06:16'), freshness: 'stale', sourceState: 'Delivery failed', consequence: 'Accepted remote state is unknown.', acknowledgedAt: null, acknowledgedBy: null },
];

type Store = { incidents: IncidentRecord[]; alerts: IncidentAlert[]; nextId: number };
function initial(): Store {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? 'null') as Partial<Store> | null;
    if (saved && Array.isArray(saved.incidents) && Array.isArray(saved.alerts) && typeof saved.nextId === 'number') return saved as Store;
  } catch { /* In-memory fixtures remain usable. */ }
  return { incidents: seed(), alerts: alertSeed, nextId: 33 };
}
let store: Store | undefined;
const current = () => store ?? (store = initial());
const listeners = new Set<() => void>();
function publish(next: Store) {
  store = next;
  try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch { /* Demo continues in memory; delivery stays local. */ }
  listeners.forEach(listener => listener());
  window.dispatchEvent(new Event(eventName));
}
const localDelivery = (scenario: string): IncidentDelivery => scenario === 'failed' ? 'failed' : scenario === 'partial' ? 'conflict' : 'pending';
function append(record: IncidentRecord, kind: IncidentEventKind, actor: string, text: string, scenario: string, patch: Partial<IncidentRecord> = {}) {
  const timestamp = new Date().toISOString();
  const delivery = localDelivery(scenario);
  const event: IncidentEvent = { id: `${record.id}-L${record.timeline.length + 1}-${Date.now()}`, kind, at: timestamp, actor, text, delivery };
  const updated = { ...record, ...patch, delivery, timeline: [...record.timeline, event] };
  const alerts = current().alerts.map(item => item.incidentId === record.id && item.sourceType === 'Incident' && ['resolved', 'closed', 'reopened'].includes(kind)
    ? { ...item, sourceState: kind === 'reopened' ? 'Response reopened' : kind === 'closed' ? 'Incident closed' : 'Incident resolved', clearedAt: kind === 'reopened' ? null : timestamp }
    : item);
  publish({ ...current(), incidents: current().incidents.map(item => item.id === record.id ? updated : item), alerts });
  return updated;
}
function requireRecord(id: string) {
  const record = current().incidents.find(item => item.id === id);
  if (!record) throw new Error('Incident record unavailable.');
  return record;
}
function requireManager(id: string, session: DemoSession) {
  const record = requireRecord(id);
  if (!canManageIncident(session, record)) throw new Error('This demo role cannot manage this incident.');
  return record;
}
function nonempty(value: string, label: string) { if (!value.trim()) throw new Error(`${label} is required.`); return value.trim(); }

export interface IncidentRepository {
  snapshot(): Store;
  subscribe(listener: () => void): () => void;
  report(input: NewIncident, session: DemoSession, scenario: string): { record: IncidentRecord; duplicate: boolean };
  acknowledge(id: string, session: DemoSession, scenario: string): IncidentRecord;
  assign(id: string, lead: string, session: DemoSession, scenario: string): IncidentRecord;
  addAction(id: string, note: string, nextAction: string, session: DemoSession, scenario: string): IncidentRecord;
  monitor(id: string, note: string, session: DemoSession, scenario: string): IncidentRecord;
  resolve(id: string, outcome: string, session: DemoSession, scenario: string): IncidentRecord;
  close(id: string, review: string, session: DemoSession, scenario: string): IncidentRecord;
  reopen(id: string, reason: string, session: DemoSession, scenario: string): IncidentRecord;
  laterCheckIn(id: string, note: string, session: DemoSession, scenario: string): IncidentRecord;
  acknowledgeAlert(id: string, session: DemoSession): IncidentAlert;
  retryLocal(id: string): IncidentRecord;
}
export const demoIncidentRepository: IncidentRepository = {
  snapshot: current,
  subscribe(listener) { listeners.add(listener); return () => { listeners.delete(listener); }; },
  report(input, session, scenario) {
    if (!canReportIncident(session)) throw new Error('This demo role cannot report an incident.');
    if (input.expeditionId && session.role !== 'admin' && input.expeditionId !== session.expeditionId) throw new Error('This expedition is outside your demo reporting scope.');
    nonempty(input.summary, 'Summary'); nonempty(input.note, 'Immediate note');
    if (!Number.isFinite(Date.parse(input.observedAt))) throw new Error('A valid observed time is required.');
    const duplicate = current().incidents.find(item => isActiveIncident(item) && input.teamId && item.teamId === input.teamId && item.type === input.type && item.expeditionId === input.expeditionId);
    if (duplicate) return { record: append(duplicate, 'duplicate', session.name, `Related report linked to retained incident: ${input.summary.trim()}. ${input.note.trim()}`, scenario), duplicate: true };
    const id = `INC-${String(current().nextId).padStart(3, '0')}`;
    const timestamp = new Date().toISOString();
    const delivery = localDelivery(scenario);
    const { note, ...facts } = input;
    const record: IncidentRecord = { ...facts, id, status: 'reported', reportedAt: timestamp, freshness: 'unknown', delivery, acknowledgedAt: null, acknowledgedBy: null, lead: null, assignedAt: null, assignedBy: null, nextAction: 'Review and assign response', escalation: null, lastKnownTeam: null, assetId: null, cargoId: null, operationId: null,
      timeline: [{ id: `${id}-E1`, kind: 'reported', at: timestamp, actor: session.name, text: note.trim(), delivery }] };
    publish({ ...current(), incidents: [...current().incidents, record], nextId: current().nextId + 1 });
    return { record, duplicate: false };
  },
  acknowledge(id, session, scenario) {
    const record = requireManager(id, session);
    if (record.acknowledgedAt) throw new Error('This incident is already acknowledged.');
    return append(record, 'acknowledged', session.name, 'Incident acknowledged on this device. Source state and personnel safety remain unverified.', scenario, { status: 'acknowledged', acknowledgedAt: new Date().toISOString(), acknowledgedBy: session.name });
  },
  assign(id, lead, session, scenario) {
    const record = requireManager(id, session); nonempty(lead, 'Response lead');
    if (!isActiveIncident(record)) throw new Error('Reopen the incident before assigning a response lead.');
    return append(record, 'assigned', session.name, `${lead.trim()} assigned as response lead.`, scenario, { lead: lead.trim(), assignedAt: new Date().toISOString(), assignedBy: session.name, status: record.status === 'acknowledged' ? 'responding' : record.status });
  },
  addAction(id, note, nextAction, session, scenario) {
    const record = requireManager(id, session); nonempty(note, 'Action or observation');
    if (!isActiveIncident(record)) throw new Error('Reopen the incident before adding a response action.');
    return append(record, 'action', session.name, note.trim(), scenario, { status: record.acknowledgedAt && record.status !== 'monitoring' ? 'responding' : record.status, nextAction: nextAction.trim() || record.nextAction });
  },
  monitor(id, note, session, scenario) {
    const record = requireManager(id, session); nonempty(note, 'Monitoring reason');
    if (!record.acknowledgedAt || !isActiveIncident(record)) throw new Error('Acknowledge an active incident before monitoring.');
    return append(record, 'monitoring', session.name, note.trim(), scenario, { status: 'monitoring', nextAction: 'Review the next recorded observation' });
  },
  resolve(id, outcome, session, scenario) {
    const record = requireManager(id, session); nonempty(outcome, 'Resolution outcome');
    if (!record.acknowledgedAt || !isActiveIncident(record)) throw new Error('Acknowledge an active incident before resolving.');
    return append(record, 'resolved', session.name, outcome.trim(), scenario, { status: 'resolved', nextAction: 'Final review before closure' });
  },
  close(id, review, session, scenario) {
    const record = requireManager(id, session); nonempty(review, 'Closure review');
    if (record.status !== 'resolved') throw new Error('Resolve the incident before closure.');
    return append(record, 'closed', session.name, review.trim(), scenario, { status: 'closed', nextAction: 'No further action recorded' });
  },
  reopen(id, reason, session, scenario) {
    const record = requireManager(id, session); nonempty(reason, 'Reopen reason');
    if (!['resolved', 'closed'].includes(record.status)) throw new Error('Only resolved or closed incidents can be reopened.');
    return append(record, 'reopened', session.name, reason.trim(), scenario, { status: 'responding', nextAction: 'Review new evidence and confirm response ownership' });
  },
  laterCheckIn(id, note, session, scenario) {
    const record = requireManager(id, session); nonempty(note, 'Check-in observation');
    const observedAt = new Date().toISOString();
    return append(record, 'context', session.name, `Later check-in observation: ${note.trim()} Incident remains ${record.status}.`, scenario,
      record.lastKnownTeam ? { lastKnownTeam: { ...record.lastKnownTeam, lastCheckIn: observedAt }, freshness: 'current' } : {});
  },
  acknowledgeAlert(id, session) {
    if (!canAcknowledgeAlert(session.role)) throw new Error('This demo role cannot acknowledge alerts.');
    const alert = current().alerts.find(item => item.id === id);
    if (!alert) throw new Error('Alert unavailable.');
    if (alert.clearedAt) throw new Error('The source alert has already cleared.');
    if (alert.acknowledgedAt) return alert;
    const updated = { ...alert, acknowledgedAt: new Date().toISOString(), acknowledgedBy: session.name };
    publish({ ...current(), alerts: current().alerts.map(item => item.id === id ? updated : item) });
    return updated;
  },
  retryLocal(id) {
    const record = requireRecord(id);
    const timeline = record.timeline.map(event => event.delivery === 'failed' ? { ...event, delivery: 'pending' as const } : event);
    const updated = { ...record, delivery: 'pending' as const, timeline };
    publish({ ...current(), incidents: current().incidents.map(item => item.id === id ? updated : item) });
    return updated;
  },
};
export function incidentAttention() {
  return current().incidents.filter(isActiveIncident).map(record => {
    const latest = latestEvent(record);
    return { id: record.id, title: record.summary, kind: 'incident' as const, severity: record.severity === 'critical' ? 'critical' as const : record.severity === 'low' ? 'informational' as const : 'warning' as const,
      status: record.status === 'reported' ? 'unresolved' as const : record.status === 'monitoring' ? 'pending' as const : 'acknowledged' as const,
      locationId: record.locationId ?? 'unknown', expeditionId: record.expeditionId ?? 'unknown', owner: record.lead ?? 'Unassigned', ownerInitials: record.lead ? record.lead.split(' ').map(word => word[0]).slice(0, 2).join('') : '—',
      observedAt: record.observedAt, receivedAt: latest?.at ?? record.reportedAt, action: 'Open response', consequence: latest?.text ?? record.summary,
      evidence: `Incident location: ${record.locationLabel ?? 'Unknown'}. ${record.delivery === 'fixture' ? 'Synced demo fixture.' : 'Local change has no server receipt.'}`,
      nextStep: record.nextAction, related: [record.teamId ? `Team ${record.teamId}` : '', record.assetId ?? '', record.cargoId ?? '', record.operationId ?? ''].filter(Boolean) };
  });
}
export { eventName as incidentChangeEvent };
