import { Link } from 'react-router';
import { effectiveVerification, expectedUnblock, milestoneImpact, operationReadiness } from '../../domain/dependencies';
import { executionLabels, executionTone, nodeKindLabels, readinessTone, type DependencyEdge, type MissionOperation, type MissionSnapshot } from '../../domain/missions';
import { operationalDate } from '../../domain/expeditions';
import { locationName } from '../../domain/resources';
import { DataState, DataTable, Panel, Status } from '../../shared/operational-ui';
import { DeliveryStatus, VerificationStatus } from './MissionUI';

export function OperationsTable({ operations, snapshot, open }: { operations: MissionOperation[]; snapshot: MissionSnapshot; open: (id: string) => void }) {
  return <DataTable label="Mission operations workboard" records={operations} columns={[
    { id: 'operation', label: 'Operation / objective', render: item => <><button type="button" className="record-link mission-record-link" onClick={() => open(item.id)}>{item.name}</button><small>{item.id} · {snapshot.missions.find(mission => mission.id === item.missionId)?.name}</small></> },
    { id: 'execution', label: 'Execution', render: item => <Status status={executionTone(item.execution)} label={executionLabels[item.execution]} subtle /> },
    { id: 'readiness', label: 'Readiness', render: item => { const readiness = operationReadiness(item.id, snapshot); return <><Status status={readinessTone(readiness.state)} label={readiness.state === 'attention' ? 'Attention · waiver' : readiness.state.charAt(0).toUpperCase() + readiness.state.slice(1)} subtle />{readiness.uncertain.length > 0 && <small>{readiness.uncertain.length} unknown rule(s)</small>}{item.sync !== 'fixture' && <small><DeliveryStatus sync={item.sync} /></small>}</>; } },
    { id: 'priority', label: 'Priority', className: 'mission-secondary-column', render: item => <span className={'mission-priority mission-priority--' + item.priority}>{item.priority}</span> },
    { id: 'owner', label: 'Owner / team', render: item => <>{item.owner}<small>{item.teamId === 'alpha' ? 'Team Alpha' : item.teamId === 'delta' ? 'Team Delta' : item.teamId.replaceAll('-', ' ')}</small></> },
    { id: 'location', label: 'Location', className: 'mission-secondary-column', render: item => <>{locationName(item.locationId)}<small>{item.expeditionId}</small></> },
    { id: 'due', label: 'Planned due / UTC', render: item => <time dateTime={item.plannedDue}>{operationalDate(item.plannedDue, true)}</time> },
    { id: 'blockers', label: 'Blockers', render: item => <span className="mission-blocker-count">{operationReadiness(item.id, snapshot).blocking.length}</span> },
    { id: 'consequence', label: 'Nearest consequence', render: item => { const milestone = snapshot.nodes.filter(node => item.milestoneIds.includes(node.id)).sort((a, b) => (a.schedule?.plannedFinish ?? '').localeCompare(b.schedule?.plannedFinish ?? ''))[0]; return milestone ? <>{milestone.label}<small>Baseline {operationalDate(milestone.schedule?.plannedFinish ?? '')}</small></> : 'No milestone linked'; } },
    { id: 'unblock', label: 'Expected unblock', className: 'mission-secondary-column', render: item => { const date = expectedUnblock(item.id, snapshot); return date ? operationalDate(date, true) : operationReadiness(item.id, snapshot).state === 'ready' ? 'No blocker' : 'Resolution date unknown'; } },
    { id: 'freshness', label: 'Freshness', className: 'mission-wide-column', render: item => <><Status status={item.freshness === 'current' ? 'informational' : 'stale'} label={item.freshness === 'current' ? 'Current' : item.freshness} subtle /><small>{operationalDate(item.updatedAt, true)}</small></> },
  ]} />;
}

