import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { DemoSession } from '../domain/models';
import type { AssignmentInput, CheckInInput, PersonnelQuery } from '../domain/personnel';
import { demoPersonnelRepository as repository, personnelStoreKey } from './personnel';

const admin: DemoSession = { id: 'demo-admin', name: 'Demo coordinator', role: 'admin', expeditionId: 'EXP-2026-27' };
const commander: DemoSession = { ...admin, id: 'demo-commander', role: 'commander' };
const field: DemoSession = { ...admin, id: 'demo-field', role: 'field' };
const query: PersonnelQuery = { expedition: 'all', location: 'all', q: '', team: '', role: '', state: '', status: '', sync: '', freshness: '', person: '', from: '', until: '', method: '', sort: 'attention', descending: false, page: 1 };
const signal = () => new AbortController().signal;
const context = { offline: false, scenario: 'normal' as const };
const assignment: AssignmentInput = { expeditionId: 'EXP-2026-27', teamId: 'bharati-support', locationId: 'bharati', roleId: 'medical', duty: 'Station medical coordination', reason: 'Reviewed roster change' };
const report: CheckInInput = { operationId: 'test-stable-operation', windowId: 'DEMO-WIN-3', observedAt: '2026-09-28T09:00:00Z', locationId: 'bharati', note: 'Observed at station' };

