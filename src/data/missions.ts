import { z } from 'zod';
import type { DemoSession } from '../domain/models';
import type { DemoScenario } from '../domain/operations';
import type { DependencyEdge, DependencyInput, MissionMutationContext, MissionOperation, MissionSnapshot, VerificationInput, WaiverInput } from '../domain/missions';
import { missionCapabilities, verificationLabels } from '../domain/missions';
import { effectiveVerification, operationReadiness, topologicalOrder, validateDependency } from '../domain/dependencies';
import type { SyncOperation } from '../domain/sync';
import { ServiceError, type Clock } from './contracts';
import { missionFixtures } from './mission-fixtures';

const verificationSchema = z.enum(['not_satisfied', 'satisfied', 'unknown', 'waived', 'not_applicable']);
const edgeSchema = z.object({ id: z.string(), from: z.string(), to: z.string(), condition: z.string().min(1).max(500), owner: z.string().min(1).max(100), teamId: z.string(), severity: z.enum(['critical', 'warning', 'informational']), state: verificationSchema, evidence: z.string().max(2000), observedAt: z.iso.datetime().nullable(), source: z.string().max(200), freshness: z.enum(['current', 'stale', 'unknown']), expectedResolution: z.iso.datetime().nullable(), waivable: z.boolean(), nonWaivableReason: z.string().nullable(), waiver: z.object({ actor: z.string(), reason: z.string().min(1).max(1000), scope: z.string().min(1).max(300), at: z.iso.datetime(), expiresAt: z.iso.datetime().nullable(), previousState: verificationSchema }).nullable(), sync: z.enum(['fixture', 'pending', 'conflict', 'failed']), conflict: z.object({ local: verificationSchema, remote: verificationSchema }).nullable(), lagHours: z.number().min(0).nullable(), version: z.number().int().positive(), validUntil: z.iso.datetime().nullable().optional() });
const operationSchema = z.object({ id: z.string(), name: z.string().min(1).max(160), missionId: z.string(), expeditionId: z.string(), locationId: z.string(), owner: z.string(), ownerId: z.string().nullable(), teamId: z.string(), execution: z.enum(['planned', 'not_started', 'in_progress', 'completed', 'paused', 'cancelled']), priority: z.enum(['critical', 'high', 'normal']), plannedStart: z.iso.datetime(), plannedDue: z.iso.datetime(), actualStart: z.iso.datetime().nullable(), completedAt: z.iso.datetime().nullable(), progressEvidence: z.string().max(2000), linkedNodeIds: z.array(z.string()), milestoneIds: z.array(z.string()), updatedAt: z.iso.datetime(), freshness: z.enum(['current', 'stale', 'unknown']), sync: z.enum(['fixture', 'pending', 'conflict', 'failed']), version: z.number().int().positive() });
const eventSchema = z.object({ id: z.string(), entityId: z.string(), expeditionId: z.string(), at: z.iso.datetime(), actor: z.string(), title: z.string(), detail: z.string(), local: z.boolean() });
const storeSchema = z.object({ edges: z.array(edgeSchema), operations: z.array(operationSchema), events: z.array(eventSchema), commands: z.array(z.string()) });
const dependencyInputSchema = z.object({ from: z.string().min(1), to: z.string().min(1), condition: z.string().min(1).max(500), owner: z.string().min(1).max(100), teamId: z.string(), expectedResolution: z.iso.datetime().nullable(), severity: z.enum(['critical', 'warning', 'informational']) });
export const missionStoreKey = 'polaris-missions-demo-v1';
export const missionsChanged = 'polaris-missions-changed';
type Store = z.infer<typeof storeSchema>;
export type MissionDraft = DependencyInput & { editingId: string | null; expectedVersion: number | null };
const draftSchema = dependencyInputSchema.extend({ editingId: z.string().nullable(), expectedVersion: z.number().int().positive().nullable() });
const recoverableDraftSchema = draftSchema.extend({ from: z.string(), to: z.string(), condition: z.string().max(500), owner: z.string().max(100) });

export interface MissionRepository {
  read(session: DemoSession, scenario: DemoScenario, signal: AbortSignal): Promise<MissionSnapshot>;
  createDependency(session: DemoSession, input: DependencyInput, context: MissionMutationContext): Promise<DependencyEdge>;
  editDependency(session: DemoSession, id: string, input: DependencyInput, version: number, context: MissionMutationContext): Promise<DependencyEdge>;
  verify(session: DemoSession, id: string, input: VerificationInput, version: number, context: MissionMutationContext): Promise<DependencyEdge>;
  waive(session: DemoSession, id: string, input: WaiverInput, version: number, context: MissionMutationContext): Promise<DependencyEdge>;
  updateOperation(session: DemoSession, id: string, input: { execution: MissionOperation['execution']; evidence: string }, version: number, context: MissionMutationContext): Promise<MissionOperation>;
}

