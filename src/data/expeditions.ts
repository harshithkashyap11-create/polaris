import { z } from 'zod';
import type { DemoSession } from '../domain/models';
import type { DemoScenario } from '../domain/operations';
import { blankPlan, expeditionCapabilities, lifecycleLabels, planErrors, type ExpeditionDetail, type ExpeditionLifecycle, type ExpeditionPlan, type ExpeditionSummary, type PlanningOptions } from '../domain/expeditions';
import { demoCommandRepository } from './command';
import { ServiceError } from './contracts';
import { expeditionRegistry, fixtureDetail, planningOptions, unassessedReadiness } from './expedition-fixtures';

export const planSchema = z.object({
  code: z.string().max(40), name: z.string().max(100), description: z.string().max(4000), startDate: z.string(), endDate: z.string(),
  primaryLocation: z.string(), destinations: z.array(z.string()).max(20), transport: z.string().max(4000), lead: z.string(),
  milestones: z.array(z.object({ id: z.string(), title: z.string().min(1).max(160), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), owner: z.string().min(1).max(100) })).max(100),
  teamPlan: z.string().max(4000), cargoPlan: z.string().max(4000), resourcePlan: z.string().max(4000), milestonePlan: z.string().max(4000),
});
const activitySchema = z.object({ id: z.string(), at: z.string(), actor: z.string(), type: z.enum(['planning', 'lifecycle', 'logistics', 'safety', 'sync']), title: z.string(), detail: z.string(), status: z.enum(['normal', 'complete', 'pending']), entity: z.string() });
const storedSchema = z.object({ id: z.string(), plan: planSchema, lifecycle: z.enum(['draft', 'preparing', 'active', 'closing', 'closed', 'cancelled']), archived: z.boolean(), version: z.number().int().positive(), updatedAt: z.string(), activity: z.array(activitySchema) });
type StoredRecord = z.infer<typeof storedSchema>;
const storeKey = 'polaris-expedition-demo-v1';

