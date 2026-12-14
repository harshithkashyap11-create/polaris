import { useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, ClipboardPlus, Clock3, RotateCcw, Search } from 'lucide-react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router';
import { useOperations } from '../../app/operations';
import { useSession } from '../../app/session';
import { demoIncidentRepository } from '../../data/incidents';
import { canManageIncident, incidentDeliveryLabels, incidentSeverityLabels, incidentStatusLabels, incidentTime, incidentTypeLabels, isActiveIncident, latestEvent, operationalPriority, relativeAge, type IncidentDelivery, type IncidentRecord, type IncidentSeverity, type IncidentStatus, type IncidentType } from '../../domain/incidents';
import { DataState, DataTable, Notice, Overlay, Panel, Status, type TableColumn } from '../../shared/operational-ui';
import { peopleLink } from '../personnel/PersonnelUI';

function useIncidentStore() { return useSyncExternalStore(demoIncidentRepository.subscribe, demoIncidentRepository.snapshot); }
function severityTone(value: IncidentSeverity) { return value === 'critical' ? 'critical' as const : value === 'low' ? 'informational' as const : 'warning' as const; }
function statusTone(value: IncidentStatus) { return value === 'reported' ? 'unresolved' as const : value === 'resolved' || value === 'closed' ? 'complete' as const : value === 'monitoring' ? 'pending' as const : 'acknowledged' as const; }
function deliveryTone(value: IncidentDelivery) { return value === 'failed' ? 'failed' as const : value === 'conflict' ? 'warning' as const : value === 'pending' ? 'pending' as const : 'informational' as const; }
function IncidentStatus({ record }: { record: IncidentRecord }) { return <Status status={statusTone(record.status)} label={incidentStatusLabels[record.status]} subtle />; }
function DeliveryStatus({ value }: { value: IncidentDelivery }) { return <Status status={deliveryTone(value)} label={incidentDeliveryLabels[value]} subtle />; }
function SeverityStatus({ value }: { value: IncidentSeverity }) { return <Status status={severityTone(value)} label={incidentSeverityLabels[value]} />; }
function TimeValue({ value }: { value: string }) { return <time dateTime={value} title={incidentTime(value)}>{relativeAge(value)} ago <small>{incidentTime(value)}</small></time>; }
function ContextNav({ active }: { active: 'incidents' | 'alerts' }) {
  return <nav className="people-context incident-context-nav" aria-label="People and Safety navigation"><Link to={peopleLink()}>Overview</Link><Link to={peopleLink('personnel')}>Personnel & Teams</Link><Link to={peopleLink('check-ins')}>Check-ins</Link><Link aria-current={active === 'incidents' ? 'page' : undefined} to="/app/people/incidents">Incidents</Link><Link aria-current={active === 'alerts' ? 'page' : undefined} to="/app/alerts">Alerts</Link></nav>;
}
export { ContextNav, DeliveryStatus, SeverityStatus, TimeValue };

const views = [
  ['active', 'Active'], ['unacknowledged', 'Unacknowledged'], ['assigned', 'My response'],
  ['monitoring', 'Monitoring'], ['resolved', 'Resolved'], ['closed', 'Closed'],
] as const;
type QueueView = typeof views[number][0];
function viewMatches(record: IncidentRecord, view: QueueView, name: string) {
  if (view === 'active') return isActiveIncident(record);
  if (view === 'unacknowledged') return isActiveIncident(record) && !record.acknowledgedAt;
  if (view === 'assigned') return isActiveIncident(record) && record.lead === name;
  return record.status === view;
}
function queueSort(a: IncidentRecord, b: IncidentRecord, sort: string) {
  if (sort === 'oldest') return Date.parse(a.reportedAt) - Date.parse(b.reportedAt) || a.id.localeCompare(b.id);
  if (sort === 'newest') return Date.parse(b.reportedAt) - Date.parse(a.reportedAt) || a.id.localeCompare(b.id);
  if (sort === 'updated') return Date.parse(latestEvent(b)?.at ?? b.reportedAt) - Date.parse(latestEvent(a)?.at ?? a.reportedAt) || a.id.localeCompare(b.id);
  if (sort === 'unacknowledged') return Number(!!a.acknowledgedAt) - Number(!!b.acknowledgedAt) || operationalPriority(a, b);
  return operationalPriority(a, b);
}

