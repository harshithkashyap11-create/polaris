import { z } from 'zod';
import type { DemoSession } from '../domain/models';
import type { DemoScenario } from '../domain/operations';
import { attentionOrder, personnelCapabilities, selfPersonnelId, type Accountability, type AssignmentInput, type CheckIn, type CheckInInput, type CheckInRow, type PageResult, type Person, type PersonnelDetail, type PersonnelEvent, type PersonnelOptions, type PersonnelQuery, type PersonnelRow, type TeamRow } from '../domain/personnel';
import { ServiceError } from './contracts';
import { demoExpeditionRepository, type MutationContext } from './expeditions';
import { planningOptions } from './expedition-fixtures';
import { checkInFixtures, checkInWindows, pendingFixture, personnelEvents, personnelFixtures, personnelRoles, personnelSnapshotAt, personnelTeams } from './personnel-fixtures';

const assignmentSchema = z.object({ id: z.string(), expeditionId: z.string(), teamId: z.string().nullable(), locationId: z.string(), duty: z.string().max(200), start: z.iso.datetime(), end: z.iso.datetime().nullable(), actor: z.string(), reason: z.string().max(1000) });
const personSchema = z.object({ id: z.string(), name: z.string(), roleId: z.string(), status: z.enum(['active', 'deployed', 'planned', 'unavailable', 'inactive', 'archived']), assignment: assignmentSchema.nullable(), version: z.number().int().positive(), updatedAt: z.iso.datetime(), lastSync: z.iso.datetime().nullable(), freshness: z.enum(['current', 'stale', 'unknown']) });
const checkInSchema = z.object({ id: z.string(), operationId: z.string(), windowId: z.string(), personId: z.string(), expeditionId: z.string(), teamId: z.string().nullable(), observedAt: z.iso.datetime(), recordedAt: z.iso.datetime(), receivedAt: z.iso.datetime().nullable(), locationId: z.string(), method: z.enum(['manual', 'operator']), source: z.enum(['self', 'on_behalf']), reporterId: z.string(), reporterName: z.string(), note: z.string().max(1000), delivery: z.enum(['fixture', 'pending']) });
const eventSchema = z.object({ id: z.string(), personId: z.string(), personName: z.string(), expeditionId: z.string(), locationId: z.string(), at: z.iso.datetime(), actor: z.string(), title: z.string(), detail: z.string(), local: z.boolean() });
const storeSchema = z.object({ people: z.array(personSchema), assignments: z.array(z.object({ personId: z.string(), assignment: assignmentSchema })), reports: z.array(checkInSchema), events: z.array(eventSchema) });
export const personnelStoreKey = 'polaris-personnel-demo-v1';
export const personnelChanged = 'polaris-personnel-changed';
type Store = z.infer<typeof storeSchema>;
function readStore(): Store {
  try {
    const stored = localStorage.getItem(personnelStoreKey);
    return stored ? storeSchema.parse(JSON.parse(stored)) : { people: [], assignments: [], reports: [pendingFixture], events: [] };
  } catch { throw new ServiceError('storage', 'Local personnel records could not be read. Stored reports have not been overwritten. Restore browser storage before retrying.'); }
}
function persist(store: Store) {
  try { localStorage.setItem(personnelStoreKey, JSON.stringify(storeSchema.parse(store))); }
  catch { throw new ServiceError('storage', 'Not saved: browser storage is unavailable. Your input remains in this form; retry when storage is available.'); }
  window.dispatchEvent(new Event(personnelChanged));
}
function permitted(session: DemoSession, expeditionId: string) { return session.role === 'admin' || expeditionId === session.expeditionId; }
function people(store: Store) { return personnelFixtures.map(person => store.people.find(item => item.id === person.id) ?? person); }
function reports(store: Store) { return [...store.reports, ...checkInFixtures].sort((a, b) => b.observedAt.localeCompare(a.observedAt) || b.id.localeCompare(a.id)); }
function personRows(session: DemoSession, scenario: DemoScenario, store: Store): PersonnelRow[] {
  if (scenario === 'empty') return [];
  return people(store).filter(person => person.assignment ? permitted(session, person.assignment.expeditionId) : session.role === 'admin').map(person => {
    const window = checkInWindows.find(item => item.personId === person.id && item.expeditionId === person.assignment?.expeditionId && item.teamId === person.assignment?.teamId && item.locationId === person.assignment?.locationId) ?? null;
    const history = reports(store).filter(item => item.personId === person.id);
    const freshness = scenario === 'stale' ? 'stale' : scenario === 'partial' && person.assignment?.locationId === 'maitri' ? 'unknown' : person.freshness;
    return { ...person, freshness, checkIn: window ? { ...window, freshness } : null, lastCheckIn: history.find(item => item.delivery === 'fixture') ?? null, pending: history.find(item => item.delivery === 'pending' && item.windowId === window?.id) ?? null };
  });
}
function inScope(person: Person, query: PersonnelQuery) {
  return (query.expedition === 'all' || person.assignment?.expeditionId === query.expedition) && (query.location === 'all' || person.assignment?.locationId === query.location);
}
function summary(rows: PersonnelRow[]): Accountability {
  const count = (state: string) => rows.filter(item => item.checkIn?.state === state).length;
  return { total: rows.length, deployed: rows.filter(item => item.status === 'deployed').length, assigned: rows.filter(item => item.assignment).length, completed: count('completed'), expected: count('expected'), overdue: count('overdue'), missed: count('missed'), pending: rows.filter(item => item.pending).length, stale: rows.filter(item => item.freshness === 'stale').length, unknown: rows.filter(item => !item.checkIn || item.checkIn.state === 'unknown' || item.freshness === 'unknown').length, incidents: rows.filter(item => item.checkIn?.incidentId).length };
}
function filterPerson(row: PersonnelRow, query: PersonnelQuery, options: PersonnelOptions) {
  const assignment = row.assignment;
  const terms = [row.id, row.name, options.roles.find(item => item.id === row.roleId)?.name, options.teams.find(item => item.id === assignment?.teamId)?.name, assignment?.expeditionId, options.expeditions.find(item => item.id === assignment?.expeditionId)?.name, options.locations.find(item => item.id === assignment?.locationId)?.name, assignment?.duty].join(' ').toLowerCase();
  return terms.includes(query.q.trim().toLowerCase()) && (!query.team || assignment?.teamId === query.team) && (!query.role || row.roleId === query.role) && (!query.status || row.status === query.status) && (!query.person || row.id === query.person) && (!query.state || (row.checkIn?.state ?? 'unknown') === query.state) && (!query.sync || (query.sync === 'pending' ? !!row.pending : !row.pending)) && (!query.freshness || row.freshness === query.freshness);
}
function paginate<T>(records: T[], query: PersonnelQuery, context: { summary: Accountability; options: PersonnelOptions }): PageResult<T> {
  const pages = Math.max(1, Math.ceil(records.length / 10));
  const page = Math.min(pages, Number.isFinite(query.page) ? Math.max(1, Math.floor(query.page)) : 1);
  return { records: records.slice((page - 1) * 10, page * 10), total: records.length, page, pages, ...context, capturedAt: personnelSnapshotAt };
}
async function readState(scenario: DemoScenario, signal: AbortSignal) {
  await new Promise<void>((resolve, reject) => {
    if (signal.aborted) { reject(new DOMException('Aborted', 'AbortError')); return; }
    const abort = () => { clearTimeout(timer); reject(new DOMException('Aborted', 'AbortError')); };
    const timer = setTimeout(() => { signal.removeEventListener('abort', abort); resolve(); }, 150);
    signal.addEventListener('abort', abort, { once: true });
  });
  if (scenario === 'loading') await new Promise<void>((_, reject) => signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')), { once: true }));
  if (scenario === 'denied') throw new ServiceError('forbidden', 'Personnel access is unavailable in this demo state. No personnel data is shown.');
  if (scenario === 'error') throw new ServiceError('unavailable', 'Personnel data could not be refreshed. Previously loaded records are retained and require verification.', true);
}
async function options(session: DemoSession, signal: AbortSignal): Promise<PersonnelOptions> {
  const expeditions = await demoExpeditionRepository.list(session, 'normal', signal);
  return { roles: personnelRoles, teams: personnelTeams.filter(item => permitted(session, item.expeditionId)), expeditions: expeditions.filter(item => !item.archived && !['closed', 'cancelled'].includes(item.lifecycle)).map(({ id, name, destinationIds }) => ({ id, name, destinationIds })), locations: planningOptions.locations };
}
async function workspace(session: DemoSession, query: PersonnelQuery, scenario: DemoScenario, signal: AbortSignal) {
  await readState(scenario, signal);
  const store = readStore();
  const choices = await options(session, signal);
  const rows = personRows(session, scenario, store).filter(item => inScope(item, query));
  return { store, rows, options: choices, summary: summary(rows) };
}
function assertMutation(context: MutationContext, checkIn: boolean) {
  if (context.scenario === 'denied') throw new ServiceError('forbidden', 'This action is no longer permitted. Your input is retained.');
  if (['error', 'failed', 'loading', 'syncing', 'stale', 'partial'].includes(context.scenario)) throw new ServiceError('unavailable', 'Save could not be accepted in this demo data state. Your input is retained. Restore Normal snapshot and review again.');
  if (!checkIn && (context.offline || !navigator.onLine)) throw new ServiceError('unavailable', 'Assignment changes require a connection. Your input is retained; reconnect and review again.');
}
export const demoPersonnelRepository = {
  async list(session: DemoSession, query: PersonnelQuery, scenario: DemoScenario, signal: AbortSignal): Promise<PageResult<PersonnelRow>> {
    const context = await workspace(session, query, scenario, signal);
    const rows = context.rows.filter(item => filterPerson(item, query, context.options));
    rows.sort((a, b) => {
      const order = query.sort === 'name' ? a.name.localeCompare(b.name) : query.sort === 'last' ? (a.pending?.observedAt ?? a.lastCheckIn?.observedAt ?? '').localeCompare(b.pending?.observedAt ?? b.lastCheckIn?.observedAt ?? '') : attentionOrder[a.checkIn?.state ?? 'unknown'] - attentionOrder[b.checkIn?.state ?? 'unknown'];
      return (query.descending ? -order : order) || a.id.localeCompare(b.id);
    });
    return paginate(rows, query, context);
  },
  async checkIns(session: DemoSession, query: PersonnelQuery, scenario: DemoScenario, signal: AbortSignal): Promise<PageResult<CheckInRow>> {
    const context = await workspace(session, query, scenario, signal);
    const rows = context.rows.filter(item => item.checkIn && filterPerson(item, query, context.options)).map(item => ({ ...item.checkIn!, person: item, lastCheckIn: item.lastCheckIn, pending: item.pending }));
    rows.sort((a, b) => {
      const order = query.sort === 'name' ? a.person.name.localeCompare(b.person.name) : query.sort === 'expected' ? (a.expectedAt ?? '').localeCompare(b.expectedAt ?? '') : attentionOrder[a.state] - attentionOrder[b.state];
      return (query.descending ? -order : order) || a.id.localeCompare(b.id);
    });
    return paginate(rows, query, context);
  },
  async history(session: DemoSession, query: PersonnelQuery, scenario: DemoScenario, signal: AbortSignal): Promise<PageResult<CheckIn & { personName: string }>> {
    const context = await workspace(session, query, scenario, signal);
    const rows = scenario === 'empty' ? [] : reports(context.store).filter(item => permitted(session, item.expeditionId) && (query.expedition === 'all' || item.expeditionId === query.expedition) && (query.location === 'all' || item.locationId === query.location) && (!query.person || item.personId === query.person) && (!query.team || item.teamId === query.team) && (!query.from || item.observedAt.slice(0, 10) >= query.from) && (!query.until || item.observedAt.slice(0, 10) <= query.until) && (!query.method || item.method === query.method) && (!query.sync || (query.sync === 'pending' ? item.delivery === 'pending' : item.delivery === 'fixture'))).map(item => ({ ...item, personName: personnelFixtures.find(person => person.id === item.personId)?.name ?? item.personId })).filter(item => [item.personId, item.personName, item.expeditionId, item.reporterName].join(' ').toLowerCase().includes(query.q.trim().toLowerCase()));
    return paginate(rows, query, context);
  },
  async teams(session: DemoSession, query: PersonnelQuery, scenario: DemoScenario, signal: AbortSignal): Promise<PageResult<TeamRow>> {
    const context = await workspace(session, query, scenario, signal);
    const rows = scenario === 'empty' ? [] : context.options.teams.filter(team => (query.expedition === 'all' || team.expeditionId === query.expedition) && (query.location === 'all' || team.locationId === query.location) && (!query.team || team.id === query.team) && [team.name, team.duty, team.expeditionId].join(' ').toLowerCase().includes(query.q.trim().toLowerCase())).map(team => {
      const members = context.rows.filter(person => person.assignment?.teamId === team.id);
      const counts = summary(members);
      return { ...team, members: members.length, completed: counts.completed, outstanding: members.filter(person => person.checkIn && !['completed', 'not_due'].includes(person.checkIn.state)).length, overdue: counts.overdue, missed: counts.missed, pending: counts.pending, stale: members.filter(person => person.freshness !== 'current' || !person.checkIn || person.checkIn.state === 'unknown').length, leadName: context.rows.find(person => person.id === team.leadId)?.name ?? 'Not assigned' };
    });
    return paginate(rows, query, context);
  },
  async activity(session: DemoSession, query: PersonnelQuery, scenario: DemoScenario, signal: AbortSignal): Promise<PageResult<PersonnelEvent>> {
    const context = await workspace(session, query, scenario, signal);
    const records = scenario === 'empty' ? [] : [...context.store.events, ...personnelEvents].filter(item => permitted(session, item.expeditionId) && (query.expedition === 'all' || item.expeditionId === query.expedition) && (query.location === 'all' || item.locationId === query.location) && (!query.person || item.personId === query.person) && [item.personId, item.personName, item.title, item.actor, item.detail].join(' ').toLowerCase().includes(query.q.trim().toLowerCase())).sort((a, b) => b.at.localeCompare(a.at));
    return paginate(records, query, context);
  },
  async get(session: DemoSession, id: string, scenario: DemoScenario, signal: AbortSignal): Promise<PersonnelDetail> {
    await readState(scenario, signal);
    const store = readStore();
    const person = personRows(session, scenario, store).find(person => person.id === id);
    if (!person) throw new ServiceError('not_found', 'This person is unavailable in your permitted demo scope. Check the identifier or return to the registry.');
    return { person, assignments: [ ...(person.assignment ? [person.assignment] : []), ...store.assignments.filter(item => item.personId === id && permitted(session, item.assignment.expeditionId)).map(item => item.assignment) ], history: reports(store).filter(item => item.personId === id && permitted(session, item.expeditionId)).slice(0, 10), events: [...store.events, ...personnelEvents].filter(item => item.personId === id && permitted(session, item.expeditionId)).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 10) };
  },
  async assign(session: DemoSession, personId: string, version: number, input: AssignmentInput, context: MutationContext): Promise<void> {
    assertMutation(context, false);
    const choices = await options(session, new AbortController().signal);
    assertMutation(context, false);
    const store = readStore();
    const person = people(store).find(item => item.id === personId);
    if (!person || !personnelCapabilities(session, person).assign || !permitted(session, input.expeditionId)) throw new ServiceError('forbidden', 'Your session does not permit this personnel assignment.');
    if (['inactive', 'archived', 'unavailable'].includes(person.status)) throw new ServiceError('validation', 'This personnel record is not available for assignment.');
    if (person.version !== version) throw new ServiceError('conflict', 'This assignment changed after you opened it. Your input is retained. Reopen the latest personnel record and review again.');
    if (store.reports.some(item => item.personId === personId && item.delivery === 'pending')) throw new ServiceError('conflict', 'This person has a check-in pending delivery. Keep its assignment context intact until the report is reconciled.');
    const expedition = choices.expeditions.find(item => item.id === input.expeditionId);
    const team = input.teamId ? choices.teams.find(item => item.id === input.teamId) : null;
    if (!expedition || !expedition.destinationIds.includes(input.locationId) || input.teamId && (!team || team.expeditionId !== expedition.id || team.locationId !== input.locationId)) throw new ServiceError('validation', 'Select an authorized expedition, a compatible team, and an expedition destination.');
    if (!choices.roles.some(item => item.id === input.roleId) || !input.duty.trim() || input.duty.length > 200 || !input.reason.trim() || input.reason.length > 1000) throw new ServiceError('validation', 'Choose an operational role and supply a duty and reason within the supported limits.');
    const now = new Date().toISOString();
    const assignment = { id: crypto.randomUUID(), expeditionId: input.expeditionId, teamId: input.teamId, locationId: input.locationId, duty: input.duty.trim(), reason: input.reason.trim(), start: now, end: null, actor: session.name };
    const next = { ...person, roleId: input.roleId, assignment, version: person.version + 1, updatedAt: now };
    const event = { id: crypto.randomUUID(), personId, personName: person.name, expeditionId: input.expeditionId, locationId: input.locationId, at: now, actor: session.name, title: 'Assignment changed locally', detail: `${person.assignment?.expeditionId ?? 'Unassigned'} / ${person.assignment?.teamId ?? 'No team'} → ${input.expeditionId} / ${input.teamId ?? 'No team'} · Role ${person.roleId} → ${input.roleId} · ${input.reason.trim()}`, local: true };
    persist({ ...store, people: [...store.people.filter(item => item.id !== personId), next], assignments: [...store.assignments, ...(person.assignment ? [{ personId, assignment: { ...person.assignment, end: now } }] : [])], events: [event, ...store.events] });
  },
  async record(session: DemoSession, input: CheckInInput, context: MutationContext): Promise<{ record: CheckIn; duplicate: boolean }> {
    assertMutation(context, true);
    const store = readStore();
    const window = checkInWindows.find(item => item.id === input.windowId);
    const person = people(store).find(item => item.id === window?.personId);
    if (!window || !person || !personnelCapabilities(session, person).record || !permitted(session, window.expeditionId)) throw new ServiceError('forbidden', 'This session cannot record a check-in for this person.');
    if (person.assignment?.expeditionId !== window.expeditionId || person.assignment.teamId !== window.teamId || person.assignment.locationId !== window.locationId) throw new ServiceError('conflict', 'The assignment changed. Reopen the person and review their current reporting window.');
    const prior = reports(store).find(item => item.windowId === input.windowId || item.operationId === input.operationId);
    if (prior) return { record: prior, duplicate: true };
    if (['not_due', 'unknown'].includes(window.state)) throw new ServiceError('validation', 'A reportable check-in window has not been supplied for this person.');
    if (!input.operationId || !planningOptions.locations.some(item => item.id === input.locationId) || !z.iso.datetime().safeParse(input.observedAt).success || new Date(input.observedAt).getTime() > Date.now() + 1000 || input.note.length > 1000) throw new ServiceError('validation', 'Supply a known observation location, a valid UTC observation time that is not in the future, and a note of at most 1,000 characters.');
    const now = new Date().toISOString();
    const self = selfPersonnelId(session) === person.id;
    const record: CheckIn = { id: crypto.randomUUID(), operationId: input.operationId, windowId: input.windowId, personId: person.id, expeditionId: window.expeditionId, teamId: window.teamId, observedAt: input.observedAt, recordedAt: now, receivedAt: null, locationId: input.locationId, method: self ? 'manual' : 'operator', source: self ? 'self' : 'on_behalf', reporterId: session.id, reporterName: session.name, note: input.note.trim(), delivery: 'pending' };
    const event: PersonnelEvent = { id: crypto.randomUUID(), personId: person.id, personName: person.name, expeditionId: window.expeditionId, locationId: record.locationId, at: now, actor: session.name, title: 'Check-in recorded locally', detail: 'Observation ' + record.observedAt + ' · Pending sync; no server receipt.', local: true };
    persist({ ...store, reports: [record, ...store.reports], events: [event, ...store.events] });
    return { record, duplicate: false };
  },
};