export function DependenciesTable({ edges, snapshot, open }: { edges: DependencyEdge[]; snapshot: MissionSnapshot; open: (id: string) => void }) {
  return <DataTable label="Mission dependency register" records={edges} columns={[
    { id: 'source', label: 'Prerequisite / explicit condition', render: edge => { const node = snapshot.nodes.find(node => node.id === edge.from)!; return <><button type="button" className="record-link mission-record-link" onClick={() => open(edge.id)}>{node.label}</button><small>{edge.id} · {nodeKindLabels[node.kind]}</small><small>{edge.condition}</small></>; } },
    { id: 'target', label: 'Blocked record / consequence', render: edge => <>{snapshot.nodes.find(node => node.id === edge.to)?.label}<small>{edge.severity} impact · {snapshot.nodes.find(node => node.id === edge.to)?.expeditionId}</small></> },
    { id: 'state', label: 'Verification', render: edge => <><VerificationStatus state={effectiveVerification(edge, snapshot)} /><small>{edge.freshness} evidence</small>{edge.sync !== 'fixture' && <small><DeliveryStatus sync={edge.sync} /></small>}</> },
    { id: 'owner', label: 'Responsible owner / team', render: edge => <>{edge.owner || 'Unassigned'}<small>{edge.teamId || 'Unassigned team'}</small></> },
    { id: 'resolution', label: 'Expected resolution / UTC', render: edge => edge.expectedResolution ? operationalDate(edge.expectedResolution, true) : 'Resolution date unknown' },
    { id: 'observed', label: 'Last observation', className: 'mission-secondary-column', render: edge => <>{edge.observedAt ? operationalDate(edge.observedAt, true) : 'Unknown'}<small>{locationName(snapshot.nodes.find(node => node.id === edge.to)?.locationId ?? '')}</small></> },
  ]} />;
}

export function MissionTimeline({ snapshot, milestoneId, milestoneIds, inspect }: { snapshot: MissionSnapshot; milestoneId: string; milestoneIds: string[]; inspect: (id: string) => void }) {
  const milestones = snapshot.nodes.filter(node => node.kind === 'milestone' && milestoneIds.includes(node.id) && (!milestoneId || node.id === milestoneId));
  return <Panel title="Milestones · planned vs impacted"><p className="mission-panel-note">Baseline dates stay fixed. Impact estimates use all contributing paths; a missing duration, calendar, resolution or observation makes the estimate Unknown. This list is the temporal view.</p>{!milestones.length ? <DataState state="empty" title="No milestone impact in this scope" description="No dated milestone is recorded for this selection. Missing plans are not a readiness confirmation." /> : <ol className="mission-timeline">{milestones.map(node => {
    const impact = milestoneImpact(snapshot, node.id);
    const rules = snapshot.edges.filter(edge => edge.to === node.id);
    const delta = impact?.impactedDate && node.schedule ? Math.max(0, (Date.parse(impact.impactedDate) - Date.parse(node.schedule.plannedFinish)) / 3600000) : null;
    return <li key={node.id}><div className="mission-line"><h3>{node.label}</h3><Status status={impact ? impact.impactedDate ? 'delayed' : 'partial' : 'informational'} label={impact ? impact.impactedDate ? 'Affected estimate' : 'Unknown date' : 'Planned'} subtle /></div><small>{node.id} · {locationName(node.locationId)} · Owner: {node.owner}</small><dl className="mission-date-pair"><div><dt>Planned baseline</dt><dd>{node.schedule ? operationalDate(node.schedule.plannedFinish, true) : 'Not supplied'}</dd></div><div><dt>Impacted estimate</dt><dd>{impact?.impactedDate ? operationalDate(impact.impactedDate, true) : impact ? 'Resolution date unknown' : 'No recorded impact'}</dd></div><div><dt>Calculated change</dt><dd>{delta === null ? 'Unknown / not calculated' : delta + ' hours after baseline'}</dd></div><div><dt>Contributing paths</dt><dd>{impact?.paths.length ?? 0} · summary contains this milestone once</dd></div></dl><p>{impact?.reason ?? 'No unresolved dependency path reaches this milestone in the snapshot.'}</p><ul className="mission-related-list">{rules.map(edge => <li key={edge.id}><button className="text-link" type="button" onClick={() => inspect(edge.id)}>Inspect {snapshot.nodes.find(item => item.id === edge.from)?.label}</button><small>{edge.condition} · {edge.id}</small></li>)}</ul>{impact && <details><summary>Explain date paths for {node.label}</summary>{impact.paths.map(path => <p key={path.edgeIds.join(':')}>{path.nodeIds.map(id => snapshot.nodes.find(item => item.id === id)?.label).join(' → ')}<br /><small>{path.impactedDate ? operationalDate(path.impactedDate, true) : 'Resolution date unknown'} · {path.reason}</small></p>)}</details>}<Link className="text-link" to={'/app/operations?section=Workboard&milestone=' + node.id}>Open linked operations</Link></li>;
  })}</ol>}</Panel>;
}
