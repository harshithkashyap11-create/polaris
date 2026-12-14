import { blankPlan, planErrors, type ExpeditionPlan } from '../domain/expeditions';
import type { DemoSession } from '../domain/models';
import { demoExpeditionRepository } from './expeditions';

const admin: DemoSession = { id: 'demo-admin', name: 'Demo admin', role: 'admin', expeditionId: 'EXP-2026-27' };
const commander: DemoSession = { ...admin, id: 'demo-commander', role: 'commander' };
const context = { offline: false, scenario: 'normal' as const };
const plan: ExpeditionPlan = { ...blankPlan, code: 'EXP-TEST-27', name: 'Test expedition', description: 'Fictional mission plan', startDate: '2027-01-01', endDate: '2027-02-01', primaryLocation: 'bharati', lead: 'A. Mehta', milestones: [] };
const signal = () => new AbortController().signal;
beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());
describe('Expedition service acceptance boundaries', () => {
  it('enforces assignment and create capability at the service boundary', async () => {
    expect(await demoExpeditionRepository.list(commander, 'normal', signal())).toHaveLength(1);
    await expect(demoExpeditionRepository.get(commander, 'EXP-ARC-26', 'normal', signal())).rejects.toMatchObject({ code: 'forbidden' });
    await expect(demoExpeditionRepository.save(commander, plan, context, { draft: false })).rejects.toMatchObject({ code: 'forbidden' });
    expect(localStorage.length).toBe(0);
  });
  it('creates a durable preparing plan, rejects duplicate codes and rechecks versions', async () => {
    const id = await demoExpeditionRepository.save(admin, plan, context, { draft: false });
    const created = await demoExpeditionRepository.get(admin, id, 'normal', signal());
    expect(created.lifecycle).toBe('preparing');
    expect(created.readiness.every(item => item.status === 'pending')).toBe(true);
    await expect(demoExpeditionRepository.save(admin, plan, context, { draft: false })).rejects.toMatchObject({ code: 'conflict' });
    await demoExpeditionRepository.save(admin, { ...plan, description: 'Updated objective' }, context, { id, version: 1, draft: false });
    await expect(demoExpeditionRepository.save(admin, plan, context, { id, version: 1, draft: false })).rejects.toMatchObject({ code: 'conflict' });
    expect((await demoExpeditionRepository.get(admin, id, 'normal', signal())).plan.description).toBe('Updated objective');
  });
  it('reports offline, simulated save failure and storage failure without success', async () => {
    await expect(demoExpeditionRepository.save(admin, plan, { ...context, offline: true }, { draft: false })).rejects.toMatchObject({ code: 'unavailable' });
    await expect(demoExpeditionRepository.save(admin, plan, { ...context, scenario: 'failed' }, { draft: false })).rejects.toMatchObject({ code: 'unavailable' });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('quota exceeded'); });
    await expect(demoExpeditionRepository.save(admin, plan, context, { draft: false })).rejects.toMatchObject({ code: 'storage' });
  });
  it('retains history across lifecycle, archive and restore, and rejects skipped transitions', async () => {
    const id = await demoExpeditionRepository.save(admin, plan, context, { draft: false });
    await expect(demoExpeditionRepository.changeLifecycle(admin, id, 1, 'closed', 'Skip', context)).rejects.toMatchObject({ code: 'validation' });
    await demoExpeditionRepository.changeLifecycle(admin, id, 1, 'active', 'Demo readiness review', context);
    await demoExpeditionRepository.changeLifecycle(admin, id, 2, 'closing', 'Return planned', context);
    await demoExpeditionRepository.changeLifecycle(admin, id, 3, 'closed', 'Handoff reviewed', context);
    await demoExpeditionRepository.changeLifecycle(admin, id, 4, 'archive', 'Keep historical record', context);
    expect((await demoExpeditionRepository.get(admin, id, 'normal', signal())).archived).toBe(true);
    await demoExpeditionRepository.changeLifecycle(admin, id, 5, 'restore', 'History needed', context);
    const restored = await demoExpeditionRepository.get(admin, id, 'normal', signal());
    expect(restored.archived).toBe(false);
    expect(restored.activity).toHaveLength(6);
    expect(restored.lifecycle).toBe('closed');
  });
  it('permits incomplete drafts while rejecting ambiguous dates in complete plans', async () => {
    const id = await demoExpeditionRepository.save(admin, { ...blankPlan, name: 'Incomplete draft' }, context, { draft: true });
    expect((await demoExpeditionRepository.get(admin, id, 'normal', signal())).lifecycle).toBe('draft');
    expect(planErrors({ ...plan, endDate: '2026-12-31' }).endDate).toBeTruthy();
    expect(planErrors({ ...plan, startDate: '2027-02-30' }).startDate).toBeTruthy();
    await expect(demoExpeditionRepository.save(admin, { ...plan, primaryLocation: 'unknown' }, context, { draft: false })).rejects.toMatchObject({ code: 'validation' });
  });
});