beforeEach(() => { localStorage.clear(); vi.restoreAllMocks(); });
describe('Personnel repository', () => {
  it('returns bounded scoped summaries, and matches operational search fields', async () => {
    const all = await repository.list(admin, query, 'normal', signal());
    expect(all.records).toHaveLength(10); expect(all.summary.total).toBe(22); expect(all.total).toBe(22);
    const scoped = await repository.list(commander, { ...query, q: 'atmospheric' }, 'normal', signal());
    expect(scoped.records.map(person => person.id)).toEqual(['DEMO-P-006']);
    expect(scoped.options.expeditions.every(expedition => expedition.id === commander.expeditionId)).toBe(true);
    expect((await repository.list(commander, { ...query, expedition: 'EXP-ARC-26' }, 'normal', signal())).total).toBe(0);
  });
  it('consumes distinct overdue, missed and unknown states without timing policy', async () => {
    const all = await repository.checkIns(admin, query, 'normal', signal());
    expect(all.summary.overdue).toBe(4); expect(all.summary.missed).toBe(2);
    const overdue = await repository.checkIns(admin, { ...query, state: 'overdue' }, 'normal', signal());
    expect(overdue.records.every(window => window.state === 'overdue' && window.overdueMinutes === 40)).toBe(true);
    const unknown = await repository.checkIns(admin, { ...query, state: 'unknown' }, 'normal', signal());
    expect(unknown.records[0]?.expectedAt).toBeNull();
  });
  it('saves an offline observation durably while retaining authoritative state and no receipt', async () => {
    const saved = await repository.record(admin, report, { ...context, offline: true });
    expect(saved.record.delivery).toBe('pending'); expect(saved.record.receivedAt).toBeNull(); expect(saved.record.observedAt).toBe(report.observedAt);
    expect(JSON.parse(localStorage.getItem(personnelStoreKey)!).reports.some((item: { operationId: string }) => item.operationId === report.operationId)).toBe(true);
    const detail = await repository.get(admin, 'DEMO-P-003', 'normal', signal());
    expect(detail.person.checkIn?.state).toBe('expected'); expect(detail.person.pending?.id).toBe(saved.record.id);
    expect(detail.events[0]?.title).toBe('Check-in recorded locally');
  });
  it('deduplicates a reporting window and preserves the original operation on retry', async () => {
    const first = await repository.record(admin, report, context);
    const retry = await repository.record(admin, report, context);
    const repeated = await repository.record(admin, { ...report, operationId: 'second-attempt' }, context);
    expect(retry).toEqual({ record: first.record, duplicate: true }); expect(repeated.record.id).toBe(first.record.id); expect(repeated.duplicate).toBe(true);
    const stored = JSON.parse(localStorage.getItem(personnelStoreKey)!);
    expect(stored.reports.filter((item: { windowId: string }) => item.windowId === report.windowId)).toHaveLength(1);
  });
  it('returns a completed fixture without creating another check-in', async () => {
    const result = await repository.record(admin, { ...report, windowId: 'DEMO-WIN-1' }, context);
    expect(result.duplicate).toBe(true); expect(result.record.delivery).toBe('fixture'); expect(localStorage.getItem(personnelStoreKey)).toBeNull();
  });
  it('sorts the same pending-or-received observation time displayed in the registry', async () => {
    await repository.record(admin, { ...report, observedAt: '2026-09-29T06:39:00Z' }, context);
    const sorted = await repository.list(admin, { ...query, sort: 'last', descending: true }, 'normal', signal());
    expect(sorted.records[0]?.id).toBe('DEMO-P-003');
    expect(sorted.records[0]?.pending?.observedAt).toBe('2026-09-29T06:39:00Z');
  });
  it('enforces on-behalf and self-report capabilities in the service', async () => {
    await expect(repository.record(field, report, context)).rejects.toMatchObject({ code: 'forbidden' });
    const self = await repository.record(field, { ...report, windowId: 'DEMO-WIN-6' }, context);
    expect(self.record.source).toBe('self'); expect(self.record.method).toBe('manual');
    await expect(repository.record(commander, { ...report, windowId: 'DEMO-WIN-19' }, context)).rejects.toMatchObject({ code: 'forbidden' });
    await expect(repository.assign(field, 'DEMO-P-003', 1, assignment, context)).rejects.toMatchObject({ code: 'forbidden' });
  });
  it('validates observation time, location, notes and unknown schedule', async () => {
    await expect(repository.record(admin, { ...report, observedAt: 'invalid' }, context)).rejects.toMatchObject({ code: 'validation' });
    await expect(repository.record(admin, { ...report, observedAt: '2099-01-01T00:00:00Z' }, context)).rejects.toMatchObject({ code: 'validation' });
    await expect(repository.record(admin, { ...report, locationId: 'unknown-base' }, context)).rejects.toMatchObject({ code: 'validation' });
    await expect(repository.record(admin, { ...report, note: 'x'.repeat(1001) }, context)).rejects.toMatchObject({ code: 'validation' });
    await expect(repository.record(admin, { ...report, windowId: 'DEMO-WIN-14' }, context)).rejects.toMatchObject({ code: 'validation' });
  });
  it('preserves history, role separation and audit details on reviewed reassignment', async () => {
    await repository.assign(admin, 'DEMO-P-003', 1, { ...assignment, teamId: 'maitri-support', locationId: 'maitri' }, context);
    const detail = await repository.get(admin, 'DEMO-P-003', 'normal', signal());
    expect(detail.person.assignment?.teamId).toBe('maitri-support'); expect(detail.person.roleId).toBe('medical'); expect(detail.person.status).toBe('active');
    expect(detail.assignments).toHaveLength(2); expect(detail.assignments[1]?.end).not.toBeNull(); expect(detail.history.every(record => record.locationId === 'bharati')).toBe(true);
    expect(detail.person.checkIn).toBeNull(); expect(detail.events[0]?.detail).toContain('Reviewed roster change');
  });
  it('rejects stale versions, incompatible teams and offline assignments', async () => {
    await repository.assign(admin, 'DEMO-P-003', 1, assignment, context);
    await expect(repository.assign(admin, 'DEMO-P-003', 1, assignment, context)).rejects.toMatchObject({ code: 'conflict' });
    await expect(repository.assign(admin, 'DEMO-P-004', 1, { ...assignment, teamId: 'arctic-research' }, context)).rejects.toMatchObject({ code: 'validation' });
    await expect(repository.assign(admin, 'DEMO-P-004', 1, assignment, { ...context, offline: true })).rejects.toMatchObject({ code: 'unavailable' });
  });
  it('does not retarget a pending report by reassigning its person', async () => {
    await repository.record(admin, report, context);
    await expect(repository.assign(admin, 'DEMO-P-003', 1, assignment, context)).rejects.toMatchObject({ code: 'conflict' });
  });
  it('reports storage failure before claiming local success', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new DOMException('Quota exceeded', 'QuotaExceededError'); });
    await expect(repository.record(admin, report, context)).rejects.toMatchObject({ code: 'storage' });
    expect(localStorage.getItem(personnelStoreKey)).toBeNull();
  });
  it('never overwrites unreadable records and hides unauthorized details', async () => {
    localStorage.setItem(personnelStoreKey, '{invalid');
    await expect(repository.record(admin, report, context)).rejects.toMatchObject({ code: 'storage' });
    expect(localStorage.getItem(personnelStoreKey)).toBe('{invalid'); localStorage.clear();
    await expect(repository.get(commander, 'DEMO-P-018', 'normal', signal())).rejects.toMatchObject({ code: 'not_found' });
    await expect(repository.list(admin, query, 'denied', signal())).rejects.toMatchObject({ code: 'forbidden' });
  });
  it('exposes stale, partial, empty and read-error scenarios without healthy substitution', async () => {
    expect((await repository.list(admin, query, 'stale', signal())).records.every(person => person.freshness === 'stale')).toBe(true);
    expect((await repository.list(admin, { ...query, location: 'maitri' }, 'partial', signal())).records.every(person => person.freshness === 'unknown')).toBe(true);
    expect((await repository.list(admin, query, 'empty', signal())).summary.total).toBe(0);
    await expect(repository.list(admin, query, 'error', signal())).rejects.toMatchObject({ code: 'unavailable' });
    await expect(repository.record(admin, report, { ...context, scenario: 'failed' })).rejects.toMatchObject({ code: 'unavailable' });
  });
});
