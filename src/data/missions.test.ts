import { FixtureMissionRepository, missionStoreKey, readMissionDraft, saveMissionDraft } from './missions';
import { operationReadiness } from '../domain/dependencies';
import type { DemoSession } from '../domain/models';
import type { DependencyInput, MissionMutationContext } from '../domain/missions';

const session: DemoSession = { id: 'demo-admin', role: 'admin', name: 'Demo operator', expeditionId: 'EXP-2026-27' };
const repo = new FixtureMissionRepository({ now: () => new Date('2026-09-29T07:00:00Z') });
const context = (commandId: string, offline = false): MissionMutationContext => ({ scenario: offline ? 'offline' : 'normal', offline, commandId });
const read = (profile = session) => repo.read(profile, 'normal', new AbortController().signal);
const input: DependencyInput = { from: 'ST-107', to: 'OP-407', condition: 'Allocated field rations must be verified.', owner: 'Priya Sen', teamId: 'bharati-support', severity: 'warning', expectedResolution: null };

beforeEach(() => { localStorage.clear(); });
describe('Frontend mission repository', () => {
  it('creates an Unknown local dependency, persists history and preserves operation execution', async () => {
    const edge = await repo.createDependency(session, input, context('create-1'));
    const snapshot = await read();
    expect(edge.state).toBe('unknown'); expect(edge.sync).toBe('pending');
    expect(operationReadiness('OP-407', snapshot).state).toBe('unknown');
    expect(snapshot.operations.find(item => item.id === 'OP-407')!.execution).toBe('not_started');
    expect(snapshot.events[0]!.title).toBe('Dependency added');
    expect(repo.pendingOperations().some(item => item.id === edge.id)).toBe(true);
  });
  it('retries the same command without duplicate dependencies or events', async () => {
    const first = await repo.createDependency(session, input, context('stable'));
    const second = await repo.createDependency(session, input, context('stable'));
    expect(first.id).toBe(second.id);
    const snapshot = await read();
    expect(snapshot.edges.filter(edge => edge.id === first.id)).toHaveLength(1);
    expect(snapshot.events.filter(event => event.id === 'stable')).toHaveLength(1);
  });
  it('rejects a cycle at the repository boundary, leaving storage untouched', async () => {
    await expect(repo.createDependency(session, { ...input, from: 'OP-403', to: 'OP-402' }, context('cycle'))).rejects.toThrow('creates a cycle');
    expect(localStorage.getItem(missionStoreKey)).toBeNull();
  });
  it('edits a condition and invalidates previous verification', async () => {
    const editable = { ...input, from: 'DEMO-P-005' };
    const edge = await repo.createDependency(session, editable, context('create'));
    const updated = await repo.editDependency(session, edge.id, { ...editable, condition: 'Researcher availability must be confirmed.' }, 1, context('edit'));
    expect(updated.version).toBe(2); expect(updated.state).toBe('unknown');
    expect((await read()).events[0]!.title).toBe('Dependency edited');
  });
  it('rejects a stale version and conflicting evidence without overwriting', async () => {
    const evidence = { state: 'satisfied' as const, evidence: 'Demo instrument inspection recorded.', source: 'Operator', observedAt: '2026-09-29T06:40:00Z', expectedResolution: null };
    await repo.verify(session, 'DEP-14', evidence, 1, context('verify-1'));
    const saved = localStorage.getItem(missionStoreKey);
    await expect(repo.verify(session, 'DEP-14', evidence, 1, context('verify-2'))).rejects.toThrow('Conflict requires review');
    expect(localStorage.getItem(missionStoreKey)).toBe(saved);
    await expect(repo.verify(session, 'DEP-20', evidence, 1, context('conflict'))).rejects.toThrow('Conflict requires review');
  });
  it('records offline evidence as locally pending and recalculates readiness', async () => {
    await repo.verify(session, 'DEP-02', { state: 'satisfied', evidence: 'Sensor installation checked in the demo.', source: 'Operator', observedAt: '2026-09-29T06:40:00Z', expectedResolution: null }, 1, context('offline', true));
    const snapshot = await read();
    expect(operationReadiness('OP-402', snapshot).state).toBe('ready');
    expect(snapshot.edges.find(edge => edge.id === 'DEP-02')!.sync).toBe('pending');
    expect(snapshot.operations.find(item => item.id === 'OP-402')!.execution).toBe('not_started');
  });
  it('records waiver responsibility and retains Waived as distinct from Satisfied', async () => {
    const edge = await repo.waive(session, 'DEP-16', { reason: 'Secondary preparation assistance deferred.', scope: 'OP-409 only', expiresAt: '2026-10-01T09:00:00Z' }, 1, context('waive'));
    expect(edge.state).toBe('waived'); expect(edge.waiver!.actor).toBe('Demo operator');
    expect(operationReadiness('OP-409', await read()).state).toBe('attention');
  });
  it('rejects non-waivable removal, waiver and condition weakening', async () => {
    await expect(repo.waive(session, 'DEP-02', { reason: 'Attempted administrative exception.', scope: 'OP-402', expiresAt: null }, 1, context('waiver'))).rejects.toThrow('physical sensor');
    await expect(repo.verify(session, 'DEP-02', { state: 'not_applicable', evidence: 'Attempted removal of required sensor.', source: 'Operator', observedAt: '2026-09-29T06:40:00Z', expectedResolution: null }, 1, context('remove'))).rejects.toThrow('cannot be removed');
    await expect(repo.editDependency(session, 'DEP-02', { ...input, from: 'AS-014', to: 'OP-402', condition: 'Ignore the required sensor.' }, 1, context('weaken'))).rejects.toThrow('cannot be replaced');
    expect(localStorage.getItem(missionStoreKey)).toBeNull();
  });
  it('enforces simulated roles and expedition scope on reads and writes', async () => {
    const field = { ...session, id: 'demo-field', role: 'field' as const };
    expect((await read(field)).operations.some(item => item.id === 'OP-ARC')).toBe(false);
    await expect(repo.createDependency(field, input, context('denied'))).rejects.toThrow('does not permit');
    await expect(repo.waive({ ...session, role: 'logistics' }, 'DEP-16', { reason: 'Attempt waiver.', scope: 'OP-409', expiresAt: null }, 1, context('denied-waive'))).rejects.toThrow('does not permit');
  });
  it('keeps Completed terminal history and does not start blocked work', async () => {
    await expect(repo.updateOperation(session, 'OP-410', { execution: 'not_started', evidence: 'Attempt to reverse history.' }, 1, context('reverse'))).rejects.toThrow('cannot be reversed');
    await expect(repo.updateOperation(session, 'OP-402', { execution: 'in_progress', evidence: 'Attempt to start blocked work.' }, 1, context('start'))).rejects.toThrow('Review unmet');
    expect(localStorage.getItem(missionStoreKey)).toBeNull();
  });
  it('records explicit operator progress with evidence and no personnel reassignment', async () => {
    const snapshot = await read(); const before = snapshot.operations.find(item => item.id === 'OP-407')!;
    const updated = await repo.updateOperation(session, 'OP-407', { execution: 'in_progress', evidence: 'Bench check started by authorized demo operator.' }, 1, context('progress'));
    expect(updated.execution).toBe('in_progress'); expect(updated.ownerId).toBe(before.ownerId); expect(updated.teamId).toBe(before.teamId);
    expect(updated.actualStart).toBe('2026-09-29T07:00:00.000Z');
  });
  it('reports storage failure and preserves prior saved records', async () => {
    await repo.createDependency(session, input, context('first'));
    const before = localStorage.getItem(missionStoreKey);
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('quota'); });
    await expect(repo.editDependency(session, 'DEP-first', { ...input, owner: 'Mira Anand' }, 1, context('second'))).rejects.toThrow('Not saved');
    spy.mockRestore(); expect(localStorage.getItem(missionStoreKey)).toBe(before);
  });
  it('does not erase corrupt local records', async () => {
    localStorage.setItem(missionStoreKey, 'broken');
    await expect(read()).rejects.toThrow('have not been overwritten');
    expect(localStorage.getItem(missionStoreKey)).toBe('broken');
  });
  it('preserves incomplete drafts and keeps them separate from graph state', () => {
    saveMissionDraft(session, 'new', { ...input, from: '', owner: '', condition: '', editingId: null, expectedVersion: null });
    expect(readMissionDraft(session, 'new')!.condition).toBe('');
    expect(readMissionDraft({ ...session, id: 'another-user' }, 'new')).toBeNull();
    expect(localStorage.getItem(missionStoreKey)).toBeNull();
  });
  it('retains unknown and failed partial evidence in simulated states', async () => {
    const stale = await repo.read(session, 'stale', new AbortController().signal);
    expect(operationReadiness('OP-407', stale).state).toBe('unknown');
    const failed = await repo.read(session, 'failed', new AbortController().signal);
    expect(operationReadiness('OP-412', failed).state).toBe('unknown');
    await expect(repo.read(session, 'denied', new AbortController().signal)).rejects.toThrow('No operational evidence');
  });
});
