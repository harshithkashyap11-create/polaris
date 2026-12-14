import type { DependencyEdge, DependencyInput, DependencyNode, ImpactNode, ImpactPath, ImpactResult, MissionOperation, MissionQuery, MissionSnapshot, ReadinessResult, VerificationState } from './missions';

export class DependencyValidationError extends Error {
  constructor(message: string, public readonly cycle: string[] = []) { super(message); this.name = 'DependencyValidationError'; }
}

export function findPath(edges: DependencyEdge[], start: string, end: string): string[] | null {
  const queue = [[start]];
  const visited = new Set<string>();
  while (queue.length) {
    const path = queue.shift()!;
    const node = path[path.length - 1]!;
    if (node === end) return path;
    if (visited.has(node)) continue;
    visited.add(node);
    edges.filter(edge => edge.from === node).sort((a, b) => a.id.localeCompare(b.id)).forEach(edge => queue.push([...path, edge.to]));
  }
  return null;
}

export function validateDependency(snapshot: Pick<MissionSnapshot, 'nodes' | 'edges'>, input: DependencyInput, editingId?: string) {
  const from = snapshot.nodes.find(node => node.id === input.from);
  const to = snapshot.nodes.find(node => node.id === input.to);
  if (!from || !to) throw new DependencyValidationError('Choose an existing prerequisite and blocked operation.');
  if (to.kind !== 'operation') throw new DependencyValidationError('New dependencies must block an operation.');
  if (from.expeditionId !== to.expeditionId) throw new DependencyValidationError('Choose a prerequisite in the same expedition. Cross-expedition rules require an explicit future contract.');
  if (!input.condition.trim() || input.condition.length > 500) throw new DependencyValidationError('Enter an explicit condition using 1–500 characters.');
  if (!input.owner.trim() || input.owner.length > 100) throw new DependencyValidationError('Name the responsible owner using 1–100 characters.');
  if (input.expectedResolution && !Number.isFinite(Date.parse(input.expectedResolution))) throw new DependencyValidationError('Choose a valid expected resolution time, or leave it unknown.');
  const edges = snapshot.edges.filter(edge => edge.id !== editingId);
  const reverse = findPath(edges, input.to, input.from);
  if (reverse) {
    const cycle = [input.from, ...reverse];
    throw new DependencyValidationError('This dependency creates a cycle: ' + cycle.map(id => snapshot.nodes.find(node => node.id === id)?.label ?? id).join(' → '), cycle);
  }
  if (edges.some(edge => edge.from === input.from && edge.to === input.to)) throw new DependencyValidationError('This prerequisite is already linked. Edit the existing dependency instead.');
}

export function topologicalOrder(nodes: DependencyNode[], edges: DependencyEdge[]): string[] {
  const degree = new Map(nodes.map(node => [node.id, 0]));
  if (degree.size !== nodes.length) throw new DependencyValidationError('Dependency node IDs must be unique.');
  for (const edge of edges) {
    if (!degree.has(edge.from) || !degree.has(edge.to)) throw new DependencyValidationError('A dependency references a missing entity.');
    degree.set(edge.to, degree.get(edge.to)! + 1);
  }
  const ready = nodes.filter(node => degree.get(node.id) === 0).map(node => node.id).sort();
  const order: string[] = [];
  while (ready.length) {
    const id = ready.shift()!; order.push(id);
    for (const edge of edges.filter(edge => edge.from === id)) {
      degree.set(edge.to, degree.get(edge.to)! - 1);
      if (degree.get(edge.to) === 0) { ready.push(edge.to); ready.sort(); }
    }
  }
  if (order.length !== nodes.length) throw new DependencyValidationError('The dependency graph contains a cycle. Restore a valid snapshot.');
  return order;
}