function storedRecords(): StoredRecord[] {
  try {
    const value = localStorage.getItem(storeKey);
    if (!value) return [];
    return z.array(storedSchema).parse(JSON.parse(value));
  } catch { throw new ServiceError('storage', 'Local expedition demo records could not be read. Existing records have not been overwritten.'); }
}
function persist(records: StoredRecord[]) {
  try { localStorage.setItem(storeKey, JSON.stringify(records)); window.dispatchEvent(new Event('polaris-expeditions-changed')); }
  catch { throw new ServiceError('storage', 'Not saved: browser storage is unavailable. Your form remains open; copy or save the plan when storage is available.'); }
}
function authorized(session: DemoSession, id: string) { return session.role === 'admin' || session.expeditionId === id; }
function requireRead(session: DemoSession, id: string) {
  if (!authorized(session, id)) throw new ServiceError('forbidden', 'This expedition is outside your assigned demo scope. Return to your permitted expeditions.');
}
function assertWrite(session: DemoSession, record: ExpeditionSummary | undefined, context: MutationContext, capability: 'create' | 'edit' | 'lifecycle' | 'archive') {
  if (!navigator.onLine || context.offline) throw new ServiceError('unavailable', 'Operational changes are unavailable offline. Your planning draft can be saved on this device; no server delivery is available.');
  if (context.scenario === 'denied' || !expeditionCapabilities(session, record)[capability]) throw new ServiceError('forbidden', 'Your demo session does not permit this expedition action. Your input is retained.');
  if (['failed', 'error', 'syncing', 'stale', 'partial', 'loading'].includes(context.scenario)) throw new ServiceError('unavailable', 'Save could not be accepted in this demo data state. Your input is retained. Restore Normal snapshot and retry.');
}
async function delay(signal: AbortSignal) {
  await new Promise<void>((resolve, reject) => {
    if (signal.aborted) { reject(new DOMException('Aborted', 'AbortError')); return; }
    const abort = () => { clearTimeout(timer); reject(new DOMException('Aborted', 'AbortError')); };
    const timer = setTimeout(() => { signal.removeEventListener('abort', abort); resolve(); }, 180);
    signal.addEventListener('abort', abort, { once: true });
  });
}
async function readState(scenario: DemoScenario, signal: AbortSignal) {
  await delay(signal);
  if (scenario === 'loading') await new Promise<void>((_, reject) => signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')), { once: true }));
  if (scenario === 'error') throw new ServiceError('unavailable', 'Expedition records could not be refreshed. Previously loaded records remain available.', true);
  if (scenario === 'denied') throw new ServiceError('forbidden', 'Expedition access is unavailable in this demo state.');
}
function applyStored(record: ExpeditionSummary, stored?: StoredRecord): ExpeditionSummary {
  if (!stored) return record;
  const primary = planningOptions.locations.find(item => item.id === stored.plan.primaryLocation);
  const ids = [stored.plan.primaryLocation, ...stored.plan.destinations].filter(Boolean);
  return { ...record, id: stored.id, name: stored.plan.name, lead: stored.plan.lead, startDate: stored.plan.startDate, endDate: stored.plan.endDate, primaryLocation: primary?.name ?? 'Not selected', destinationIds: ids, destinationNames: ids.map(id => planningOptions.locations.find(item => item.id === id)?.name ?? id), nextMilestone: stored.plan.milestones[0] ? stored.plan.milestones[0].date + ' · ' + stored.plan.milestones[0].title : record.nextMilestone, lifecycle: stored.lifecycle, archived: stored.archived, version: stored.version, updatedAt: stored.updatedAt, sync: 'pending', localOnly: true, phase: stored.archived ? 'Archived record' : stored.lifecycle !== record.lifecycle ? lifecycleLabels[stored.lifecycle] : record.phase };
}
function newSummary(stored: StoredRecord): ExpeditionSummary {
  return applyStored({ id: stored.id, name: stored.plan.name, lifecycle: 'draft', phase: 'Mission definition', health: 'pending', primaryLocation: '', destinationIds: [], destinationNames: [], lead: '', startDate: '', endDate: '', personnel: null, cargoStatus: 'pending', resourceStatus: 'pending', blockers: 0, criticalExceptions: 0, nextMilestone: 'No dated milestone supplied', updatedAt: stored.updatedAt, lastSync: '', sync: 'normal', archived: false, version: 1 }, stored);
}
function summaries(): ExpeditionSummary[] {
  const stored = storedRecords();
  return [...expeditionRegistry.map(record => applyStored(record, stored.find(item => item.id === record.id))), ...stored.filter(item => !expeditionRegistry.some(record => record.id === item.id)).map(newSummary)];
}
export type MutationContext = { offline: boolean; scenario: DemoScenario };
export interface ExpeditionRepository {
  list(session: DemoSession, scenario: DemoScenario, signal: AbortSignal): Promise<ExpeditionSummary[]>;
  get(session: DemoSession, id: string, scenario: DemoScenario, signal: AbortSignal): Promise<ExpeditionDetail>;
  options(session: DemoSession, scenario: DemoScenario, signal: AbortSignal): Promise<PlanningOptions>;
  save(session: DemoSession, plan: ExpeditionPlan, context: MutationContext, options: { id?: string; version?: number; draft: boolean }): Promise<string>;
  changeLifecycle(session: DemoSession, id: string, version: number, action: ExpeditionLifecycle | 'archive' | 'restore', reason: string, context: MutationContext): Promise<void>;
}
export const demoExpeditionRepository: ExpeditionRepository = {
  async list(session, scenario, signal) {
    await readState(scenario, signal);
    if (scenario === 'empty') return [];
    return summaries().filter(item => authorized(session, item.id)).map(item => scenario === 'stale' ? { ...item, sync: 'stale' } : scenario === 'offline' ? { ...item, sync: 'offline' } : item);
  },
  async get(session, id, scenario, signal) {
    requireRead(session, id);
    await readState(scenario, signal);
    const record = scenario === 'empty' ? undefined : summaries().find(item => item.id === id);
    if (!record) throw new ServiceError('not_found', 'This expedition was not found in the available demo records. Check the code or return to the registry.');
    const saved = storedRecords().find(item => item.id === id);
    const fixture = expeditionRegistry.find(item => item.id === id);
    const command = await demoCommandRepository.read('normal', signal);
    const detail: ExpeditionDetail = fixture ? { ...fixtureDetail(fixture, command), ...record } : { ...record, plan: { ...blankPlan }, readiness: unassessedReadiness(), blockersList: [], milestones: [], teams: [], activity: [], logistics: { total: null, ready: null, inTransit: null, delayed: null, sensitive: null, note: 'No logistics allocation has been supplied.' }, resources: [] };
    if (saved) { detail.plan = saved.plan; detail.activity = [...saved.activity, ...detail.activity]; }
    detail.milestones = [...detail.milestones, ...detail.plan.milestones.map(item => ({ ...item, date: item.date, type: 'Planning milestone', status: 'pending' as const, dependency: 'Planned; verification not supplied', timing: 'future' as const }))].sort((a, b) => a.date.localeCompare(b.date));
    if (scenario === 'stale' || scenario === 'offline') detail.sync = scenario;
    if (scenario === 'stale') { detail.resources = detail.resources.map(item => ({ ...item, status: 'stale' })); detail.teams = detail.teams.map(item => ({ ...item, status: 'stale' })); }
    if (scenario === 'stale') detail.readiness = detail.readiness.map(item => ({ ...item, status: 'stale', detail: 'Retained assessment: ' + item.detail + ' Current verification unavailable.' }));
    return detail;
  },
  async options(session, scenario, signal) {
    await readState(scenario, signal);
    if (!expeditionCapabilities(session).create && session.role !== 'commander') throw new ServiceError('forbidden', 'Planning choices are unavailable for this demo role.');
    return planningOptions;
  },
  async save(session, input, context, options) {
    const existing = options.id ? summaries().find(item => item.id === options.id) : undefined;
    if (options.id && !existing) throw new ServiceError('not_found', 'This expedition is no longer available. Your input is retained.');
    assertWrite(session, existing, context, options.id ? 'edit' : 'create');
    if (existing && options.version !== existing.version) throw new ServiceError('conflict', 'This expedition changed after you opened the plan. Your input is retained. Reopen the latest plan before applying your changes.');
    const parsed = planSchema.safeParse(input);
    if (!parsed.success) throw new ServiceError('validation', 'Some planning fields exceed their supported limits. Review your input.');
    const plan = { ...parsed.data, name: input.name.trim(), code: input.code.trim(), destinations: [...new Set(input.destinations)].filter(id => id !== input.primaryLocation) };
    const errors = planErrors(plan, !options.draft);
    if (Object.keys(errors).length) throw new ServiceError('validation', Object.values(errors)[0]!);
    if (plan.primaryLocation && !planningOptions.locations.some(item => item.id === plan.primaryLocation) || plan.destinations.some(id => !planningOptions.locations.some(item => item.id === id))) throw new ServiceError('validation', 'Select locations from the available planning choices.');
    if (plan.lead && !planningOptions.leads.includes(plan.lead)) throw new ServiceError('validation', 'Select a lead from the available planning choices.');
    const id = existing?.id ?? (plan.code || 'DRAFT-' + crypto.randomUUID().slice(0, 8).toUpperCase());
    if (existing && plan.code !== existing.id) throw new ServiceError('validation', 'The expedition code is fixed after creation.');
    if (!existing && summaries().some(item => item.id === id)) throw new ServiceError('conflict', 'That expedition code already exists. Choose a unique code; your input is retained.');
    const records = storedRecords();
    const prior = records.find(item => item.id === id);
    const now = new Date().toISOString();
    const record: StoredRecord = { id, plan: { ...plan, code: id }, lifecycle: existing?.lifecycle ?? (options.draft ? 'draft' : 'preparing'), archived: existing?.archived ?? false, version: (existing?.version ?? 0) + 1, updatedAt: now, activity: [{ id: crypto.randomUUID(), at: now, actor: session.name, type: 'planning', title: existing ? 'Expedition plan updated' : options.draft ? 'Expedition draft saved' : 'Expedition plan created', detail: 'Recorded in local demo storage. No operational server submission.', status: 'normal', entity: id }, ...(prior?.activity ?? [])] };
    persist([...records.filter(item => item.id !== id), record]);
    return id;
  },
  async changeLifecycle(session, id, version, action, reason, context) {
    const record = summaries().find(item => item.id === id);
    if (!record) throw new ServiceError('not_found', 'Expedition no longer available.');
    assertWrite(session, record, context, action === 'archive' || action === 'restore' ? 'archive' : 'lifecycle');
    if (version !== record.version) throw new ServiceError('conflict', 'The expedition has changed. Refresh it and review the transition again.');
    if (!reason.trim()) throw new ServiceError('validation', 'Record a reason for this lifecycle change.');
    const allowed = lifecycleActions(record);
    if (!allowed.includes(action)) throw new ServiceError('validation', 'This lifecycle action is no longer available. Refresh the expedition.');
    if (action === 'active') {
      const prior = storedRecords().find(item => item.id === id);
      if (prior && Object.keys(planErrors(prior.plan)).length) throw new ServiceError('validation', 'Complete the required mission, dates, destination and leadership fields before the demo activation review.');
    }
    const signal = new AbortController().signal;
    const detail = await this.get(session, id, 'normal', signal);
    const records = storedRecords();
    // Recheck the revision after the async read, including edits in another browser tab.
    if (summaries().find(item => item.id === id)?.version !== version) throw new ServiceError('conflict', 'The expedition changed during review. Refresh and review the latest record.');
    const now = new Date().toISOString();
    const next: StoredRecord = { id, plan: detail.plan, lifecycle: action === 'archive' || action === 'restore' ? record.lifecycle : action, archived: action === 'archive' ? true : action === 'restore' ? false : record.archived, version: version + 1, updatedAt: now, activity: [{ id: crypto.randomUUID(), at: now, actor: session.name, type: 'lifecycle', title: action === 'archive' ? 'Expedition archived' : action === 'restore' ? 'Expedition restored' : 'Lifecycle changed to ' + lifecycleLabels[action], detail: reason.trim() + ' · Local demo record; no server delivery.', status: 'normal', entity: id }, ...(records.find(item => item.id === id)?.activity ?? [])] };
    persist([...records.filter(item => item.id !== id), next]);
  },
};
export function lifecycleActions(record: ExpeditionSummary): (ExpeditionLifecycle | 'archive' | 'restore')[] {
  if (record.archived) return ['restore'];
  if (record.lifecycle === 'closed' || record.lifecycle === 'cancelled') return ['archive'];
  return record.lifecycle === 'draft' ? ['preparing', 'cancelled'] : record.lifecycle === 'preparing' ? ['active', 'cancelled'] : record.lifecycle === 'active' ? ['closing'] : ['closed'];
}
