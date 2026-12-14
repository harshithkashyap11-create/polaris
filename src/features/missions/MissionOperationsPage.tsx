import { Plus, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useOperations } from '../../app/operations';
import { useSession } from '../../app/session';
import { selectOperations, effectiveVerification } from '../../domain/dependencies';
import { missionCapabilities, missionLink, type DependencyEdge } from '../../domain/missions';
import { selfPersonnelId } from '../../domain/personnel';
import { inScope } from '../../domain/operations';
import { DataState, Notice, Overlay, Panel, Status } from '../../shared/operational-ui';
import { MissionFilters, MissionHistory, MissionNavigation, MissionSummary } from './MissionUI';
import { useMissionQuery, useMissionSnapshot } from './useMissions';
import { DependenciesTable, MissionTimeline, OperationsTable } from './MissionTables';
import { DependencyDetail, OperationDetail } from './MissionDetail';
import { DependencyForm } from './DependencyForm';
import { MissionActionForm, type MissionAction } from './MissionActionForm';

export function MissionOperationsPage() {
  const { params, query, change, changeMany, clear } = useMissionQuery();
  const { session } = useSession(); const { scenario, setScenario, offline } = useOperations();
  const { data, loading, error, refresh } = useMissionSnapshot();
  const { operationId } = useParams(); const navigate = useNavigate();
  const [form, setForm] = useState<{ operationId: string; edge?: DependencyEdge } | null>(null);
  const [action, setAction] = useState<MissionAction | null>(null);
  const section = params.get('section') ?? 'Workboard';
  const retry = () => scenario === 'error' ? setScenario('normal') : refresh();
  if (!session) return null;
  const scopedOperations = data?.operations.filter(item => inScope(item, query)) ?? [];
  const scopedNodes = data?.nodes.filter(item => inScope(item, query)) ?? [];
  const visibleIds = new Set(scopedNodes.map(node => node.id));
  const scoped = data ? { ...data, nodes: data.nodes, operations: scopedOperations } : undefined;
  const selfId = selfPersonnelId(session) ?? (session.role === 'commander' ? 'DEMO-P-001' : session.role === 'logistics' ? 'DEMO-P-002' : null);
  const operations = data ? selectOperations(data, query, selfId) : [];
  const edges = data?.edges.filter(edge => {
    const source = data.nodes.find(node => node.id === edge.from)!; const target = data.nodes.find(node => node.id === edge.to)!;
    const operation = data.operations.find(item => item.id === edge.to);
    const terms = [edge.id, edge.condition, edge.owner, source.id, source.label, target.id, target.label].join(' ').toLowerCase();
    return visibleIds.has(edge.to) && (!query.q || terms.includes(query.q.toLowerCase())) && (!query.verification || effectiveVerification(edge, data) === query.verification) && (!query.owner || edge.owner === query.owner) && (!query.team || edge.teamId === query.team) && (!query.freshness || edge.freshness === query.freshness) && (!query.sync || edge.sync === query.sync) && (!query.readiness && !query.execution && !query.mission && !query.priority && !query.milestone || operation && operations.some(item => item.id === operation.id));
  }) ?? [];
  const selectedOperationId = operationId ?? params.get('inspect');
  const selectedOperation = data?.operations.find(item => item.id === selectedOperationId);
  const selectedDependencyId = params.get('dependency');
  const selectedDependency = data?.edges.find(item => item.id === selectedDependencyId);
  function closeOperation() { if (operationId) navigate(missionLink(params, { inspect: '' })); else change('inspect', ''); }
  function openDependency(id: string) { change('dependency', id); }
  const capability = missionCapabilities(session, query.expedition === 'all' ? undefined : query.expedition);
  const editingAllowed = data && !['denied', 'loading'].includes(scenario);
  return <div className="command-workspace mission-workspace">
    <div className="command-page-heading"><div><h1>Mission Operations</h1><p>Work, prerequisites and explainable consequences.</p></div><div className="mission-heading-actions"><button className="op-icon-button" type="button" aria-label="Refresh mission evidence" onClick={retry} disabled={loading}><RefreshCw size={17} aria-hidden="true" /></button>{capability.dependency && editingAllowed && <button className="op-button op-button--primary" type="button" onClick={() => setForm({ operationId: '' })}><Plus size={15} aria-hidden="true" />Create dependency</button>}</div></div>
    <MissionNavigation section={section} />
    {offline && <Notice status="offline">Offline demo snapshot. Permitted changes are saved on this device and remain pending sync. Remote readiness is unconfirmed.</Notice>}
    {scenario === 'stale' && <Notice status="stale">Evidence is stale. Last recorded blockers remain visible; previously Satisfied observations do not establish current readiness.</Notice>}
    {scenario === 'partial' && <Notice status="partial">One prerequisite cannot be evaluated. Other valid records remain available; Unknown does not mean Satisfied.</Notice>}
    {scenario === 'syncing' && <Notice status="syncing">Simulated exchange state. Pending mission changes have no remote acknowledgement.</Notice>}
    {scenario === 'failed' && <Notice status="failed">Demo exchange failure. Pending prerequisite evidence requires review; no remote delivery is claimed.</Notice>}
    {error && data && <Notice status="failed">{error.message}<button className="text-link" type="button" onClick={retry}>Retry mission read</button></Notice>}
    {!['Workboard', 'Dependencies', 'Timeline'].includes(section) ? <DataState state="error" title="Mission section not found" description="Choose Workboard, Dependencies or Timeline to continue." onRetry={() => change('section', 'Workboard')} /> : !data ? <DataState state={error?.code === 'forbidden' ? 'denied' : error ? 'error' : 'loading'} title={error ? 'Mission evidence unavailable' : 'Loading mission workspace'} description={error?.message ?? 'Loading operations, prerequisite evidence and baseline milestones.'} onRetry={error ? retry : undefined} /> : <>
      {scoped && <MissionSummary snapshot={data} operations={scopedOperations} />}
      {section === 'Workboard' && <>
        <details className="mission-objectives"><summary>Mission objectives ({data.missions.filter(item => inScope(item, query)).length})</summary><ul>{data.missions.filter(item => inScope(item, query)).map(mission => <li key={mission.id}><Link to={missionLink(params, { mission: mission.id, view: 'all' })}>{mission.name}</Link><p>{mission.objective}</p><small>{mission.id} · {mission.owner} · {data.operations.filter(item => item.missionId === mission.id).length} operations</small></li>)}</ul>{!data.missions.filter(item => inScope(item, query)).length && <DataState state="empty" title="No missions in this scope" description="This expedition or location has no mission objective in the fixture register." />}</details>
        <div className="exp-registry-views mission-views" role="group" aria-label="Operation views">{[['all', 'All operations'], ['my', 'My work'], ['ready', 'Ready'], ['blocked', 'Blocked'], ['due', 'Due soon'], ['in_progress', 'In progress'], ['completed', 'Completed']].map(([value, label]) => <button key={value} type="button" aria-pressed={query.view === value} className={query.view === value ? 'is-active' : ''} onClick={() => change('view', value!)}>{label}</button>)}</div>
        <Panel title="Operations workboard" aside={<span className="mission-muted">{operations.length} matches · {scopedOperations.length} in scope</span>}><MissionFilters snapshot={data} />{operations.length ? <OperationsTable snapshot={data} operations={operations} open={id => change('inspect', id)} /> : <DataState state="empty" title={scopedOperations.length ? 'No operations match this view' : 'No operations in this scope'} description={scopedOperations.length ? 'Clear filters or choose another view to inspect other work.' : 'No mission operations are recorded in this demo scope. Missing records do not confirm readiness.'} onRetry={clear} />}</Panel>
      </>}
      {section === 'Dependencies' && <Panel title="Dependency register" aside={<span className="mission-muted">{edges.length} rules · explicit conditions</span>}><MissionFilters snapshot={data} />{edges.length ? <DependenciesTable edges={edges} snapshot={data} open={openDependency} /> : <DataState state="empty" title="No dependencies in this view" description="No explicit prerequisite rules match this scope and filters. Clear filters to inspect other evidence." onRetry={clear} />}</Panel>}
      {section === 'Timeline' && <MissionTimeline snapshot={data} milestoneIds={scopedNodes.map(node => node.id)} milestoneId={query.milestone} inspect={openDependency} />}
      <details className="mission-activity"><summary>Recent mission activity & decisions</summary><MissionHistory events={data.events.filter(event => query.expedition === 'all' || event.expeditionId === query.expedition)} /></details>
      <p className="mission-caption"><Status status="informational" label="Frontend demo implementation" subtle /> Fixture observations and device-local history. No backend dependency engine exists. Readiness never starts work or assigns people.</p>
      {selectedOperation && !selectedDependencyId && !form && !action && <OperationDetail operation={selectedOperation} snapshot={data} close={closeOperation} inspectDependency={openDependency} createDependency={() => setForm({ operationId: selectedOperation.id })} action={setAction} />}
      {selectedDependency && !form && !action && <DependencyDetail edge={selectedDependency} snapshot={data} close={() => change('dependency', '')} edit={() => setForm({ operationId: selectedDependency.to, edge: selectedDependency })} action={setAction} />}
      {(selectedOperationId && !selectedOperation || selectedDependencyId && !selectedDependency) && !form && <Overlay className="mission-overlay" open sheet onOpenChange={open => { if (!open) { closeOperation(); change('dependency', ''); } }} title="Mission record unavailable" description="This identifier is not present in your permitted mission snapshot."><DataState state={loading ? 'loading' : 'empty'} title={loading ? 'Loading record' : 'Mission record not found'} description="Check the identifier or return to the permitted workboard. Unavailable records are never shown as Ready." /></Overlay>}
      {form && <DependencyForm key={form.edge?.id ?? form.operationId} snapshot={data} operationId={form.operationId} editing={form.edge} close={() => setForm(null)} saved={id => { setForm(null); changeMany({ dependency: id, inspect: '' }); }} />}
      {action && <MissionActionForm snapshot={data} action={action} close={() => setAction(null)} saved={refresh} />}
    </>}
  </div>;
}