export function effectiveVerification(edge: DependencyEdge, snapshot: MissionSnapshot, asOf = snapshot.capturedAt): VerificationState {
  if (edge.sync === 'conflict' || edge.sync === 'failed' || edge.conflict) return 'unknown';
  if (edge.state === 'not_applicable') return 'not_applicable';
  if (edge.state === 'waived') {
    if (!edge.waivable || !edge.waiver) return 'unknown';
    if (edge.waiver.expiresAt && Date.parse(edge.waiver.expiresAt) <= Date.parse(asOf)) return edge.waiver.previousState === 'waived' ? 'unknown' : edge.waiver.previousState;
    return 'waived';
  }
  const node = snapshot.nodes.find(item => item.id === edge.from);
  if (!node) return 'unknown';
  // Retain a serious prior blocker when evidence ages; aging is never recovery.
  if (edge.state === 'not_satisfied') return 'not_satisfied';
  const localObservation = edge.version > 1 && edge.sync === 'pending' && edge.freshness === 'current' && !!edge.observedAt;
  const validity = edge.validUntil ?? node.validUntil;
  if (edge.freshness !== 'current' || !edge.observedAt || !localObservation && (node.freshness !== 'current' || !node.updatedAt) || validity && Date.parse(validity) <= Date.parse(asOf) || node.kind === 'external' && edge.state === 'satisfied' && !validity) return 'unknown';
  if (node.kind === 'operation' && edge.state === 'satisfied' && snapshot.operations.find(operation => operation.id === node.id)?.execution !== 'completed') return 'not_satisfied';
  return edge.state;
}

export function operationReadiness(operationId: string, snapshot: MissionSnapshot): ReadinessResult {
  const prerequisites = snapshot.edges.filter(edge => edge.to === operationId);
  const blocking = prerequisites.filter(edge => effectiveVerification(edge, snapshot) === 'not_satisfied');
  const uncertain = prerequisites.filter(edge => effectiveVerification(edge, snapshot) === 'unknown');
  const waived = prerequisites.filter(edge => effectiveVerification(edge, snapshot) === 'waived');
  const operation = snapshot.operations.find(item => item.id === operationId);
  const uncertainOperation = !operation || operation.freshness !== 'current' || ['conflict', 'failed'].includes(operation.sync);
  const state = blocking.length ? 'blocked' : uncertain.length || uncertainOperation ? 'unknown' : waived.length ? 'attention' : 'ready';
  const explanation = state === 'blocked' ? `${blocking.length} prerequisite${blocking.length === 1 ? '' : 's'} not satisfied${uncertain.length ? `; ${uncertain.length} also require verification` : ''}.` : state === 'unknown' ? 'Readiness cannot be confirmed from missing, stale or conflicting evidence.' : state === 'attention' ? 'Required work has an active waiver. Review its scope and expiry before proceeding.' : prerequisites.length ? 'All applicable prerequisites verified; execution remains operator-controlled.' : 'No prerequisites recorded; execution remains operator-controlled.';
  return { state, blocking, uncertain, waived, prerequisites, explanation };
}

function pathDate(snapshot: MissionSnapshot, ids: string[], edgeIds: string[]): Pick<ImpactPath, 'impactedDate' | 'reason'> {
  let finish: string | null = null;
  for (let index = 0; index < edgeIds.length; index++) {
    const edge = snapshot.edges.find(item => item.id === edgeIds[index])!;
    const target = snapshot.nodes.find(item => item.id === ids[index + 1])!;
    const state = effectiveVerification(edge, snapshot);
    if (state === 'unknown' || edge.freshness !== 'current') return { impactedDate: null, reason: `Resolution date unknown: ${edge.id} has unverified evidence.` };
    if (state === 'waived' || state === 'not_applicable') return { impactedDate: null, reason: `No date is inferred through ${verificationText(state)} (${edge.id}).` };
    if (index === 0) finish = state === 'satisfied' ? edge.expectedResolution ?? edge.observedAt : edge.expectedResolution;
    else if (state === 'not_satisfied') {
      if (!edge.expectedResolution) return { impactedDate: null, reason: `Resolution date unknown: ${edge.id} has no expected resolution.` };
      finish = finish && finish > edge.expectedResolution ? finish : edge.expectedResolution;
    }
    const schedule = target.schedule;
    if (!finish || !schedule || schedule.calendar !== 'continuous_utc' || schedule.durationHours === null || edge.lagHours === null || !Number.isFinite(Date.parse(finish)) || !Number.isFinite(Date.parse(schedule.plannedStart)) || !Number.isFinite(Date.parse(schedule.plannedFinish)) || schedule.durationHours < 0 || edge.lagHours < 0) return { impactedDate: null, reason: `Resolution date unknown: duration, calendar or resolution is missing for ${target.label}.` };
    const start = Math.max(Date.parse(finish) + edge.lagHours * 3600000, Date.parse(schedule.plannedStart));
    finish = new Date(Math.max(start + schedule.durationHours * 3600000, Date.parse(schedule.plannedFinish))).toISOString();
  }
  return { impactedDate: finish, reason: 'Calculated using recorded resolution, finish-to-start rules, supplied durations and the continuous UTC demo calendar. Baseline preserved.' };
}
function verificationText(state: VerificationState) { return state === 'waived' ? 'an active waiver' : 'a no-longer-applicable rule'; }

