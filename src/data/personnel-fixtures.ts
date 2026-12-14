import type { Assignment, CheckIn, CheckInState, CheckInWindow, Person, PersonnelEvent, Team } from '../domain/personnel';

export const personnelSnapshotAt = '2026-09-29T06:40:00Z';
export const personnelRoles = [
  { id: 'lead', name: 'Expedition Lead' }, { id: 'logistics', name: 'Logistics Officer' },
  { id: 'medical', name: 'Medical Officer' }, { id: 'engineer', name: 'Engineer' },
  { id: 'researcher', name: 'Scientist / Researcher' }, { id: 'communications', name: 'Communications Officer' },
  { id: 'support', name: 'Station Support' }, { id: 'instruments', name: 'Atmospheric Instruments & Telemetry Specialist' },
];
export const personnelTeams: Team[] = [
  { id: 'alpha', name: 'Team Alpha', leadId: 'DEMO-P-005', expeditionId: 'EXP-2026-27', locationId: 'bharati', duty: 'Ice-core field observations' },
  { id: 'delta', name: 'Team Delta', leadId: 'DEMO-P-006', expeditionId: 'EXP-2026-27', locationId: 'maitri', duty: 'Weather instrument survey' },
  { id: 'bharati-support', name: 'Bharati station team', leadId: 'DEMO-P-001', expeditionId: 'EXP-2026-27', locationId: 'bharati', duty: 'Station operations' },
  { id: 'maitri-support', name: 'Maitri station team', leadId: 'DEMO-P-013', expeditionId: 'EXP-2026-27', locationId: 'maitri', duty: 'Station support' },
  { id: 'arctic-research', name: 'Himadri research team', leadId: 'DEMO-P-018', expeditionId: 'EXP-ARC-26', locationId: 'himadri', duty: 'Arctic research programme' },
  { id: 'winter-support', name: 'Winter support team', leadId: null, expeditionId: 'EXP-WINTER-27', locationId: 'goa', duty: 'Mobilization planning' },
];
const seeds: [string, string, string | null, CheckInState, Person['status']][] = [
  ['Aarav Mehta', 'lead', 'bharati-support', 'completed', 'deployed'],
  ['Priya Sen', 'logistics', 'bharati-support', 'completed', 'deployed'],
  ['Leena Das', 'medical', 'bharati-support', 'expected', 'active'],
  ['Oskar Lind', 'engineer', 'bharati-support', 'completed', 'deployed'],
  ['Mira Anand', 'researcher', 'alpha', 'completed', 'deployed'],
  ['Jonas Berg', 'instruments', 'delta', 'overdue', 'deployed'],
  ['Kavya Raman', 'researcher', 'delta', 'overdue', 'deployed'],
  ['Tenzin Norbu', 'engineer', 'delta', 'overdue', 'deployed'],
  ['Amelia Catherine Rutherford-Williams', 'communications', 'delta', 'missed', 'deployed'],
  ['Sana Qureshi', 'researcher', 'delta', 'overdue', 'deployed'],
  ['Daniel Cho', 'support', 'delta', 'missed', 'deployed'],
  ['Nikhil Rao', 'researcher', 'alpha', 'completed', 'deployed'],
  ['Elena Petrova', 'support', 'maitri-support', 'completed', 'active'],
  ['Rohan Iyer', 'communications', 'maitri-support', 'unknown', 'deployed'],
  ['Beatrice Okafor', 'engineer', 'maitri-support', 'expected', 'active'],
  ['Hana Sato', 'researcher', 'alpha', 'completed', 'deployed'],
  ['Leo Martin', 'support', 'alpha', 'completed', 'deployed'],
  ['Marit Olsen', 'lead', 'arctic-research', 'completed', 'deployed'],
  ['Ada Solberg', 'researcher', 'arctic-research', 'expected', 'deployed'],
  ['Samir Rao', 'support', 'winter-support', 'not_due', 'planned'],
  ['Ines Duarte', 'engineer', null, 'unknown', 'inactive'],
  ['Farah Khan', 'researcher', null, 'unknown', 'unavailable'],
];
export const personnelFixtures: Person[] = seeds.map(([name, roleId, teamId, , status], i) => {
  const id = 'DEMO-P-' + String(i + 1).padStart(3, '0');
  const team = personnelTeams.find(item => item.id === teamId);
  const assignment: Assignment | null = team ? { id: 'DEMO-ASG-' + (i + 1), expeditionId: team.expeditionId, teamId: team.id, locationId: team.locationId, duty: team.duty, start: '2026-09-10T09:00:00Z', end: null, actor: 'Demo mission coordinator', reason: 'Fictional roster allocation' } : null;
  return { id, name, roleId, status, assignment, version: 1, updatedAt: personnelSnapshotAt, lastSync: i === 13 ? null : '2026-09-29T06:18:00Z', freshness: i === 12 || i === 13 ? 'stale' : 'current' };
});
// States and elapsed durations are supplied fixture observations, never UI timing policy.
export const checkInWindows: CheckInWindow[] = personnelFixtures.filter(person => person.assignment).map(person => {
  const i = personnelFixtures.indexOf(person);
  const assignment = person.assignment!;
  const state = seeds[i]![3];
  return { id: 'DEMO-WIN-' + (i + 1), personId: person.id, expeditionId: assignment.expeditionId, teamId: assignment.teamId, locationId: assignment.locationId, expectedAt: state === 'unknown' ? null : state === 'not_due' ? '2026-10-01T06:00:00Z' : '2026-09-29T06:00:00Z', window: state === 'not_due' ? 'Mobilization report · fixture window' : 'Morning accountability · fixture window', state, overdueMinutes: state === 'overdue' ? 40 : state === 'missed' ? 70 : null, coordinator: assignment.locationId === 'maitri' ? 'Demo Maitri coordinator' : 'Demo expedition coordinator', freshness: person.freshness, incidentId: assignment.teamId === 'alpha' ? 'INC-026' : assignment.teamId === 'delta' ? 'INC-027' : null };
});
export const checkInFixtures: CheckIn[] = checkInWindows.flatMap(window => {
  const person = personnelFixtures.find(person => person.id === window.personId)!;
  const yesterday: CheckIn = { id: 'DEMO-CI-PREV-' + window.id, operationId: 'fixture-prev-' + window.id, windowId: 'previous-' + window.id, personId: person.id, expeditionId: window.expeditionId, teamId: window.teamId, observedAt: '2026-09-28T06:02:00Z', recordedAt: '2026-09-28T06:04:00Z', receivedAt: '2026-09-28T06:06:00Z', locationId: window.locationId, method: 'operator', source: 'on_behalf', reporterId: 'fixture-coordinator', reporterName: 'Demo station coordinator', note: '', delivery: 'fixture' };
  if (window.teamId === 'delta') return [{ ...yesterday, id: 'DEMO-CI-LAST-' + window.id, operationId: 'fixture-last-' + window.id, observedAt: '2026-09-29T05:30:00Z', recordedAt: '2026-09-29T05:32:00Z', receivedAt: '2026-09-29T05:35:00Z' }, yesterday];
  return window.state === 'completed' ? [{ ...yesterday, id: 'DEMO-CI-' + window.id, operationId: 'fixture-' + window.id, windowId: window.id, observedAt: '2026-09-29T06:12:00Z', recordedAt: '2026-09-29T06:13:00Z', receivedAt: '2026-09-29T06:18:00Z' }, yesterday] : [yesterday];
});
export const pendingFixture: CheckIn = {
  id: 'DEMO-CI-PENDING', operationId: 'demo-offline-observation', windowId: 'DEMO-WIN-15',
  personId: 'DEMO-P-015', expeditionId: 'EXP-2026-27', teamId: 'maitri-support',
  observedAt: '2026-09-29T06:10:00Z', recordedAt: '2026-09-29T06:11:00Z', receivedAt: null,
  locationId: 'maitri', method: 'operator', source: 'on_behalf', reporterId: 'fixture-coordinator', reporterName: 'Demo Maitri coordinator',
  note: 'Fictional offline report awaiting delivery.', delivery: 'pending',
};
export const personnelEvents: PersonnelEvent[] = personnelFixtures.filter(person => person.assignment).map(person => ({
  id: 'DEMO-EVENT-' + person.id, personId: person.id, personName: person.name,
  expeditionId: person.assignment!.expeditionId, locationId: person.assignment!.locationId,
  at: person.assignment!.start, actor: person.assignment!.actor, title: 'Assignment recorded',
  detail: person.assignment!.reason + ' · ' + person.assignment!.duty, local: false,
}));
