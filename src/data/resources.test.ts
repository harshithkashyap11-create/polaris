import type { DemoSession } from '../domain/models';
import { demoResourceRepository, demoReceiptProgress, demoReceiptRemaining } from './resources';

const admin: DemoSession = { id: 'demo-admin', name: 'Demo admin', role: 'admin', expeditionId: 'EXP-2026-27' };
const commander: DemoSession = { ...admin, id: 'demo-commander', role: 'commander' };
const signal = () => new AbortController().signal;
beforeEach(() => localStorage.clear());

describe('resource demo ledger', () => {
  it('keeps stock, reserve and unknown quantity distinct while rejecting unauthorized and unsafe changes', async () => {
    const start = await demoResourceRepository.list(admin, 'normal', signal());
    expect(start.stock.find(item => item.id === 'ST-108')?.available).toBeNull();
    await expect(demoResourceRepository.adjust(commander, 'normal', 'ST-103', 1, -2, 'Issue to medical team')).rejects.toMatchObject({ code: 'forbidden' });
    await expect(demoResourceRepository.adjust(admin, 'offline', 'ST-103', 1, -2, 'Issue to medical team')).rejects.toMatchObject({ code: 'unavailable' });
    await expect(demoResourceRepository.adjust(admin, 'normal', 'ST-103', 1, -100, 'Issue to medical team')).rejects.toMatchObject({ code: 'validation' });
    await expect(demoResourceRepository.adjust(admin, 'normal', 'ST-101', 1, -1, 'Stale station quantity')).rejects.toMatchObject({ code: 'unavailable' });
    await expect(demoResourceRepository.adjust(admin, 'normal', 'ST-108', 1, 5, 'Count correction')).rejects.toMatchObject({ code: 'validation' });
    expect(localStorage.length).toBe(0);
  });
  it('records adjustments and transfers with quantities, destinations and revision checks', async () => {
    await demoResourceRepository.adjust(admin, 'normal', 'ST-103', 1, -10, 'Issued to medical team');
    await expect(demoResourceRepository.adjust(admin, 'normal', 'ST-103', 1, -1, 'Stale version')).rejects.toMatchObject({ code: 'conflict' });
    await demoResourceRepository.transferStock(admin, 'normal', 'ST-103', 2, 5, 'maitri', 'Move to station store');
    const result = await demoResourceRepository.list(admin, 'normal', signal());
    expect(result.stock.find(item => item.id === 'ST-103')?.available).toBe(69);
    expect(result.stock.find(item => item.id === 'ST-103-MAITRI')?.available).toBe(5);
    expect(result.events[0]).toMatchObject({ action: 'Stock transferred', quantity: 5, from: 'Bharati Station', to: 'Maitri Station', sync: 'pending' });
  });
  it('retains a partial cargo remainder and places a serialized asset into inspection custody', async () => {
    await demoResourceRepository.receive(admin, 'normal', 'RC-052', 20, 'bharati', 'Four boxes missing on initial count');
    expect(demoReceiptRemaining('CG-052')).toBe(4);
    expect(demoReceiptProgress('CG-052')).toEqual({ remaining: 4, expected: 24 });
    await demoResourceRepository.receive(admin, 'normal', 'RC-053', 1, 'bharati', 'Serial verified at receiving bay');
    const result = await demoResourceRepository.list(admin, 'normal', signal());
    expect(result.stock.find(item => item.id === 'ST-103')?.available).toBe(104);
    expect(result.assets.find(item => item.id === 'AS-030')).toMatchObject({ availability: 'maintenance', condition: 'needs inspection', zone: 'Equipment Bay' });
    await demoResourceRepository.inspect(admin, 'normal', 'AS-030', 2, 'serviceable', 'Functional checkout passed');
    expect((await demoResourceRepository.list(admin, 'normal', signal())).assets.find(item => item.id === 'AS-030')?.availability).toBe('available');
  });
  it('enforces single active assignment and appends release history', async () => {
    await demoResourceRepository.assign(admin, 'normal', 'AS-021', 1, 'Team Delta', 'Issued for field deployment');
    await expect(demoResourceRepository.assign(admin, 'normal', 'AS-021', 2, 'Team Alpha', 'Second field assignment')).rejects.toMatchObject({ code: 'validation' });
    await demoResourceRepository.release(admin, 'normal', 'AS-021', 2, 'Returned to equipment bay');
    const result = await demoResourceRepository.list(admin, 'normal', signal());
    expect(result.assets.find(item => item.id === 'AS-021')?.availability).toBe('available');
    expect(result.assets.find(item => item.id === 'AS-021')?.assignedTo).toBeUndefined();
    expect(result.events.slice(0, 2).map(item => item.action)).toEqual(['Asset released', 'Asset assigned']);
  });
  it('keeps activity scoped to the expedition visible to the role', async () => {
    await demoResourceRepository.adjust(admin, 'normal', 'ST-110', 1, 5, 'Reconciled arctic tank count');
    const scoped = await demoResourceRepository.list(commander, 'normal', signal());
    expect(scoped.stock.some(item => item.id === 'ST-110')).toBe(false);
    expect(scoped.events.some(item => item.entityId === 'ST-110')).toBe(false);
  });
});
