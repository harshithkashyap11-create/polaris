import type { DemoSession } from './models';
import type { OperationalStatus } from './operations';

export const lifecycleLabels = { draft: 'Draft', preparing: 'Preparing', active: 'Active', closing: 'Closing', closed: 'Closed', cancelled: 'Cancelled' } as const;
export type ExpeditionLifecycle = keyof typeof lifecycleLabels;
export const expeditionSections = ['Overview', 'Plan & Milestones', 'Team', 'Logistics', 'Resources', 'Operations', 'Safety', 'Activity'] as const;
export const sectionSlugs = ['overview', 'plan', 'team', 'logistics', 'resources', 'operations', 'safety', 'activity'] as const;
export const lifecycleTone: Record<ExpeditionLifecycle, OperationalStatus> = { draft: 'pending', preparing: 'normal', active: 'normal', closing: 'informational', closed: 'complete', cancelled: 'informational' };

export type ExpeditionPlan = {
  code: string; name: string; description: string; startDate: string; endDate: string;
  primaryLocation: string; destinations: string[]; transport: string; lead: string;
  teamPlan: string; cargoPlan: string; resourcePlan: string; milestonePlan: string;
  milestones: { id: string; title: string; date: string; owner: string }[];
};
export const blankPlan: ExpeditionPlan = { code: '', name: '', description: '', startDate: '', endDate: '', primaryLocation: '', destinations: [], transport: '', lead: '', teamPlan: '', cargoPlan: '', resourcePlan: '', milestonePlan: '', milestones: [] };
export type ExpeditionSummary = {
  id: string; name: string; lifecycle: ExpeditionLifecycle; phase: string; health: OperationalStatus;
  primaryLocation: string; destinationNames: string[]; destinationIds: string[]; lead: string;
  startDate: string; endDate: string; personnel: number | null; cargoStatus: OperationalStatus;
  resourceStatus: OperationalStatus; blockers: number; criticalExceptions: number;
  nextMilestone: string; updatedAt: string; lastSync: string; sync: OperationalStatus;
  archived: boolean; version: number; localOnly?: boolean;
};
export type ReadinessItem = { id: string; name: string; status: OperationalStatus; detail: string; owner: string; section: string };
export type ExpeditionBlocker = { id: string; title: string; severity: OperationalStatus; source: string; owner: string; since: string; status: OperationalStatus; action: string; milestone: string; link: string };
export type ExpeditionMilestone = { id: string; date: string; title: string; type: string; status: OperationalStatus; owner: string; dependency: string; timing: 'past' | 'current' | 'future' };
export type TeamSummary = { id: string; name: string; roles: string; assigned: number; confirmed: number; reported: number; overdue: number; status: OperationalStatus; location: string };
export type ExpeditionActivity = { id: string; at: string; actor: string; type: 'planning' | 'lifecycle' | 'logistics' | 'safety' | 'sync'; title: string; detail: string; status: OperationalStatus; entity: string };
export type ExpeditionDetail = ExpeditionSummary & {
  plan: ExpeditionPlan; readiness: ReadinessItem[]; blockersList: ExpeditionBlocker[];
  milestones: ExpeditionMilestone[]; teams: TeamSummary[]; activity: ExpeditionActivity[];
  logistics: { total: number | null; ready: number | null; inTransit: number | null; delayed: number | null; sensitive: number | null; note: string };
  resources: { id: string; name: string; allocation: string; status: OperationalStatus; detail: string; owner: string }[];
};
export type PlanningOptions = { locations: { id: string; name: string; type: string }[]; leads: string[] };

// Demo capabilities follow Phase 10. The eventual server supplies grants and transitions.
export function expeditionCapabilities(session: DemoSession, expedition?: ExpeditionSummary) {
  const scoped = session.role === 'admin' || expedition?.id === session.expeditionId;
  const edit = scoped && (session.role === 'admin' || session.role === 'commander') && !expedition?.archived && expedition?.lifecycle !== 'closed' && expedition?.lifecycle !== 'cancelled';
  return { read: scoped, create: session.role === 'admin', edit, lifecycle: edit, archive: scoped && session.role === 'admin', export: scoped && (session.role === 'admin' || session.role === 'commander') };
}
export function planErrors(plan: ExpeditionPlan, complete = true): Partial<Record<keyof ExpeditionPlan, string>> {
  const errors: Partial<Record<keyof ExpeditionPlan, string>> = {};
  if (!plan.name.trim()) errors.name = 'Enter an expedition name.';
  if (plan.name.length > 100) errors.name = 'Use 100 characters or fewer.';
  if (complete && !plan.code.trim()) errors.code = 'Enter a unique expedition code.';
  if (plan.code && !/^[A-Z0-9][A-Z0-9-]{2,39}$/.test(plan.code)) errors.code = 'Use 3–40 uppercase letters, numbers or hyphens.';
  if (complete && !plan.description.trim()) errors.description = 'Describe the mission objective.';
  if (complete && !plan.startDate) errors.startDate = 'Choose a start date.';
  if (complete && !plan.endDate) errors.endDate = 'Choose an end date.';
  for (const key of ['startDate', 'endDate'] as const) {
    if (plan[key] && (!/^\d{4}-\d{2}-\d{2}$/.test(plan[key]) || Number.isNaN(Date.parse(plan[key])) || new Date(plan[key]).toISOString().slice(0, 10) !== plan[key])) errors[key] = 'Choose a valid calendar date.';
  }
  if (plan.startDate && plan.endDate && plan.endDate < plan.startDate) errors.endDate = 'End date must be on or after the start date.';
  if (complete && !plan.primaryLocation) errors.primaryLocation = 'Select a primary station or base.';
  if (complete && !plan.lead) errors.lead = 'Select an operational lead.';
  if (plan.milestones.some(item => !item.title.trim() || !item.owner || !/^\d{4}-\d{2}-\d{2}$/.test(item.date) || Number.isNaN(Date.parse(item.date)) || new Date(item.date).toISOString().slice(0, 10) !== item.date || plan.startDate && item.date < plan.startDate || plan.endDate && item.date > plan.endDate)) errors.milestones = 'Review milestone titles, owners and dates within the expedition date range.';
  return errors;
}
export function operationalDate(value: string, time = false) {
  if (!value) return 'Not planned';
  return new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', day: '2-digit', month: 'short', year: 'numeric', ...(time ? { hour: '2-digit', minute: '2-digit' } : {}) }).format(new Date(value)) + (time ? ' UTC' : '');
}
export function expeditionLink(id: string, section = 'overview') { return '/app/expeditions/' + encodeURIComponent(id) + '/' + section; }
export function scopedModule(id: string, expedition: string, section?: string) {
  const params = new URLSearchParams({ expedition });
  if (section) params.set('section', section);
  return '/app/module/' + id + '?' + params;
}
