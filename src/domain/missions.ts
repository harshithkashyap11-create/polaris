import type { DemoSession } from './models';
import type { Freshness } from './personnel';
import type { DemoScenario, OperationalStatus, Scope } from './operations';

export const verificationLabels = { not_satisfied: 'Not satisfied', satisfied: 'Satisfied', unknown: 'Unknown', waived: 'Waived', not_applicable: 'No longer applicable' } as const;
export type VerificationState = keyof typeof verificationLabels;
export const executionLabels = { planned: 'Planned', not_started: 'Not started', in_progress: 'In progress', completed: 'Completed', paused: 'Paused', cancelled: 'Cancelled' } as const;
export type ExecutionState = keyof typeof executionLabels;
export type ReadinessState = 'ready' | 'blocked' | 'unknown' | 'attention';
export type MissionDelivery = 'fixture' | 'pending' | 'conflict' | 'failed';
export type NodeKind = 'cargo' | 'asset' | 'resource' | 'personnel' | 'team' | 'operation' | 'external' | 'milestone' | 'objective' | 'team_activity';
export const nodeKindLabels: Record<NodeKind, string> = { cargo: 'Cargo', asset: 'Asset condition', resource: 'Resource', personnel: 'Personnel', team: 'Team availability', operation: 'Operation', external: 'External observation', milestone: 'Milestone', objective: 'Mission objective', team_activity: 'Team activity' };
export type Schedule = { plannedStart: string; plannedFinish: string; durationHours: number | null; calendar: 'continuous_utc' | 'unknown' };
export type DependencyNode = {
  id: string; label: string; kind: NodeKind; expeditionId: string; locationId: string; owner: string;
  state: string; updatedAt: string | null; freshness: Freshness; source: string; href?: string;
  schedule?: Schedule; validUntil?: string;
};
export type DependencyWaiver = { actor: string; reason: string; scope: string; at: string; expiresAt: string | null; previousState: VerificationState };
export type DependencyEdge = {
  id: string; from: string; to: string; condition: string; owner: string; teamId: string;
  severity: 'critical' | 'warning' | 'informational'; state: VerificationState; evidence: string;
  observedAt: string | null; source: string; freshness: Freshness; expectedResolution: string | null;
  waivable: boolean; nonWaivableReason: string | null; waiver: DependencyWaiver | null;
  sync: MissionDelivery; conflict: { local: VerificationState; remote: VerificationState } | null;
  lagHours: number | null; version: number;
  validUntil?: string | null;
};
export type Mission = { id: string; name: string; objective: string; expeditionId: string; locationId: string; owner: string; teamId: string; milestoneIds: string[] };
export type MissionOperation = {
  id: string; name: string; missionId: string; expeditionId: string; locationId: string;
  owner: string; ownerId: string | null; teamId: string; execution: ExecutionState;
  priority: 'critical' | 'high' | 'normal'; plannedStart: string; plannedDue: string;
  actualStart: string | null; completedAt: string | null; progressEvidence: string;
  linkedNodeIds: string[]; milestoneIds: string[]; updatedAt: string; freshness: Freshness;
  sync: MissionDelivery; version: number;
};
export type MissionEvent = { id: string; entityId: string; expeditionId: string; at: string; actor: string; title: string; detail: string; local: boolean };
export type MissionSnapshot = { capturedAt: string; missions: Mission[]; operations: MissionOperation[]; nodes: DependencyNode[]; edges: DependencyEdge[]; events: MissionEvent[] };
export type DependencyInput = Pick<DependencyEdge, 'from' | 'to' | 'condition' | 'owner' | 'teamId' | 'expectedResolution' | 'severity'>;
export type VerificationInput = { state: Exclude<VerificationState, 'waived'>; evidence: string; source: string; observedAt: string; expectedResolution: string | null; validUntil?: string | null };
export type WaiverInput = { reason: string; scope: string; expiresAt: string | null };
export type MissionMutationContext = { scenario: DemoScenario; offline: boolean; commandId: string };
export type MissionQuery = Scope & { q: string; view: string; mission: string; execution: string; readiness: string; priority: string; owner: string; team: string; milestone: string; freshness: string; sync: string; verification: string; sort: string };
export type ReadinessResult = { state: ReadinessState; blocking: DependencyEdge[]; uncertain: DependencyEdge[]; waived: DependencyEdge[]; prerequisites: DependencyEdge[]; explanation: string };
export type ImpactPath = { nodeIds: string[]; edgeIds: string[]; impactedDate: string | null; reason: string };
export type ImpactNode = { node: DependencyNode; paths: ImpactPath[]; plannedDate: string | null; impactedDate: string | null; reason: string };
export type ImpactResult = { source: DependencyNode; affected: ImpactNode[]; pathCount: number };

// Capability simulation only. A future API must enforce grants and scope itself.
export function missionCapabilities(session: DemoSession, expeditionId?: string) {
  const scoped = !expeditionId || session.role === 'admin' || session.expeditionId === expeditionId;
  return { read: scoped, dependency: scoped && ['admin', 'commander', 'logistics'].includes(session.role), waiver: scoped && ['admin', 'commander'].includes(session.role), operation: scoped && ['admin', 'commander'].includes(session.role) };
}
export function verificationTone(state: VerificationState): OperationalStatus { return { not_satisfied: 'blocked', satisfied: 'healthy', unknown: 'partial', waived: 'pending', not_applicable: 'informational' }[state] as OperationalStatus; }
export function readinessTone(state: ReadinessState): OperationalStatus { return { ready: 'healthy', blocked: 'blocked', unknown: 'partial', attention: 'warning' }[state] as OperationalStatus; }
export function executionTone(state: ExecutionState): OperationalStatus { return state === 'completed' ? 'complete' : state === 'in_progress' ? 'informational' : state === 'paused' ? 'warning' : 'normal'; }
export function missionLink(params: URLSearchParams, patch: Record<string, string> = {}) {
  const next = new URLSearchParams(params);
  Object.entries(patch).forEach(([key, value]) => value ? next.set(key, value) : next.delete(key));
  return '/app/operations' + (next.size ? '?' + next : '');
}