export class FixtureMissionRepository implements MissionRepository {
  constructor(private readonly clock: Clock = { now: () => new Date() }) {}
  private store(): Store {
    try {
      const raw = localStorage.getItem(missionStoreKey);
      return raw ? storeSchema.parse(JSON.parse(raw)) : { edges: [], operations: [], events: [], commands: [] };
    } catch { throw new ServiceError('storage', 'Local mission records could not be read. They have not been overwritten. Restore browser storage before retrying.'); }
  }
  private snapshot(store: Store): MissionSnapshot {
    const snapshot = structuredClone(missionFixtures);
    snapshot.edges = [...snapshot.edges.filter(edge => !store.edges.some(item => item.id === edge.id)), ...store.edges];
    snapshot.operations = snapshot.operations.map(operation => store.operations.find(item => item.id === operation.id) ?? operation);
    snapshot.events = [...store.events, ...snapshot.events].sort((a, b) => b.at.localeCompare(a.at) || a.id.localeCompare(b.id));
    snapshot.capturedAt = [snapshot.capturedAt, ...store.events.map(item => item.at)].sort().at(-1)!;
    snapshot.nodes = snapshot.nodes.map(node => {
      const operation = snapshot.operations.find(item => item.id === node.id);
      return operation ? { ...node, state: operation.execution, updatedAt: operation.updatedAt, freshness: operation.freshness } : node;
    });
    topologicalOrder(snapshot.nodes, snapshot.edges);
    return snapshot;
  }
  private persist(store: Store) {
    try { localStorage.setItem(missionStoreKey, JSON.stringify(storeSchema.parse(store))); }
    catch { throw new ServiceError('storage', 'Not saved: browser storage is unavailable. Your input is retained; restore storage and retry.'); }
    window.dispatchEvent(new Event(missionsChanged));
  }
  private at(snapshot: MissionSnapshot) { return new Date(Math.max(this.clock.now().getTime(), Date.parse(snapshot.capturedAt) + 1000)).toISOString(); }
  private assertWrite(session: DemoSession, snapshot: MissionSnapshot, targetId: string, capability: 'dependency' | 'waiver' | 'operation', context: MissionMutationContext) {
    const target = snapshot.nodes.find(node => node.id === targetId);
    if (!target) throw new ServiceError('not_found', 'This operational record is no longer available. Your input is retained.');
    if (context.scenario === 'denied' || !missionCapabilities(session, target.expeditionId)[capability]) throw new ServiceError('forbidden', 'Your demo role does not permit this action in this expedition. Your input is retained.');
    if (!['normal', 'offline'].includes(context.scenario)) throw new ServiceError('unavailable', 'Mock save is unavailable in this data state. Restore Normal snapshot and review again. Your input is retained.');
    if (!context.commandId) throw new ServiceError('validation', 'A stable local command identity is required.');
  }
  private event(store: Store, snapshot: MissionSnapshot, session: DemoSession, entityId: string, targetId: string, title: string, detail: string, context: MissionMutationContext) {
    const target = snapshot.nodes.find(node => node.id === targetId)!;
    store.events.unshift({ id: context.commandId, entityId, expeditionId: target.expeditionId, at: this.at(snapshot), actor: session.name, title, detail: detail + ' Saved on this device; pending sync. No remote acknowledgement exists.', local: true });
    store.commands.push(context.commandId);
  }
  private existing(id: string, version: number, snapshot: MissionSnapshot): DependencyEdge {
    const edge = snapshot.edges.find(item => item.id === id);
    if (!edge) throw new ServiceError('not_found', 'The dependency is no longer available.');
    if (edge.version !== version || edge.sync === 'conflict' || edge.conflict) throw new ServiceError('conflict', 'Conflict requires review. The retained and local observations differ; readiness cannot be confirmed. Your input is retained.');
    return edge;
  }
  private commitEdge(store: Store, edge: DependencyEdge) { store.edges = [...store.edges.filter(item => item.id !== edge.id), edge]; this.persist(store); return structuredClone(edge); }
  async read(session: DemoSession, scenario: DemoScenario, signal: AbortSignal) {
    await new Promise<void>((resolve, reject) => {
      if (signal.aborted) { reject(new DOMException('Aborted', 'AbortError')); return; }
      const abort = () => { clearTimeout(timer); reject(new DOMException('Aborted', 'AbortError')); };
      const timer = setTimeout(() => { signal.removeEventListener('abort', abort); resolve(); }, 110);
      signal.addEventListener('abort', abort, { once: true });
    });
    if (scenario === 'loading') await new Promise<void>((_, reject) => signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')), { once: true }));
    if (scenario === 'denied') throw new ServiceError('forbidden', 'Mission access is unavailable in this demo state. No operational evidence is displayed.');
    if (scenario === 'error') throw new ServiceError('unavailable', 'Mission evidence could not be refreshed. Previously loaded evidence remains readable and requires verification.', true);
    let snapshot = this.snapshot(this.store());
    const permitted = new Set(snapshot.nodes.filter(node => missionCapabilities(session, node.expeditionId).read).map(node => node.id));
    snapshot = { ...snapshot, nodes: snapshot.nodes.filter(node => permitted.has(node.id)), edges: snapshot.edges.filter(edge => permitted.has(edge.from) && permitted.has(edge.to)), missions: snapshot.missions.filter(mission => missionCapabilities(session, mission.expeditionId).read), operations: snapshot.operations.filter(operation => permitted.has(operation.id)), events: snapshot.events.filter(event => missionCapabilities(session, event.expeditionId).read) };
    if (scenario === 'empty') return { ...snapshot, nodes: [], edges: [], missions: [], operations: [], events: [] };
    if (scenario === 'stale') snapshot = { ...snapshot, nodes: snapshot.nodes.map(node => ({ ...node, freshness: 'stale' })), operations: snapshot.operations.map(operation => ({ ...operation, freshness: 'stale' })), edges: snapshot.edges.map(edge => ({ ...edge, freshness: 'stale' })) };
    if (scenario === 'partial') snapshot.edges = snapshot.edges.map((edge, index) => index === 0 ? { ...edge, state: 'unknown', freshness: 'unknown', evidence: 'This prerequisite could not be evaluated. Other recorded prerequisites remain available.' } : edge);
    if (scenario === 'failed') snapshot.edges = snapshot.edges.map(edge => edge.sync === 'pending' ? { ...edge, sync: 'failed' } : edge);
    return snapshot;
  }
  async createDependency(session: DemoSession, input: DependencyInput, context: MissionMutationContext) {
    const store = this.store(); const snapshot = this.snapshot(store);
    this.assertWrite(session, snapshot, input.to, 'dependency', context);
    if (store.commands.includes(context.commandId)) { const saved = store.edges.find(edge => edge.id === 'DEP-' + context.commandId); if (saved) return structuredClone(saved); throw new ServiceError('conflict', 'This command identity already belongs to another local change.'); }
    dependencyInputSchema.parse(input); validateDependency(snapshot, input);
    const source = snapshot.nodes.find(node => node.id === input.from)!;
    const waivable = !['cargo', 'asset', 'resource', 'external'].includes(source.kind) || source.id === 'EXT-PROTOCOL';
    const edge: DependencyEdge = { ...input, id: 'DEP-' + context.commandId, state: 'unknown', evidence: 'New condition recorded locally. Prerequisite evidence has not been verified.', observedAt: null, source: 'Local demo dependency', freshness: 'unknown', waivable, nonWaivableReason: waivable ? null : 'Physical or external prerequisites require observed evidence and cannot be bypassed through a waiver.', waiver: null, sync: 'pending', conflict: null, lagHours: null, version: 1 };
    this.event(store, snapshot, session, edge.id, edge.to, 'Dependency added', `${input.condition} Owner: ${input.owner}. Readiness recalculated; execution unchanged.`, context);
    return this.commitEdge(store, edge);
  }
  async editDependency(session: DemoSession, id: string, input: DependencyInput, version: number, context: MissionMutationContext) {
    const store = this.store(); const snapshot = this.snapshot(store);
    const previous = snapshot.edges.find(edge => edge.id === id);
    if (!previous) throw new ServiceError('not_found', 'The dependency is no longer available.');
    this.assertWrite(session, snapshot, previous.to, 'dependency', context);
    this.assertWrite(session, snapshot, input.to, 'dependency', context);
    if (store.commands.includes(context.commandId)) return structuredClone(previous);
    const edge = this.existing(id, version, snapshot);
    if (!edge.waivable && (input.from !== edge.from || input.to !== edge.to || input.condition !== edge.condition)) throw new ServiceError('forbidden', 'This physical prerequisite cannot be replaced or weakened. Its owner, severity and expected resolution may be reviewed.');
    dependencyInputSchema.parse(input); validateDependency(snapshot, input, id);
    const changedCondition = input.from !== edge.from || input.to !== edge.to || input.condition !== edge.condition;
    const updated: DependencyEdge = { ...edge, ...input, ...(changedCondition ? { state: 'unknown' as const, freshness: 'unknown' as const, evidence: 'Condition changed; verification is required.', observedAt: null, waiver: null } : {}), sync: 'pending', version: edge.version + 1 };
    this.event(store, snapshot, session, id, input.to, 'Dependency edited', `${input.condition} Condition changes require fresh verification.`, context);
    return this.commitEdge(store, updated);
  }
  async verify(session: DemoSession, id: string, input: VerificationInput, version: number, context: MissionMutationContext) {
    const store = this.store(); const snapshot = this.snapshot(store); const previous = snapshot.edges.find(edge => edge.id === id);
    if (!previous) throw new ServiceError('not_found', 'Dependency unavailable.');
    this.assertWrite(session, snapshot, previous.to, 'dependency', context);
    if (store.commands.includes(context.commandId)) return structuredClone(previous);
    const edge = this.existing(id, version, snapshot);
    z.object({ state: verificationSchema.exclude(['waived']), evidence: z.string().trim().min(5).max(2000), source: z.string().trim().min(1).max(200), observedAt: z.iso.datetime(), expectedResolution: z.iso.datetime().nullable(), validUntil: z.iso.datetime().nullable().optional() }).parse(input);
    if (snapshot.nodes.find(node => node.id === edge.from)?.kind === 'external' && input.state === 'satisfied' && (!input.validUntil || input.validUntil <= this.at(snapshot))) throw new ServiceError('validation', 'A valid external observation requires a future validity time. No weather decision is inferred.');
    if (Date.parse(input.observedAt) > Date.parse(this.at(snapshot))) throw new ServiceError('validation', 'Observation time cannot be later than the demo evaluation time.');
    if (!edge.waivable && input.state === 'not_applicable') throw new ServiceError('forbidden', 'A required physical or safety condition cannot be removed through this workflow.');
    if (input.state === 'satisfied' && snapshot.operations.some(operation => operation.id === edge.from && operation.execution !== 'completed')) throw new ServiceError('validation', 'The prerequisite operation must be completed with evidence before this rule can be verified as Satisfied.');
    const updated: DependencyEdge = { ...edge, ...input, freshness: 'current', waiver: null, sync: 'pending', version: edge.version + 1 };
    this.event(store, snapshot, session, id, edge.to, 'Prerequisite verification recorded', `${verificationLabels[input.state]}: ${input.evidence} Readiness recalculated; execution unchanged.`, context);
    return this.commitEdge(store, updated);
  }
  async waive(session: DemoSession, id: string, input: WaiverInput, version: number, context: MissionMutationContext) {
    const store = this.store(); const snapshot = this.snapshot(store); const previous = snapshot.edges.find(edge => edge.id === id);
    if (!previous) throw new ServiceError('not_found', 'Dependency unavailable.');
    this.assertWrite(session, snapshot, previous.to, 'waiver', context);
    if (store.commands.includes(context.commandId)) return structuredClone(previous);
    const edge = this.existing(id, version, snapshot);
    if (!edge.waivable) throw new ServiceError('forbidden', edge.nonWaivableReason ?? 'This prerequisite cannot be waived.');
    z.object({ reason: z.string().trim().min(5).max(1000), scope: z.string().trim().min(3).max(300), expiresAt: z.iso.datetime().nullable() }).parse(input);
    const at = this.at(snapshot);
    if (input.expiresAt && input.expiresAt <= at) throw new ServiceError('validation', 'Waiver expiry must be later than the demo evaluation time.');
    const updated: DependencyEdge = { ...edge, state: 'waived', waiver: { ...input, actor: session.name, at, previousState: edge.waiver?.previousState ?? effectiveVerification(edge, snapshot) }, sync: 'pending', version: edge.version + 1 };
    this.event(store, snapshot, session, id, edge.to, 'Dependency waived', `${input.reason} Scope: ${input.scope}. Waived is distinct from Satisfied.`, context);
    return this.commitEdge(store, updated);
  }
  async updateOperation(session: DemoSession, id: string, input: { execution: MissionOperation['execution']; evidence: string }, version: number, context: MissionMutationContext) {
    const store = this.store(); const snapshot = this.snapshot(store);
    this.assertWrite(session, snapshot, id, 'operation', context);
    const operation = snapshot.operations.find(item => item.id === id);
    if (!operation) throw new ServiceError('not_found', 'Operation unavailable.');
    if (store.commands.includes(context.commandId)) return structuredClone(operation);
    if (operation.version !== version || operation.sync === 'conflict') throw new ServiceError('conflict', 'Operation changed since review. Reopen it before recording progress.');
    if (['completed', 'cancelled'].includes(operation.execution)) throw new ServiceError('validation', 'Recorded terminal execution history cannot be reversed in this demo.');
    z.object({ execution: operationSchema.shape.execution, evidence: z.string().trim().min(5).max(2000) }).parse(input);
    if (input.execution === 'in_progress' && operationReadiness(id, snapshot).state !== 'ready') throw new ServiceError('validation', 'Review unmet, unknown or waived prerequisites before starting work. This demo only starts fully verified operations.');
    const at = this.at(snapshot);
    const updated = { ...operation, execution: input.execution, progressEvidence: input.evidence, updatedAt: at, sync: 'pending' as const, version: version + 1, actualStart: input.execution === 'in_progress' ? operation.actualStart ?? at : operation.actualStart, completedAt: input.execution === 'completed' ? at : operation.completedAt };
    store.operations = [...store.operations.filter(item => item.id !== id), updated];
    this.event(store, snapshot, session, id, id, 'Operation progress recorded', `${input.execution}: ${input.evidence} No team or resource assignment changed.`, context);
    this.persist(store); return structuredClone(updated);
  }
  pendingOperations(includeFixtures = false): SyncOperation[] {
    const store = this.store(); const snapshot = this.snapshot(store);
    return [...snapshot.edges.filter(edge => edge.sync !== 'fixture' && (includeFixtures || store.edges.some(item => item.id === edge.id))).map(edge => {
      const target = snapshot.nodes.find(node => node.id === edge.to)!;
      return { id: edge.id, module: 'Mission Operations', entity: target.label, kind: 'Prerequisite review', scope: target.locationId, expeditionId: target.expeditionId, locationId: target.locationId, createdAt: snapshot.events.find(event => event.entityId === edge.id)?.at ?? snapshot.capturedAt, state: edge.sync === 'conflict' ? 'conflict' as const : edge.sync === 'failed' ? 'failed' as const : 'pending' as const, detail: edge.evidence, localValue: edge.conflict ? verificationLabels[edge.conflict.local] : undefined, serverValue: edge.conflict ? verificationLabels[edge.conflict.remote] : undefined, relatedPath: '/app/operations?section=Dependencies&dependency=' + edge.id };
    }), ...snapshot.operations.filter(operation => operation.sync !== 'fixture' && (includeFixtures || store.operations.some(item => item.id === operation.id))).map(operation => ({ id: operation.id, module: 'Mission Operations', entity: operation.name, kind: 'Execution review', scope: operation.locationId, expeditionId: operation.expeditionId, locationId: operation.locationId, createdAt: operation.updatedAt, state: operation.sync === 'conflict' ? 'conflict' as const : operation.sync === 'failed' ? 'failed' as const : 'pending' as const, detail: operation.progressEvidence, relatedPath: '/app/operations?inspect=' + operation.id }))];
  }
}
export const demoMissionRepository = new FixtureMissionRepository();

function draftKey(session: DemoSession, targetId: string) { return `polaris-mission-draft-v1:${session.id}:${session.role}:${targetId}`; }
export function readMissionDraft(session: DemoSession, targetId: string): MissionDraft | null {
  try { const raw = localStorage.getItem(draftKey(session, targetId)); return raw ? recoverableDraftSchema.parse(JSON.parse(raw)) : null; }
  catch { throw new ServiceError('storage', 'The saved dependency draft could not be read. It has not been overwritten.'); }
}
export function saveMissionDraft(session: DemoSession, targetId: string, draft: MissionDraft) {
  // Drafts may be incomplete; validate shape and lengths, without requiring filled fields.
  try { localStorage.setItem(draftKey(session, targetId), JSON.stringify(recoverableDraftSchema.parse(draft))); }
  catch { throw new ServiceError('storage', 'Draft not saved: browser storage is unavailable. Keep this form open to retain your input.'); }
}
export function clearMissionDraft(session: DemoSession, targetId: string) { localStorage.removeItem(draftKey(session, targetId)); }
