import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { DemoSession } from '../domain/models';

const session: DemoSession = { id: 'demo-commander', name: 'Aarav Mehta', role: 'commander', expeditionId: 'EXP-2026-27' };
const report = {
  type: 'other' as const, severity: 'medium' as const, summary: 'Unverified field note',
  locationId: null, locationLabel: null, expeditionId: 'EXP-2026-27', teamId: null,
  affectedCount: null, observedAt: '2026-09-29T06:40:00Z', note: 'Location has not been reported.',
};
beforeEach(() => { localStorage.clear(); vi.resetModules(); });

describe('demo incident repository', () => {
  it('orders active incidents by severity, acknowledgement and age', async () => {
    const { demoIncidentRepository } = await import('./incidents');
    const { operationalPriority, isActiveIncident } = await import('../domain/incidents');
    const records = demoIncidentRepository.snapshot().incidents.filter(isActiveIncident).sort(operationalPriority);
    expect(records.slice(0, 2).map(item => item.id)).toEqual(['INC-027', 'INC-026']);
  });
  it('keeps acknowledgement, assignment and action distinct from resolution', async () => {
    const { demoIncidentRepository: repository } = await import('./incidents');
    const acknowledged = repository.acknowledge('INC-027', session, 'normal');
    expect(acknowledged.status).toBe('acknowledged');
    expect(acknowledged.timeline.at(-1)?.kind).toBe('acknowledged');
    const assigned = repository.assign('INC-027', 'Aarav Mehta', session, 'normal');
    expect(assigned.status).toBe('responding');
    const acted = repository.addAction('INC-027', 'Contact attempt recorded via approved channel.', 'Await next report', session, 'normal');
    expect(acted.timeline).toHaveLength(4);
    expect(acted.nextAction).toBe('Await next report');
    expect(acted.delivery).toBe('pending');
    expect(acted.status).toBe('responding');
  });
  it('requires outcome and preserves resolution through closure and reopening', async () => {
    const { demoIncidentRepository: repository } = await import('./incidents');
    expect(() => repository.resolve('INC-030', ' ', session, 'normal')).toThrow('Resolution outcome is required');
    const closed = repository.close('INC-030', 'Final review recorded.', session, 'normal');
    expect(closed.status).toBe('closed');
    expect(() => repository.reopen('INC-030', '', session, 'normal')).toThrow('Reopen reason is required');
    const reopened = repository.reopen('INC-030', 'New observation requires review.', session, 'normal');
    expect(reopened.status).toBe('responding');
    expect(reopened.timeline.map(item => item.kind)).toContain('resolved');
    expect(reopened.timeline.map(item => item.kind)).toContain('closed');
    expect(reopened.timeline.at(-1)?.kind).toBe('reopened');
  });
  it('updates last-known check-in without resolving the incident', async () => {
    const { demoIncidentRepository: repository } = await import('./incidents');
    const before = repository.snapshot().incidents.find(item => item.id === 'INC-027')!;
    const after = repository.laterCheckIn('INC-027', 'Team reported a new observation.', session, 'normal');
    expect(after.lastKnownTeam?.lastCheckIn).not.toBe(before.lastKnownTeam?.lastCheckIn);
    expect(after.status).toBe('reported');
    expect(after.timeline.at(-1)?.kind).toBe('context');
  });
  it('preserves unknown location, stable local ID and failed delivery', async () => {
    const { demoIncidentRepository: repository } = await import('./incidents');
    const { record } = repository.report(report, session, 'failed');
    expect(record.id).toBe('INC-033');
    expect(record.locationId).toBeNull();
    expect(record.locationLabel).toBeNull();
    expect(record.delivery).toBe('failed');
    expect(record.timeline[0]?.text).toBe(report.note);
    repository.retryLocal(record.id);
    expect(repository.snapshot().incidents.find(item => item.id === record.id)?.delivery).toBe('pending');
  });
  it('links a repeated team report to the retained master record', async () => {
    const { demoIncidentRepository: repository } = await import('./incidents');
    const result = repository.report({ ...report, type: 'overdue_team', teamId: 'delta' }, session, 'normal');
    expect(result.duplicate).toBe(true);
    expect(result.record.id).toBe('INC-027');
    expect(result.record.timeline.at(-1)?.kind).toBe('duplicate');
    expect(repository.snapshot().nextId).toBe(33);
  });
  it('alert acknowledgement leaves the source incident unresolved', async () => {
    const { demoIncidentRepository: repository } = await import('./incidents');
    repository.acknowledgeAlert('ALT-014', session);
    expect(repository.snapshot().alerts.find(item => item.id === 'ALT-014')?.acknowledgedBy).toBe(session.name);
    expect(repository.snapshot().incidents.find(item => item.id === 'INC-027')?.status).toBe('reported');
  });
  it('clears an incident source alert only after resolution and restores it on reopen', async () => {
    const { demoIncidentRepository: repository } = await import('./incidents');
    repository.resolve('INC-026', 'Fixture outcome recorded with evidence.', session, 'normal');
    expect(repository.snapshot().alerts.find(item => item.id === 'ALT-026')?.clearedAt).toBeTruthy();
    repository.reopen('INC-026', 'New evidence requires response.', session, 'normal');
    expect(repository.snapshot().alerts.find(item => item.id === 'ALT-026')?.clearedAt).toBeNull();
  });
  it('lets a field role report in scope while protecting response actions and other expeditions', async () => {
    const { demoIncidentRepository: repository } = await import('./incidents');
    const field = { ...session, id: 'demo-field', role: 'field' as const };
    expect(() => repository.report({ ...report, expeditionId: 'EXP-ARC-26' }, field, 'normal')).toThrow('outside your demo reporting scope');
    expect(repository.report(report, field, 'normal').record.status).toBe('reported');
    expect(() => repository.acknowledge('INC-027', field, 'normal')).toThrow('cannot manage');
  });
});
