import { Search, X } from 'lucide-react';
import { Link } from 'react-router';
import type { DependencyEdge, MissionEvent, MissionOperation, MissionSnapshot, VerificationState } from '../../domain/missions';
import { executionLabels, executionTone, missionLink, readinessTone, verificationLabels, verificationTone } from '../../domain/missions';
import { effectiveVerification, operationReadiness } from '../../domain/dependencies';
import { operationalDate } from '../../domain/expeditions';
import { locationName } from '../../domain/resources';
import { personnelTeams } from '../../data/personnel-fixtures';
import { DataState, Status } from '../../shared/operational-ui';
import { useMissionQuery } from './useMissions';

export function VerificationStatus({ state }: { state: VerificationState }) { return <Status status={verificationTone(state)} label={verificationLabels[state]} subtle />; }
export function DeliveryStatus({ sync }: { sync: MissionOperation['sync'] }) { return <Status status={sync === 'fixture' ? 'informational' : sync === 'conflict' ? 'unresolved' : sync} label={sync === 'fixture' ? 'Fixture snapshot' : sync === 'pending' ? 'Saved locally · pending sync' : sync === 'conflict' ? 'Conflict requires review' : 'Demo save failed'} subtle />; }
export function OperationStates({ operation, snapshot }: { operation: MissionOperation; snapshot: MissionSnapshot }) {
  const readiness = operationReadiness(operation.id, snapshot);
  return <div className="mission-state-pair"><span><span className="mission-muted">Execution</span><Status status={executionTone(operation.execution)} label={executionLabels[operation.execution]} subtle /></span><span><span className="mission-muted">Readiness</span><Status status={readinessTone(readiness.state)} label={readiness.state === 'attention' ? 'Attention · waiver' : readiness.state.charAt(0).toUpperCase() + readiness.state.slice(1)} subtle /></span></div>;
}
export function MissionNavigation({ section }: { section: string }) {
  const { params } = useMissionQuery();
  return <nav className="people-context" aria-label="Mission Operations sections">{['Workboard', 'Dependencies', 'Timeline'].map(item => <Link key={item} to={missionLink(params, { section: item, dependency: '', inspect: '' })} aria-current={section === item ? 'page' : undefined}>{item}</Link>)}</nav>;
}
export function MissionSummary({ snapshot, operations }: { snapshot: MissionSnapshot; operations: MissionOperation[] }) {
  const { changeMany } = useMissionQuery();
  const counts: [string, string, number][] = [
    ['ready', 'Ready', operations.filter(item => operationReadiness(item.id, snapshot).state === 'ready').length],
    ['blocked', 'Blocked', operations.filter(item => operationReadiness(item.id, snapshot).state === 'blocked').length],
    ['due', 'Due within 48h', operations.filter(item => !['completed', 'cancelled'].includes(item.execution) && Date.parse(item.plannedDue) <= Date.parse(snapshot.capturedAt) + 48 * 3600000).length],
    ['in_progress', 'In progress', operations.filter(item => item.execution === 'in_progress').length],
    ['completed', 'Completed', operations.filter(item => item.execution === 'completed').length],
    ['unknown', 'Unknown readiness', operations.filter(item => operationReadiness(item.id, snapshot).state === 'unknown').length],
    ['stale', 'Stale evidence', operations.filter(item => item.freshness !== 'current' || snapshot.edges.some(edge => edge.to === item.id && edge.freshness !== 'current')).length],
    ['pending', 'Pending sync', operations.filter(item => item.sync === 'pending' || snapshot.edges.some(edge => edge.to === item.id && edge.sync === 'pending')).length],
  ];
  return <><div className="mission-strip" aria-label="Operations status summary">{counts.map(([view, label, count]) => <button key={view} type="button" onClick={() => changeMany({ view, section: 'Workboard' })}><strong>{count}</strong><span>{label}</span></button>)}</div><p className="mission-caption">Counts overlap. Due times and waiver expiry evaluated at {operationalDate(snapshot.capturedAt, true)}.</p></>;
}
export function MissionFilters({ snapshot }: { snapshot: MissionSnapshot }) {
  const { params, query, change, clear, active } = useMissionQuery();
  const select = (key: string, label: string, options: [string, string][]) => <label key={key}><span className="sr-only">{label}</span><select aria-label={label} value={params.get(key) ?? ''} onChange={event => change(key, event.target.value)}><option value="">All {label.replace('Filter ', '').toLowerCase()}</option>{options.map(([value, name]) => <option key={value} value={value}>{name}</option>)}</select></label>;
  return <><div className="mission-filters"><label className="mission-search"><Search size={16} aria-hidden="true" /><span className="sr-only">Search operations</span><input type="search" value={query.q} onChange={event => change('q', event.target.value)} placeholder="Search operation, owner, cargo, asset or milestone…" /></label>
    {select('readiness', 'Filter readiness', [['ready', 'Ready'], ['blocked', 'Blocked'], ['unknown', 'Unknown'], ['attention', 'Attention · waiver']])}
    {select('execution', 'Filter execution', Object.entries(executionLabels))}
    <label><span className="sr-only">Sort operations</span><select aria-label="Sort operations" value={query.sort} onChange={event => change('sort', event.target.value)}>{[['priority', 'Priority'], ['due', 'Due soonest'], ['blockers', 'Most blockers'], ['milestone', 'Nearest milestone'], ['oldest', 'Oldest evidence'], ['owner', 'Owner'], ['execution', 'Execution status']].map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
    <details className="mission-more-filters"><summary>More filters</summary><div>
      {select('mission', 'Filter missions', snapshot.missions.map(item => [item.id, item.name]))}
      {select('priority', 'Filter priorities', [['critical', 'Critical'], ['high', 'High'], ['normal', 'Normal']])}
      {select('owner', 'Filter owners', [...new Set(snapshot.operations.map(item => item.owner))].sort().map(item => [item, item]))}
      {select('team', 'Filter teams', personnelTeams.filter(team => snapshot.operations.some(operation => operation.teamId === team.id)).map(item => [item.id, item.name]))}
      {select('milestone', 'Filter milestones', snapshot.nodes.filter(node => node.kind === 'milestone').map(item => [item.id, item.label]))}
      {select('freshness', 'Filter freshness', [['current', 'Current'], ['stale', 'Stale'], ['unknown', 'Unknown']])}
      {select('sync', 'Filter delivery', [['fixture', 'Fixture snapshot'], ['pending', 'Pending sync'], ['conflict', 'Conflict'], ['failed', 'Failed']])}
      {select('verification', 'Filter prerequisite states', Object.entries(verificationLabels))}
    </div></details>
  </div>{active.length > 0 && <div className="people-active-filters"><span>{active.length} active filter{active.length > 1 ? 's' : ''}</span>{active.map(key => <button key={key} type="button" aria-label={'Clear ' + key + ' filter'} onClick={() => change(key, '')}>{key}: {params.get(key)}<X size={12} aria-hidden="true" /></button>)}<button type="button" className="text-link" onClick={clear}>Clear filters</button></div>}</>;
}
export function DependencyRows({ edges, snapshot, inspect }: { edges: DependencyEdge[]; snapshot: MissionSnapshot; inspect: (id: string) => void }) {
  if (!edges.length) return <DataState state="empty" title="No prerequisites recorded" description="This operation has no dependency rules in the demo register. Execution remains an operator decision." />;
  return <ul className="mission-dependency-rows">{edges.map(edge => {
    const source = snapshot.nodes.find(node => node.id === edge.from);
    const state = effectiveVerification(edge, snapshot);
    const expired = edge.waiver?.expiresAt && edge.waiver.expiresAt <= snapshot.capturedAt;
    return <li key={edge.id}><div className="mission-line"><button type="button" className="record-link" onClick={() => inspect(edge.id)}>{source?.label ?? edge.from}</button><VerificationStatus state={state} /></div><p>{edge.condition}</p><div className="mission-dependency-meta"><span>Owner: <strong>{edge.owner || 'Unassigned'}</strong></span><span>{edge.expectedResolution ? 'Expected ' + operationalDate(edge.expectedResolution, true) : 'Resolution date unknown'}</span></div><small>{edge.id} · {locationName(source?.locationId ?? '')} · {edge.severity} impact · {source?.kind} prerequisite</small>{edge.freshness !== 'current' && <p><Status status="stale" label={edge.freshness === 'unknown' ? 'Unknown evidence' : 'Stale evidence'} subtle /> Last recorded: {verificationLabels[edge.state]} · no recovery inferred</p>}{expired && <p className="mission-warning">Waiver expired · original condition applies.</p>}{edge.sync !== 'fixture' && <p><DeliveryStatus sync={edge.sync} /></p>}</li>;
  })}</ul>;
}
export function MissionHistory({ events }: { events: MissionEvent[] }) {
  if (!events.length) return <DataState state="empty" title="No recorded activity" description="Local demo changes appear with actor, time and result. This is not a server audit log." />;
  return <ol className="people-history mission-history">{events.map(event => <li key={event.id}><strong>{event.title}</strong><p>{event.detail}</p><small>{operationalDate(event.at, true)} · {event.actor} · {event.entityId} · {event.local ? 'Local demo history' : 'Fixture history'}</small></li>)}</ol>;
}
