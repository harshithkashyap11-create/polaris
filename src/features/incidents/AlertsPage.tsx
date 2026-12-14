import { useState, useSyncExternalStore } from 'react';
import { ArrowRight, Bell, Search } from 'lucide-react';
import { Link, useSearchParams } from 'react-router';
import { useOperations } from '../../app/operations';
import { useSession } from '../../app/session';
import { demoIncidentRepository } from '../../data/incidents';
import { canAcknowledgeAlert, incidentSeverityLabels, incidentTime, relativeAge, type IncidentAlert, type IncidentSeverity } from '../../domain/incidents';
import { DataState, DataTable, Notice, Panel, Status, type TableColumn } from '../../shared/operational-ui';
import { ContextNav, SeverityStatus } from './IncidentsPage';

const rank: Record<IncidentSeverity, number> = { critical: 0, high: 1, medium: 2, low: 3 };
export function AlertsPage() {
  const { session } = useSession();
  const { scenario, offline, scope } = useOperations();
  const { alerts, incidents } = useSyncExternalStore(demoIncidentRepository.subscribe, demoIncidentRepository.snapshot);
  const [params, setParams] = useSearchParams();
  const [message, setMessage] = useState('');
  const q = params.get('q') ?? '';
  const severity = params.get('severity') ?? '';
  const state = params.get('state') ?? '';
  function update(key: string, value: string) { setParams(() => { const next = new URLSearchParams(window.location.search); if (value) next.set(key, value); else next.delete(key); return next; }, { replace: true }); }
  const scoped = alerts.filter(item => (scope.expedition === 'all' || item.expeditionId === scope.expedition) && (!session || session.role === 'admin' || item.expeditionId === session.expeditionId));
  const filtered = scoped.filter(item => (!severity || item.severity === severity) && (!state || (state === 'acknowledged') === !!item.acknowledgedAt) && `${item.id} ${item.title} ${item.sourceId} ${item.owner ?? ''} ${item.locationLabel ?? ''}`.toLowerCase().includes(q.toLowerCase())).sort((a, b) => rank[a.severity] - rank[b.severity] || Number(!!a.acknowledgedAt) - Number(!!b.acknowledgedAt) || Date.parse(a.observedAt) - Date.parse(b.observedAt) || a.id.localeCompare(b.id));
  function acknowledge(alert: IncidentAlert) {
    if (!session) return;
    try { demoIncidentRepository.acknowledgeAlert(alert.id, session); setMessage(`${alert.id} acknowledged. Source state remains ${alert.sourceState}.`); }
    catch (caught) { setMessage(caught instanceof Error ? caught.message : 'Could not acknowledge alert.'); }
  }
  function sourceLink(alert: IncidentAlert) {
    if (alert.incidentId) return `/app/people/incidents/${alert.incidentId}`;
    if (alert.sourceType === 'Check-in') return '/app/people/check-ins/overdue';
    if (alert.sourceType === 'Resource') return '/app/resources?section=Survival%20Runway';
    if (alert.sourceType === 'PolarSync') return '/app/sync';
    return '/app/command';
  }
  const columns: TableColumn<IncidentAlert>[] = [
    { id: 'severity', label: 'Severity', render: item => <SeverityStatus value={item.severity} /> },
    { id: 'signal', label: 'Alert / source', render: item => <><strong>{item.title}</strong><small className="mono">{item.id} · {item.sourceType} {item.sourceId}</small></> },
    { id: 'scope', label: 'Location / expedition', render: item => <>{item.locationLabel ?? 'Unknown'}<small>{item.expeditionId ?? 'Unknown expedition'}</small></> },
    { id: 'owner', label: 'Owner / age', render: item => <>{item.owner ?? 'Unassigned'}<small><time dateTime={item.observedAt} title={incidentTime(item.observedAt)}>{relativeAge(item.observedAt)} ago · {incidentTime(item.observedAt)}</time></small></> },
    { id: 'source', label: 'Source state / consequence', render: item => <>{item.sourceState}<small>{item.consequence}</small></> },
    { id: 'ack', label: 'Acknowledgement', render: item => <>{item.clearedAt && <><Status status="complete" label="Source cleared" subtle /><small>{incidentTime(item.clearedAt)}</small></>}{item.acknowledgedAt ? <><Status status="acknowledged" label="Acknowledged" subtle /><small>{item.acknowledgedBy} · {incidentTime(item.acknowledgedAt)}</small></> : <Status status="unresolved" label="Not acknowledged" subtle />}</> },
    { id: 'freshness', label: 'Freshness', render: item => <Status status={item.freshness === 'stale' ? 'stale' : item.freshness === 'unknown' ? 'partial' : 'informational'} label={item.freshness === 'current' ? 'Fixture observation' : item.freshness === 'stale' ? 'Stale context' : 'Unknown'} subtle /> },
    { id: 'action', label: 'Actions', render: item => <div className="alert-actions"><Link className="text-link" to={sourceLink(item)}>Inspect source <ArrowRight size={12} aria-hidden="true" /></Link>{session && canAcknowledgeAlert(session.role) && !item.acknowledgedAt && !item.clearedAt && <button className="op-button" type="button" onClick={() => acknowledge(item)}>Acknowledge alert</button>}{item.sourceType === 'Check-in' && <Link className="text-link" to="/app/people/incidents/new?team=delta">Report from context</Link>}</div> },
  ];
  return <div className="command-workspace incident-workspace"><div className="command-heading"><div><p className="op-breadcrumb">Workspace / Alerts</p><h1>Operational alerts</h1><p>Attention signals from source records. Acknowledgement does not resolve an incident or clear its source.</p></div><Bell size={23} aria-hidden="true" /></div><ContextNav active="alerts" />
    {offline && <Notice status="offline">Retained fictional alert snapshot. Source states may have changed elsewhere.</Notice>}
    {scenario === 'stale' && <Notice status="stale">Alert evidence is stale. No alerts in a filtered view would not establish healthy conditions.</Notice>}
    {message && <p className="incident-feedback" role="status">{message}</p>}
    {scenario === 'denied' ? <DataState state="denied" title="Alert access unavailable" /> : scenario === 'loading' ? <DataState state="loading" title="Loading alerts" /> : scenario === 'error' ? <DataState state="error" title="Alert snapshot unavailable" /> : <Panel title="Attention signals" aside={<span className="panel-count">{filtered.length} shown</span>}><div className="incident-filters"><label className="incident-search"><Search size={15} aria-hidden="true" /><span className="sr-only">Search alerts</span><input value={q} onChange={event => update('q', event.target.value)} placeholder="Search alert, source, location or owner" /></label><label><span className="sr-only">Filter alert severity</span><select aria-label="Filter alert severity" value={severity} onChange={event => update('severity', event.target.value)}><option value="">All severities</option>{Object.entries(incidentSeverityLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label><label><span className="sr-only">Filter acknowledgement</span><select aria-label="Filter acknowledgement" value={state} onChange={event => update('state', event.target.value)}><option value="">All acknowledgement states</option><option value="new">Not acknowledged</option><option value="acknowledged">Acknowledged</option></select></label></div>{filtered.length ? <><div className="incident-desktop-table"><DataTable label="Operational alerts" records={filtered} columns={columns} /></div><ol className="incident-mobile-list">{filtered.map(item => <li key={item.id}><SeverityStatus value={item.severity} /><strong>{item.id} · {item.title}</strong><p>{item.sourceType} {item.sourceId} · {item.locationLabel ?? 'Unknown location'} · {relativeAge(item.observedAt)} old</p><p>Owner: {item.owner ?? 'Unassigned'} · {item.sourceState}</p><div className="alert-actions"><Link to={sourceLink(item)}>Inspect source</Link>{item.clearedAt && <Status status="complete" label="Source cleared" subtle />}{session && canAcknowledgeAlert(session.role) && !item.acknowledgedAt && !item.clearedAt && <button className="op-button" type="button" onClick={() => acknowledge(item)}>Acknowledge alert</button>}</div></li>)}</ol></> : <DataState state="empty" title="No alerts in this view" description="Check filters and source freshness. An empty alert list does not confirm operational health." onRetry={() => setParams(new URLSearchParams())} />}</Panel>}
    <p className="incident-demo-note">{incidents.filter(item => item.status !== 'resolved' && item.status !== 'closed').length} active incident records in the local demo repository. Alert acknowledgement leaves those records unchanged.</p>
  </div>;
}