export function calculateImpact(snapshot: MissionSnapshot, sourceId: string): ImpactResult {
  topologicalOrder(snapshot.nodes, snapshot.edges);
  const source = snapshot.nodes.find(node => node.id === sourceId);
  if (!source) throw new DependencyValidationError('The impact source is not available in this snapshot.');
  const affected = new Map<string, ImpactNode>();
  const visit = (ids: string[], edgeIds: string[]) => {
    for (const edge of snapshot.edges.filter(edge => edge.from === ids[ids.length - 1]).sort((a, b) => a.id.localeCompare(b.id))) {
      if (effectiveVerification(edge, snapshot) === 'not_applicable') continue;
      const node = snapshot.nodes.find(item => item.id === edge.to)!;
      const nodeIds = [...ids, node.id]; const nextEdges = [...edgeIds, edge.id];
      const path = { nodeIds, edgeIds: nextEdges, ...pathDate(snapshot, nodeIds, nextEdges) };
      const existing = affected.get(node.id);
      if (existing) {
        existing.paths.push(path);
        existing.impactedDate = existing.impactedDate && path.impactedDate ? [existing.impactedDate, path.impactedDate].sort().at(-1)! : null;
        if (!path.impactedDate) existing.reason = path.reason;
      } else affected.set(node.id, { node, paths: [path], plannedDate: node.schedule?.plannedFinish ?? null, impactedDate: path.impactedDate, reason: path.reason });
      visit(nodeIds, nextEdges);
    }
  };
  visit([sourceId], []);
  return { source, affected: [...affected.values()], pathCount: [...affected.values()].filter(item => !snapshot.edges.some(edge => edge.from === item.node.id)).reduce((sum, item) => sum + item.paths.length, 0) };
}

// Complete milestone assessment combines *all* contributing blocker sources.
export function milestoneImpact(snapshot: MissionSnapshot, milestoneId: string): ImpactNode | null {
  const sources = [...new Set(snapshot.edges.filter(edge => ['not_satisfied', 'unknown'].includes(effectiveVerification(edge, snapshot))).map(edge => edge.from))];
  const paths = new Map<string, ImpactPath>();
  for (const source of sources) {
    const impact = calculateImpact(snapshot, source).affected.find(item => item.node.id === milestoneId);
    impact?.paths.forEach(path => paths.set(path.edgeIds.join(':'), path));
  }
  const node = snapshot.nodes.find(item => item.id === milestoneId);
  if (!node || !paths.size) return null;
  const values = [...paths.values()];
  const known = values.every(path => path.impactedDate);
  return { node, paths: values, plannedDate: node.schedule?.plannedFinish ?? null, impactedDate: known ? values.map(path => path.impactedDate!).sort().at(-1)! : null, reason: known ? 'Latest of all contributing paths using the supplied demo calendar.' : values.find(path => !path.impactedDate)!.reason };
}