export function IncidentsPage() {
  const { session } = useSession();
  const { scenario, offline, scope } = useOperations();
  const { incidents } = useIncidentStore();
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const view = (views.find(([id]) => id === params.get('view'))?.[0] ?? 'active') as QueueView;
  const q = params.get('q') ?? '';
  const severity = params.get('severity') ?? '';
  const status = params.get('status') ?? '';
  const type = params.get('type') ?? '';
  const delivery = params.get('delivery') ?? '';
  const sort = params.get('sort') ?? 'priority';
  function update(key: string, value: string) { setParams(() => { const next = new URLSearchParams(window.location.search); if (value) next.set(key, value); else next.delete(key); return next; }, { replace: key !== 'view' }); }
  const visible = incidents.filter(record =>
    (scope.expedition === 'all' || record.expeditionId === scope.expedition) &&
    (scope.location === 'all' || record.locationId === scope.location) &&
    (!session || session.role === 'admin' || record.expeditionId === session.expeditionId || record.expeditionId === null));
  const filtered = visible.filter(record => viewMatches(record, view, session?.name ?? '') &&
    (!severity || record.severity === severity) && (!status || record.status === status) &&
    (!type || record.type === type) && (!delivery || record.delivery === delivery) &&
    `${record.id} ${record.summary} ${record.teamId ?? ''} ${record.lastKnownTeam?.team ?? ''} ${record.assetId ?? ''} ${record.locationLabel ?? ''} ${record.lead ?? ''}`.toLowerCase().includes(q.toLowerCase()));
  const ordered = [...filtered].sort((a, b) => queueSort(a, b, sort));
  const active = visible.filter(isActiveIncident);
  const columns: TableColumn<IncidentRecord>[] = [
    { id: 'severity', label: 'Severity', render: record => <SeverityStatus value={record.severity} /> },
    { id: 'incident', label: 'Incident / type', render: record => <><Link className="record-link" to={`/app/people/incidents/${record.id}`} state={{ returnTo: location.pathname + location.search }}>{record.summary}</Link><small className="mono">{record.id} · {incidentTypeLabels[record.type]}</small></> },
    { id: 'status', label: 'Status', render: record => <><IncidentStatus record={record} />{!record.acknowledgedAt && <small>Not acknowledged</small>}</> },
    { id: 'place', label: 'Incident location / expedition', render: record => <>{record.locationLabel ?? 'Unknown'}<small>{record.expeditionId ?? 'Expedition unknown'}</small></> },
    { id: 'affected', label: 'Affected', render: record => <>{record.lastKnownTeam?.team ?? (record.teamId ? `Team ${record.teamId}` : 'Unknown')}<small>{record.affectedCount === null ? 'Count unknown' : `${record.affectedCount} people`}</small></> },
    { id: 'owner', label: 'Response lead', render: record => record.lead ?? 'Unassigned' },
    { id: 'age', label: 'Age / reported', render: record => <TimeValue value={record.reportedAt} /> },
    { id: 'latest', label: 'Latest update', render: record => <><span className="incident-latest">{latestEvent(record)?.text ?? 'No update'}</span><small>{incidentTime(latestEvent(record)?.at ?? record.reportedAt)}</small></> },
    { id: 'next', label: 'Next action', render: record => record.nextAction },
    { id: 'freshness', label: 'Freshness / delivery', render: record => <><Status status={record.freshness === 'stale' ? 'stale' : record.freshness === 'unknown' ? 'partial' : 'informational'} label={record.freshness === 'current' ? 'Fixture observation' : record.freshness === 'stale' ? 'Stale context' : 'Freshness unknown'} subtle /><small><DeliveryStatus value={record.delivery} /></small></> },
  ];
  return <div className="command-workspace incident-workspace"><div className="command-heading"><div><p className="op-breadcrumb">Operations / People & Safety / Incidents</p><h1>Incident command</h1><p>Response records across the selected permitted scope. Fictional frontend demo.</p></div><div className="command-heading__actions"><Link className="op-button incident-primary-action" to="/app/people/incidents/new"><ClipboardPlus size={15} aria-hidden="true" />Report incident</Link></div></div><ContextNav active="incidents" />
    <div className="incident-summary" aria-label="Incident summary"><div><span>Active</span><strong>{active.length}</strong></div><div><span>Critical</span><strong>{active.filter(item => item.severity === 'critical').length}</strong></div><div><span>Unacknowledged</span><strong>{active.filter(item => !item.acknowledgedAt).length}</strong></div><div><span>Unassigned</span><strong>{active.filter(item => !item.lead).length}</strong></div></div>
    {offline && <Notice status="offline">Retained incidents remain readable. Changes made here are device local and have no server receipt.</Notice>}
    {scenario === 'stale' && <Notice status="stale">Retained evidence may be stale. Last reported positions and check-ins are observations, not continuous tracking.</Notice>}
    {scenario === 'failed' && <Notice status="failed">Simulated delivery failure. New actions stay on this device with their input preserved.</Notice>}
    {scenario === 'partial' && <Notice status="partial">Partial coverage. A local action may require conflict review; no shared outcome is inferred.</Notice>}
    {scenario === 'denied' ? <DataState state="denied" title="Incident access unavailable" description="Choose another demo state to inspect the fixture." /> : scenario === 'loading' ? <DataState state="loading" title="Loading incident command" /> : scenario === 'error' ? <DataState state="error" title="Incident snapshot unavailable" description="The demo read state is unavailable; select Normal snapshot to restore it." /> : <Panel title="Response queue" aside={<span className="panel-count">{ordered.length} shown</span>} className="incident-queue-panel">
      <nav className="incident-views" aria-label="Incident views">{views.map(([id, label]) => <button type="button" key={id} aria-current={view === id ? 'page' : undefined} onClick={() => update('view', id)}>{label}</button>)}<Link to="/app/alerts">Alerts<ArrowRight size={12} aria-hidden="true" /></Link></nav>
      <div className="incident-filters"><label className="incident-search"><Search size={15} aria-hidden="true" /><span className="sr-only">Search incidents</span><input value={q} onChange={event => update('q', event.target.value)} placeholder="Search ID, summary, team, asset, location or lead" /></label>
        <label><span className="sr-only">Filter severity</span><select aria-label="Filter severity" value={severity} onChange={event => update('severity', event.target.value)}><option value="">All severities</option>{Object.entries(incidentSeverityLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
        <label><span className="sr-only">Filter status</span><select aria-label="Filter status" value={status} onChange={event => update('status', event.target.value)}><option value="">All statuses</option>{Object.entries(incidentStatusLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
        <label><span className="sr-only">Filter type</span><select aria-label="Filter type" value={type} onChange={event => update('type', event.target.value)}><option value="">All types</option>{Object.entries(incidentTypeLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
        <label><span className="sr-only">Filter delivery</span><select aria-label="Filter delivery" value={delivery} onChange={event => update('delivery', event.target.value)}><option value="">All delivery states</option>{Object.entries(incidentDeliveryLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
        <label><span className="sr-only">Sort incidents</span><select aria-label="Sort incidents" value={sort} onChange={event => update('sort', event.target.value)}><option value="priority">Operational priority</option><option value="unacknowledged">Unacknowledged first</option><option value="oldest">Oldest incident</option><option value="newest">Newest incident</option><option value="updated">Most recently updated</option></select></label>
        {(q || severity || status || type || delivery) && <button type="button" className="text-link" onClick={() => setParams(() => { const next = new URLSearchParams(window.location.search); ['q', 'severity', 'status', 'type', 'delivery'].forEach(key => next.delete(key)); next.set('view', 'active'); return next; })}>Clear filters</button>}
      </div>
      {ordered.length ? <><div className="incident-desktop-table"><DataTable label="Incident response queue" records={ordered} columns={columns} /></div><ol className="incident-mobile-list">{ordered.map(record => <li key={record.id}><div><SeverityStatus value={record.severity} /><IncidentStatus record={record} /></div><Link to={`/app/people/incidents/${record.id}`} state={{ returnTo: location.pathname + location.search }}><strong>{record.id} · {record.summary}</strong><ArrowRight size={16} aria-hidden="true" /></Link><p>Incident location: {record.locationLabel ?? 'Unknown'} · {relativeAge(record.reportedAt)} old</p><p>Lead: {record.lead ?? 'Unassigned'} · {record.nextAction}</p><DeliveryStatus value={record.delivery} /></li>)}</ol></> : <DataState state="empty" title="No incidents match this view" description="An empty filtered queue does not establish healthy conditions. Check scope, freshness and filters." onRetry={() => setParams(previous => { const next = new URLSearchParams(previous); ['q', 'severity', 'status', 'type', 'delivery'].forEach(key => next.delete(key)); next.set('view', 'active'); return next; })} />}
    </Panel>}
  </div>;
}

type ActionKind = 'assign' | 'action' | 'monitor' | 'resolve' | 'close' | 'reopen' | 'checkin';
const actionTitles: Record<ActionKind, string> = { assign: 'Assign response lead', action: 'Add response action', monitor: 'Start monitoring', resolve: 'Record resolution', close: 'Close after review', reopen: 'Reopen incident', checkin: 'Record later check-in context' };
function ActionDialog({ record, kind, onClose, scenario }: { record: IncidentRecord; kind: ActionKind; onClose: () => void; scenario: string }) {
  const { session } = useSession();
  const [note, setNote] = useState('');
  const [nextAction, setNextAction] = useState('');
  const [error, setError] = useState('');
  const errorRef = useRef<HTMLParagraphElement>(null);
  function submit(event: FormEvent) {
    event.preventDefault(); if (!session) return;
    try {
      if (kind === 'assign') demoIncidentRepository.assign(record.id, note, session, scenario);
      if (kind === 'action') demoIncidentRepository.addAction(record.id, note, nextAction, session, scenario);
      if (kind === 'monitor') demoIncidentRepository.monitor(record.id, note, session, scenario);
      if (kind === 'resolve') demoIncidentRepository.resolve(record.id, note, session, scenario);
      if (kind === 'close') demoIncidentRepository.close(record.id, note, session, scenario);
      if (kind === 'reopen') demoIncidentRepository.reopen(record.id, note, session, scenario);
      if (kind === 'checkin') demoIncidentRepository.laterCheckIn(record.id, note, session, scenario);
      onClose();
    } catch (caught) { setError(caught instanceof Error ? caught.message : 'Could not save this action.'); requestAnimationFrame(() => errorRef.current?.focus()); }
  }
  const label = { assign: 'Response lead', action: 'Action or observation', monitor: 'Monitoring reason and outstanding follow-up', resolve: 'Outcome / resolution note', close: 'Closure review', reopen: 'Reason for reopening', checkin: 'Later check-in observation' }[kind];
  return <Overlay open onOpenChange={open => { if (!open) onClose(); }} title={actionTitles[kind]} description={`${record.id} · ${record.summary}. This records a device-local demo event; no message is delivered.`}><form className="incident-form" onSubmit={submit} noValidate><label>{label}<textarea rows={4} value={note} onChange={event => setNote(event.target.value)} aria-invalid={!!error} aria-describedby={error ? 'incident-action-error' : undefined} /></label>{kind === 'action' && <label>Next action, if changed<input value={nextAction} onChange={event => setNextAction(event.target.value)} placeholder={record.nextAction} /></label>}{error && <p id="incident-action-error" className="incident-error" ref={errorRef} tabIndex={-1} role="alert">{error}</p>}<div className="incident-form-actions"><button className="op-button" type="button" onClick={onClose}>Cancel</button><button className="op-button incident-primary-action" type="submit">Save local event</button></div></form></Overlay>;
}
function Fact({ label, children }: { label: string; children: ReactNode }) { return <div><dt>{label}</dt><dd>{children}</dd></div>; }
function OwnershipFacts({ record }: { record: IncidentRecord }) {
  return <Panel title="Response ownership"><dl className="incident-facts"><Fact label="Response lead">{record.lead ?? 'Unassigned'}</Fact><Fact label="Assigned at / by">{record.assignedAt ? `${incidentTime(record.assignedAt)} · ${record.assignedBy}` : 'Not assigned'}</Fact><Fact label="Acknowledged">{record.acknowledgedAt ? `${incidentTime(record.acknowledgedAt)} · ${record.acknowledgedBy}` : 'Not acknowledged'}</Fact><Fact label="Escalation">{record.escalation ?? 'No escalation recorded'}</Fact></dl></Panel>;
}
function TeamFacts({ record }: { record: IncidentRecord }) {
  const team = record.lastKnownTeam;
  if (!team) return null;
  return <Panel title="Last-known team context" className="incident-team-panel"><p className="incident-context-caution">Check-ins and positions are reported observations, not live tracking. A missing report does not establish distress or safety.</p><dl className="incident-facts"><Fact label="Team">{team.team}</Fact><Fact label="Mission">{team.mission}</Fact><Fact label="Assigned base">{team.assignedBase ?? 'Not supplied'}</Fact><Fact label="Expected check-in"><time dateTime={team.expectedCheckIn}>{incidentTime(team.expectedCheckIn)}</time></Fact><Fact label="Last check-in"><time dateTime={team.lastCheckIn}>{incidentTime(team.lastCheckIn)}</time></Fact><Fact label="Last reported location">{team.lastReportedLocation ?? 'Unknown'}{team.locationObservedAt && <small>Observed {incidentTime(team.locationObservedAt)} · {relativeAge(team.locationObservedAt)} old</small>}</Fact><Fact label="Vehicle">{team.vehicle ?? 'Not supplied'}</Fact><Fact label="Battery">{team.battery ?? 'Not supplied'}</Fact><Fact label="Environment">{team.environment ?? 'Not supplied'}</Fact><Fact label="Assignment">{team.assignment}</Fact><Fact label="Next expected check-in">{team.nextExpectedCheckIn ? incidentTime(team.nextExpectedCheckIn) : 'Not supplied'}</Fact></dl><Link className="text-link" to={peopleLink('check-ins', { team: record.teamId ?? '' })}>Inspect check-in board <ArrowRight size={13} aria-hidden="true" /></Link></Panel>;
}
function LinkedFacts({ record }: { record: IncidentRecord }) {
  return <Panel title="Linked operational context"><dl className="incident-facts"><Fact label="Expedition">{record.expeditionId ? <Link to={`/app/expeditions/${record.expeditionId}/safety`}>{record.expeditionId}</Link> : 'Unknown'}</Fact><Fact label="Incident location">{record.locationLabel ?? 'Unknown'}</Fact><Fact label="Asset / vehicle">{record.assetId ? <Link to={`/app/resources?section=Assets&asset=${record.assetId}`}>{record.assetId} · inspect asset</Link> : 'None linked'}</Fact><Fact label="Cargo">{record.cargoId ? <Link to={`/app/lookup/${record.cargoId}`}>{record.cargoId} · inspect cargo</Link> : 'None linked'}</Fact><Fact label="Operation">{record.operationId ? <Link to={`/app/module/operations?section=Workboard&operation=${record.operationId}`}>{record.operationId} · inspect operation</Link> : 'None linked'}</Fact><Fact label="Context freshness">{record.freshness === 'current' ? 'Current fixture observation at snapshot' : record.freshness === 'stale' ? 'Stale retained context' : 'Unknown'}</Fact></dl></Panel>;
}

export function IncidentDetailPage() {
  const { incidentId } = useParams();
  const { session } = useSession();
  const { scenario, offline } = useOperations();
  const { incidents } = useIncidentStore();
  const location = useLocation();
  const record = incidents.find(item => item.id === incidentId);
  const [action, setAction] = useState<ActionKind | null>(null);
  const [message, setMessage] = useState(() => typeof location.state?.reportMessage === 'string' ? location.state.reportMessage : '');
  const back = typeof location.state?.returnTo === 'string' ? location.state.returnTo : '/app/people/incidents';
  if (!record) return <div className="incident-workspace"><Link to="/app/people/incidents">Back to incidents</Link><DataState state="empty" title="Incident not found" description="This ID is not present in the local demo repository." /></div>;
  if (scenario === 'denied') return <DataState state="denied" title="Incident access unavailable" />;
  if (session?.role !== 'admin' && record.expeditionId && session?.expeditionId !== record.expeditionId) return <DataState state="denied" title="Incident outside your demo expedition" />;
  const allowed = !!session && canManageIncident(session, record);
  const events = [...record.timeline].sort((a, b) => Date.parse(a.at) - Date.parse(b.at) || a.id.localeCompare(b.id));
  function acknowledge() {
    if (!session) return;
    try { demoIncidentRepository.acknowledge(record!.id, session, scenario); setMessage('Acknowledged on this device. The source condition is unchanged.'); }
    catch (caught) { setMessage(caught instanceof Error ? caught.message : 'Could not acknowledge incident.'); }
  }
  return <div className="command-workspace incident-workspace incident-detail"><Link className="incident-back" to={back}><ArrowLeft size={15} aria-hidden="true" />Back to incident queue</Link>
    <div className="incident-detail-heading"><div><p className="op-breadcrumb">People & Safety / Incident response / <span className="mono">{record.id}</span></p><div className="incident-heading-status"><SeverityStatus value={record.severity} /><IncidentStatus record={record} /><DeliveryStatus value={record.delivery} /></div><h1>{record.summary}</h1><p className="mono">{record.id} · {incidentTypeLabels[record.type]}</p></div><Link className="op-button" to="/app/command">Command Center <ArrowRight size={14} aria-hidden="true" /></Link></div>
    <div className="incident-key-facts"><div><span>Incident location</span><strong>{record.locationLabel ?? 'Unknown'}</strong></div><div><span>Response lead</span><strong>{record.lead ?? 'Unassigned'}</strong></div><div><span>Affected personnel</span><strong>{record.affectedCount ?? 'Unknown'}</strong></div><div><span>Reported / age</span><strong><TimeValue value={record.reportedAt} /></strong></div><div><span>Expedition</span><strong>{record.expeditionId ?? 'Unknown'}</strong></div><div><span>Freshness</span><strong>{record.freshness === 'stale' || scenario === 'stale' ? 'Stale retained context' : record.freshness === 'unknown' ? 'Unknown' : 'Fixture observation'}</strong></div></div>
    <div className="incident-next-action"><div><span>Next recorded action</span><strong>{record.nextAction}</strong></div><span>Latest substantive update · {incidentTime(latestEvent(record)?.at ?? record.reportedAt)}</span></div>
    {!record.acknowledgedAt && <Notice status="warning">Not acknowledged. Acknowledgement records notice; it does not resolve the incident or establish safety.</Notice>}
    {record.freshness === 'stale' || scenario === 'stale' ? <Notice status="stale">Some context is retained from an earlier observation. Confirm freshness through the source workflow.</Notice> : null}
    {offline && <Notice status="offline">Offline. Any response action is saved locally; no operational delivery is performed.</Notice>}
    {record.delivery === 'failed' && <Notice status="failed">Local input is preserved. Simulated delivery failed. {allowed && <button type="button" className="text-link" onClick={() => demoIncidentRepository.retryLocal(record.id)}>Retry locally</button>}</Notice>}
    {record.delivery === 'conflict' && <Notice status="warning">Review required. This demo does not select a winning remote version.</Notice>}
    {message && <p className="incident-feedback" role="status">{message}</p>}
    {allowed && <div className="incident-action-bar" aria-label="Incident response actions">{!record.acknowledgedAt && <button type="button" className="op-button incident-primary-action" onClick={acknowledge}>Acknowledge incident</button>}{isActiveIncident(record) && <><button type="button" className="op-button" onClick={() => setAction('assign')}>Assign lead</button><button type="button" className="op-button" onClick={() => setAction('action')}>Add response action</button>{record.acknowledgedAt && record.status !== 'monitoring' && <button type="button" className="op-button" onClick={() => setAction('monitor')}>Start monitoring</button>}{record.type === 'overdue_team' && <button type="button" className="op-button" onClick={() => setAction('checkin')}>Record later check-in</button>}{record.acknowledgedAt && <button type="button" className="op-button" onClick={() => setAction('resolve')}>Record resolution</button>}</>}{record.status === 'resolved' && <button type="button" className="op-button" onClick={() => setAction('close')}>Close after review</button>}{['resolved', 'closed'].includes(record.status) && <button type="button" className="op-button" onClick={() => setAction('reopen')}><RotateCcw size={13} aria-hidden="true" />Reopen</button>}</div>}
    <div className="incident-detail-layout"><div className="incident-timeline"><Panel title="Chronological response timeline" aside={<span className="people-muted">{events.length} events · UTC</span>}><ol>{events.map(event => <li key={event.id}><div className="incident-event-heading"><strong>{event.kind === 'context' ? 'Context observation' : event.kind === 'duplicate' ? 'Related report linked' : event.kind.charAt(0).toUpperCase() + event.kind.slice(1)}</strong><time dateTime={event.at}>{incidentTime(event.at)}</time></div><p>{event.text}</p><div className="incident-event-meta"><span>{event.actor}</span><DeliveryStatus value={event.delivery} /></div></li>)}</ol></Panel><p className="incident-demo-note"><Clock3 size={13} aria-hidden="true" />Timeline events are fictional fixture data or device-local demo changes. No server incident handling or emergency dispatch exists.</p><TeamFacts record={record} /></div><aside className="incident-detail-rail" aria-label="Incident context"><OwnershipFacts record={record} /><LinkedFacts record={record} /></aside></div>
    {action && <ActionDialog record={record} kind={action} scenario={scenario} onClose={() => setAction(null)} />}
  </div>;
}

function localInputTime() { const date = new Date(); return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16); }
export function IncidentReportPage() {
  const { session } = useSession();
  const { scenario, scope } = useOperations();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const teamFromContext = params.get('team') ?? '';
  const [type, setType] = useState<IncidentType>(teamFromContext ? 'overdue_team' : 'other');
  const [summary, setSummary] = useState(teamFromContext === 'delta' ? 'Team Delta check-in overdue; contact unverified' : '');
  const [severity, setSeverity] = useState<IncidentSeverity>('medium');
  const [locationId, setLocationId] = useState('');
  const [teamId, setTeamId] = useState(teamFromContext);
  const [affected, setAffected] = useState(teamFromContext === 'delta' ? '6' : '');
  const [observed, setObserved] = useState(localInputTime);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const errorRef = useRef<HTMLParagraphElement>(null);
  const [expeditionId, setExpeditionId] = useState(scope.expedition !== 'all' && (session?.role === 'admin' || scope.expedition === session?.expeditionId) ? scope.expedition : session?.expeditionId ?? 'EXP-2026-27');
  function submit(event: FormEvent) {
    event.preventDefault(); if (!session) return;
    try {
      const result = demoIncidentRepository.report({ type, severity, summary, locationId: locationId || null, locationLabel: locationId === 'bharati' ? 'Bharati · reported incident location' : locationId === 'maitri' ? 'Maitri · reported incident location' : locationId === 'himadri' ? 'Himadri · reported incident location' : null, expeditionId: expeditionId || null, teamId: teamId || null, affectedCount: affected ? Number(affected) : null, observedAt: new Date(observed).toISOString(), note }, session, scenario);
      navigate(`/app/people/incidents/${result.record.id}`, { state: { returnTo: '/app/people/incidents', reportMessage: result.duplicate ? 'Related report linked to retained incident.' : 'Incident saved locally.' } });
    } catch (caught) { setError(caught instanceof Error ? caught.message : 'Could not save report.'); requestAnimationFrame(() => errorRef.current?.focus()); }
  }
  return <div className="command-workspace incident-workspace"><Link className="incident-back" to="/app/people/incidents"><ArrowLeft size={15} aria-hidden="true" />Back to incidents</Link><div className="command-heading"><div><p className="op-breadcrumb">People & Safety / Incidents / Report</p><h1>Quick incident report</h1><p>Report minimum known facts now. Unknown location is valid; enrich the record afterward.</p></div></div><ContextNav active="incidents" />
    <Notice status="informational">This is a frontend demo. Saving creates a stable local incident ID and pending delivery state. It does not notify responders or dispatch assistance.</Notice>
    <Panel title="Report details" className="incident-report-panel"><form className="incident-form incident-report-form" onSubmit={submit} noValidate><div className="incident-form-grid"><label>Incident type<select value={type} onChange={event => setType(event.target.value as IncidentType)}>{Object.entries(incidentTypeLabels).map(([key, label]) => <option value={key} key={key}>{label}</option>)}</select></label><label>Severity assessment<select value={severity} onChange={event => setSeverity(event.target.value as IncidentSeverity)}>{Object.entries(incidentSeverityLabels).map(([key, label]) => <option value={key} key={key}>{label}</option>)}</select></label><label className="incident-wide">Summary<input value={summary} onChange={event => setSummary(event.target.value)} aria-invalid={!!error && !summary.trim()} placeholder="What was reported?" /></label><label>Incident location<select value={locationId} onChange={event => setLocationId(event.target.value)}><option value="">Unknown · no location reported</option><option value="bharati">Bharati</option><option value="maitri">Maitri</option><option value="himadri">Himadri</option></select></label><label>Observed / reported time<input type="datetime-local" value={observed} onChange={event => setObserved(event.target.value)} /></label><label>Expedition<select value={expeditionId} onChange={event => setExpeditionId(event.target.value)}><option value="">Unknown</option><option value="EXP-2026-27">Antarctic Expedition 2026–27</option>{session?.role === 'admin' && <option value="EXP-ARC-26">Arctic Research Programme</option>}</select></label><label>Affected team<select value={teamId} onChange={event => setTeamId(event.target.value)}><option value="">Unknown / none supplied</option><option value="alpha">Team Alpha</option><option value="delta">Team Delta</option></select></label><label>Affected personnel count<input type="number" min="0" value={affected} onChange={event => setAffected(event.target.value)} placeholder="Unknown" /></label><label className="incident-wide">Immediate note<textarea rows={4} value={note} onChange={event => setNote(event.target.value)} aria-invalid={!!error && !note.trim()} placeholder="Record the observation or action already taken." /></label></div>{error && <p className="incident-error" ref={errorRef} tabIndex={-1} role="alert">{error}</p>}<div className="incident-form-actions"><Link className="op-button" to="/app/people/incidents">Cancel</Link><button className="op-button incident-primary-action" type="submit">Save local incident report <ArrowRight size={14} aria-hidden="true" /></button></div></form></Panel>
  </div>;
}
