import { calculateImpact, effectiveVerification, expectedUnblock, milestoneImpact, operationReadiness, selectOperations, topologicalOrder, validateDependency, DependencyValidationError } from './dependencies';
import { missionFixtures } from '../data/mission-fixtures';
import type { DependencyInput, MissionQuery, MissionSnapshot, VerificationState } from './missions';

const copy = () => structuredClone(missionFixtures);
const input = (from: string, to: string): DependencyInput => ({ from, to, condition: 'Prerequisite must be complete with evidence.', owner: 'Mira Anand', teamId: 'alpha', severity: 'warning', expectedResolution: null });
function edgeState(snapshot: MissionSnapshot, id: string, state: VerificationState) { snapshot.edges.find(edge => edge.id === id)!.state = state; }

describe('Deterministic dependency DAG', () => {
  it('accepts an acyclic fixture and a valid new edge', () => {
    expect(topologicalOrder(missionFixtures.nodes, missionFixtures.edges)).toHaveLength(missionFixtures.nodes.length);
    expect(() => validateDependency(missionFixtures, input('ST-107', 'OP-407'))).not.toThrow();
  });
  it('rejects a direct cycle with the actual node path', () => {
    try { validateDependency(missionFixtures, input('OP-402', 'OP-402')); throw Error('accepted'); }
    catch (cause) { expect(cause).toBeInstanceOf(DependencyValidationError); expect((cause as DependencyValidationError).cycle).toEqual(['OP-402', 'OP-402']); }
  });
  it('rejects an indirect cycle and leaves the graph unchanged', () => {
    const snapshot = copy(); const before = JSON.stringify(snapshot.edges);
    expect(() => validateDependency(snapshot, input('OP-403', 'OP-402'))).toThrow('Field sampling → Sampling preparation → Field sampling');
    expect(JSON.stringify(snapshot.edges)).toBe(before);
  });
  it('validates edits against the graph without the old edge', () => {
    const snapshot = copy();
    expect(() => validateDependency(snapshot, input('OP-402', 'OP-403'), 'DEP-03')).not.toThrow();
    expect(() => validateDependency(snapshot, input('OP-402', 'OP-403'))).toThrow('already linked');
  });
  it('rejects missing and cross-expedition nodes', () => {
    expect(() => validateDependency(missionFixtures, input('missing', 'OP-402'))).toThrow('existing prerequisite');
    expect(() => validateDependency(missionFixtures, input('OP-ARC', 'OP-402'))).toThrow('same expedition');
  });
  it('detects corrupt imported cycles and dangling references before traversal', () => {
    const snapshot = copy(); snapshot.edges.push({ ...snapshot.edges[0]!, id: 'cycle', from: 'OP-403', to: 'OP-402' });
    expect(() => calculateImpact(snapshot, 'CG-047')).toThrow('contains a cycle');
    snapshot.edges.at(-1)!.to = 'missing';
    expect(() => topologicalOrder(snapshot.nodes, snapshot.edges)).toThrow('missing entity');
  });
  it('deduplicates a shared milestone and preserves both complete contributing paths', () => {
    const impact = calculateImpact(missionFixtures, 'CG-047');
    const milestones = impact.affected.filter(item => item.node.id === 'ML-SAMPLING');
    expect(milestones).toHaveLength(1); expect(milestones[0]!.paths).toHaveLength(2);
    expect(milestones[0]!.paths.map(path => path.nodeIds)).toEqual([
      ['CG-047', 'AS-014', 'OP-402', 'OP-403', 'ML-SAMPLING'],
      ['CG-047', 'AS-014', 'OP-402', 'ML-SAMPLING'],
    ]);
    const team = impact.affected.find(item => item.node.id === 'ACT-ALPHA')!;
    expect(team.paths[0]!.nodeIds).toEqual(['CG-047', 'AS-014', 'OP-402', 'OP-403', 'ML-SAMPLING', 'OBJ-CLIMATE', 'ACT-ALPHA']);
  });
});