export function expectedUnblock(operationId: string, snapshot: MissionSnapshot): string | null {
  const readiness = operationReadiness(operationId, snapshot);
  if (readiness.uncertain.length) return null;
  const dates = readiness.blocking.map(edge => edge.expectedResolution);
  return dates.length && dates.every(Boolean) ? (dates as string[]).sort().at(-1)! : null;
}

export function selectOperations(snapshot: MissionSnapshot, query: MissionQuery, selfId: string | null): MissionOperation[] {
  const readiness = new Map(snapshot.operations.map(item => [item.id, operationReadiness(item.id, snapshot)]));
  const dueSoon = (item: MissionOperation) => !['completed', 'cancelled'].includes(item.execution) && Date.parse(item.plannedDue) <= Date.parse(snapshot.capturedAt) + 48 * 3600000;
  const priority = { critical: 0, high: 1, normal: 2 };
  const records = snapshot.operations.filter(item => {
    const ready = readiness.get(item.id)!;
    const mission = snapshot.missions.find(mission => mission.id === item.missionId);
    const linked = snapshot.nodes.filter(node => [...item.linkedNodeIds, ...item.milestoneIds].includes(node.id));
    const terms = [item.id, item.name, item.owner, item.teamId, item.locationId, item.expeditionId, mission?.name, mission?.objective, ...linked.map(node => node.label + ' ' + node.id)].join(' ').toLowerCase();
    const view = query.view === 'my' ? item.ownerId === selfId : query.view === 'due' ? dueSoon(item) : ['ready', 'blocked', 'unknown', 'attention'].includes(query.view) ? ready.state === query.view : ['in_progress', 'completed'].includes(query.view) ? item.execution === query.view : query.view === 'pending' ? item.sync === 'pending' || ready.prerequisites.some(edge => edge.sync === 'pending') : query.view === 'stale' ? item.freshness !== 'current' || ready.prerequisites.some(edge => edge.freshness !== 'current') : true;
    return view && terms.includes(query.q.trim().toLowerCase()) && (query.expedition === 'all' || item.expeditionId === query.expedition) && (query.location === 'all' || item.locationId === query.location) && (!query.mission || item.missionId === query.mission) && (!query.execution || item.execution === query.execution) && (!query.readiness || ready.state === query.readiness) && (!query.priority || item.priority === query.priority) && (!query.owner || item.owner === query.owner) && (!query.team || item.teamId === query.team) && (!query.milestone || item.milestoneIds.includes(query.milestone)) && (!query.freshness || item.freshness === query.freshness || ready.prerequisites.some(edge => edge.freshness === query.freshness)) && (!query.sync || item.sync === query.sync || ready.prerequisites.some(edge => edge.sync === query.sync)) && (!query.verification || ready.prerequisites.some(edge => effectiveVerification(edge, snapshot) === query.verification));
  });
  return records.sort((a, b) => {
    const nearest = (item: MissionOperation) => snapshot.nodes.filter(node => item.milestoneIds.includes(node.id)).map(node => node.schedule?.plannedFinish ?? '9999').sort()[0] ?? '9999';
    const oldest = (item: MissionOperation) => readiness.get(item.id)!.prerequisites.map(edge => edge.observedAt ?? '').concat(item.updatedAt).sort()[0]!;
    const order = query.sort === 'due' ? a.plannedDue.localeCompare(b.plannedDue) : query.sort === 'blockers' ? readiness.get(b.id)!.blocking.length - readiness.get(a.id)!.blocking.length : query.sort === 'milestone' ? nearest(a).localeCompare(nearest(b)) : query.sort === 'oldest' ? oldest(a).localeCompare(oldest(b)) : query.sort === 'owner' ? a.owner.localeCompare(b.owner) : query.sort === 'execution' ? a.execution.localeCompare(b.execution) : priority[a.priority] - priority[b.priority];
    return order || a.plannedDue.localeCompare(b.plannedDue) || a.id.localeCompare(b.id);
  });
}