describe('Execution, verification and readiness', () => {
  it('keeps Unknown distinct from Satisfied', () => {
    expect(operationReadiness('OP-405', missionFixtures).state).toBe('unknown');
    expect(effectiveVerification(missionFixtures.edges.find(edge => edge.id === 'DEP-11')!, missionFixtures)).toBe('unknown');
  });
  it('keeps active Waived distinct and requires Attention rather than Ready', () => {
    const result = operationReadiness('OP-406', missionFixtures);
    expect(result.state).toBe('attention'); expect(result.waived).toHaveLength(1);
    expect(effectiveVerification(result.waived[0]!, missionFixtures)).toBe('waived');
  });
  it('restores the original unmet condition at waiver expiry', () => {
    expect(operationReadiness('OP-415', missionFixtures).state).toBe('blocked');
    expect(missionFixtures.edges.find(edge => edge.id === 'DEP-22')!.state).toBe('waived');
  });
  it('excludes No longer applicable without calling it Satisfied', () => {
    expect(operationReadiness('OP-408', missionFixtures).state).toBe('ready');
    expect(effectiveVerification(missionFixtures.edges.find(edge => edge.id === 'DEP-15')!, missionFixtures)).toBe('not_applicable');
  });
  it('recalculates readiness deterministically without starting or assigning', () => {
    const snapshot = copy(); const operation = structuredClone(snapshot.operations.find(item => item.id === 'OP-402')!);
    expect(operationReadiness(operation.id, snapshot).state).toBe('blocked');
    edgeState(snapshot, 'DEP-02', 'satisfied');
    expect(operationReadiness(operation.id, snapshot).state).toBe('ready');
    expect(snapshot.operations.find(item => item.id === operation.id)).toEqual(operation);
    expect(operationReadiness(operation.id, snapshot)).toEqual(operationReadiness(operation.id, snapshot));
  });
  it('never rolls Completed execution backward after a prerequisite degrades', () => {
    expect(missionFixtures.operations.find(item => item.id === 'OP-410')!.execution).toBe('completed');
    expect(operationReadiness('OP-410', missionFixtures).state).toBe('blocked');
    expect(missionFixtures.operations.find(item => item.id === 'OP-410')!.completedAt).toBe('2026-09-28T15:00:00Z');
  });
  it('does not confirm stale Satisfied observations, and retains a stale prior blocker', () => {
    expect(operationReadiness('OP-414', missionFixtures).state).toBe('unknown');
    expect(operationReadiness('OP-410', missionFixtures).state).toBe('blocked');
  });
  it('conflict and failed evidence remain Unknown even if local state says Satisfied', () => {
    const snapshot = copy(); const edge = snapshot.edges.find(item => item.id === 'DEP-20')!;
    edge.state = 'satisfied'; expect(effectiveVerification(edge, snapshot)).toBe('unknown');
    edge.conflict = null; edge.sync = 'failed'; expect(effectiveVerification(edge, snapshot)).toBe('unknown');
  });
  it('does not call an uncompleted operation a satisfied prerequisite', () => {
    expect(operationReadiness('OP-403', missionFixtures).state).toBe('blocked');
    expect(missionFixtures.edges.find(edge => edge.id === 'DEP-03')!.state).toBe('satisfied');
  });
});

describe('Explainable dates and workboard', () => {
  it('preserves the baseline and calculates the latest shared path with supplied durations', () => {
    const before = JSON.stringify(missionFixtures);
    const milestone = calculateImpact(missionFixtures, 'CG-047').affected.find(item => item.node.id === 'ML-SAMPLING')!;
    expect(milestone.plannedDate).toBe('2026-10-01T09:00:00Z');
    expect(milestone.impactedDate).toBe('2026-10-02T07:00:00.000Z');
    expect(milestone.paths.every(path => path.reason.includes('continuous UTC'))).toBe(true);
    expect(JSON.stringify(missionFixtures)).toBe(before);
  });
  it('never invents a precise date without duration, calendar, resolution or current evidence', () => {
    const snapshot = copy();
    expect(calculateImpact(snapshot, 'AS-024').affected.find(item => item.node.id === 'ML-RADAR')!.impactedDate).toBeNull();
    snapshot.nodes.find(node => node.id === 'AS-014')!.schedule!.durationHours = null;
    expect(calculateImpact(snapshot, 'CG-047').affected.find(item => item.node.id === 'ML-SAMPLING')!.impactedDate).toBeNull();
    expect(expectedUnblock('OP-405', snapshot)).toBeNull();
  });
  it('an unknown contributing blocker prevents a false precise whole-milestone estimate', () => {
    const snapshot = copy(); snapshot.edges.push({ ...snapshot.edges.find(edge => edge.id === 'DEP-11')!, id: 'weather-review', to: 'ML-SAMPLING' });
    expect(milestoneImpact(snapshot, 'ML-SAMPLING')!.impactedDate).toBeNull();
    expect(calculateImpact(snapshot, 'CG-047').affected.find(item => item.node.id === 'ML-SAMPLING')!.impactedDate).not.toBeNull();
  });
  it('supports linked-entity search and stable sorting', () => {
    const query: MissionQuery = { expedition: 'all', location: 'all', q: 'CG-047', view: 'all', mission: '', execution: '', readiness: '', priority: '', owner: '', team: '', milestone: '', freshness: '', sync: '', verification: '', sort: 'due' };
    const selected = selectOperations(missionFixtures, query, null);
    expect(selected.map(item => item.id)).toEqual(['OP-401', 'OP-402']);
    expect(selectOperations(missionFixtures, query, null)).toEqual(selected);
    query.q = ''; query.verification = 'waived'; expect(selectOperations(missionFixtures, query, null).map(item => item.id)).toEqual(['OP-406']);
  });
});
