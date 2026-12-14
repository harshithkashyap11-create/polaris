import { ArrowRight, ChevronRight, RefreshCw, Search, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { useOperations } from '../../app/operations';
import type { ServiceError } from '../../data/contracts';
import type { Role } from '../../domain/models';
import { checkInLabels, personnelTime, type Accountability, type CheckIn, type CheckInWindow, type Freshness, type PageResult, type PersonnelOptions } from '../../domain/personnel';
import { DataState, Notice, Status } from '../../shared/operational-ui';
import { usePersonnelQuery } from './usePersonnel';

export function peopleLink(path = '', extra?: Record<string, string>) {
  const current = new URLSearchParams(window.location.search);
  const params = new URLSearchParams();
  for (const key of ['expedition', 'location', 'scenario']) { const value = current.get(key); if (value) params.set(key, value); }
  Object.entries(extra ?? {}).forEach(([key, value]) => { if (value) params.set(key, value); });
  return '/app/people' + (path ? '/' + path : '') + (params.size ? '?' + params : '');
}
export function personnelIncidentLink(id: string, _role?: Role) {
  void _role;
  const params = new URLSearchParams(peopleLink().split('?')[1]);
  return `/app/people/incidents${id ? '/' + encodeURIComponent(id) : ''}${params.size ? '?' + params : ''}`;
}
export function PeopleHeading({ title, description, active, children, refresh, loading }: { title: string; description: string; active: 'overview' | 'personnel' | 'check-ins'; children?: ReactNode; refresh: () => void; loading: boolean }) {
  return <><div className="command-heading"><div><p className="op-breadcrumb">Operations<ChevronRight size={12} aria-hidden="true" />People & Safety</p><h1>{title}</h1><p>{description}</p></div><div className="command-heading__actions">{children}<button className="op-icon-button" type="button" aria-label={'Refresh ' + title.toLowerCase()} disabled={loading} onClick={refresh}><RefreshCw size={16} aria-hidden="true" /></button></div></div>
    <nav className="people-context" aria-label="People and Safety navigation"><Link aria-current={active === 'overview' ? 'page' : undefined} to={peopleLink()}>Overview</Link><Link aria-current={active === 'personnel' ? 'page' : undefined} to={peopleLink('personnel')}>Personnel & Teams</Link><Link aria-current={active === 'check-ins' ? 'page' : undefined} to={peopleLink('check-ins')}>Check-ins</Link><Link to={personnelIncidentLink('')}>Incidents<ArrowRight size={12} aria-hidden="true" /></Link></nav></>;
}
export function PeopleNotices({ error, retry, capturedAt }: { error?: ServiceError; retry: () => void; capturedAt?: string }) {
  const { scenario, offline } = useOperations();
  return <>
    {offline && <Notice status="offline">Offline · Retained fictional roster. Permitted check-ins can be saved on this device; assignment changes require a connection. Local reports have no server receipt.</Notice>}
    {scenario === 'stale' && <Notice status="stale">Personnel and accountability data are stale. Current safety cannot be established from this retained snapshot.</Notice>}
    {scenario === 'partial' && <Notice status="partial">Maitri accountability coverage is unverified. Unknown data does not mean a missed report or a completed check-in.</Notice>}
    {scenario === 'failed' && <Notice status="failed">Simulated sync failure. Existing local reports remain pending; saving will preserve your input and report failure.</Notice>}
    {scenario === 'syncing' && <Notice status="syncing">Simulated exchange in progress. No report has received a new server confirmation.</Notice>}
    {error && <Notice status="warning">{error.message}<button className="text-link" type="button" onClick={retry}>Retry personnel read</button></Notice>}
    {capturedAt && <p className="snapshot-line">Fictional roster subset · Snapshot {personnelTime(capturedAt)} · No live connection</p>}
  </>;
}
export function PeopleReadState({ loading, error, title, retry }: { loading: boolean; error?: ServiceError; title: string; retry: () => void }) {
  return <DataState state={error?.code === 'forbidden' ? 'denied' : error?.code === 'not_found' ? 'empty' : loading ? 'loading' : 'error'} title={error?.code === 'forbidden' ? 'Personnel access unavailable' : error?.code === 'not_found' ? 'Personnel record unavailable' : loading ? 'Loading ' + title : 'Could not load ' + title} description={error?.message ?? 'Loading operational identities and accountability observations.'} onRetry={error?.code !== 'forbidden' && error?.code !== 'not_found' && !loading ? retry : undefined} />;
}
export function CheckInStatus({ window, pending, freshness }: { window: CheckInWindow | null; pending?: CheckIn | null; freshness?: Freshness }) {
  const state = window?.state ?? 'unknown';
  const tone = state === 'completed' ? 'complete' : state === 'overdue' ? 'overdue' : state === 'missed' ? 'warning' : state === 'unknown' ? 'informational' : 'pending';
  return <div className="people-state"><Status status={tone} label={checkInLabels[state]} subtle />{window?.overdueMinutes !== null && window?.overdueMinutes !== undefined && <small>{window.overdueMinutes} min {state === 'missed' ? 'past expected · window closed' : 'overdue'} at snapshot</small>}{pending && <small><Status status="pending" label="Recorded locally · pending sync" subtle /></small>}{freshness && freshness !== 'current' && <small><Status status={freshness === 'stale' ? 'stale' : 'partial'} label={freshness === 'stale' ? 'Stale observation' : 'Unverified coverage'} subtle /></small>}</div>;
}
export function Delivery({ record }: { record: CheckIn | null }) {
  return <Status status={record?.delivery === 'pending' ? 'pending' : 'informational'} label={record ? record.delivery === 'pending' ? 'Pending sync' : 'Fixture receipt' : 'No receipt supplied'} subtle />;
}
export function ObservationTime({ value }: { value: string | null }) {
  if (!value) return <>Not supplied</>;
  const full = personnelTime(value);
  return <time dateTime={value} title={full}>{personnelTime(value, false)}<small>{full.split(',')[0]}</small></time>;
}
export function AccountabilityStrip({ summary, personnel = false, uncertain = false }: { summary: Accountability; personnel?: boolean; uncertain?: boolean }) {
  const metrics = personnel ? [ ['Roster', summary.total, 'personnel'], ['Deployed', summary.deployed, 'personnel?status=deployed'], ['Assigned', summary.assigned, 'assignments'], ['Overdue', summary.overdue, 'check-ins/overdue'], ['Missed', summary.missed, 'check-ins/missed'], ['Pending sync', summary.pending, 'check-ins/pending'], ['Stale', summary.stale, 'personnel?freshness=stale'] ] as const : [ ['Expected', summary.expected, 'check-ins/expected'], ['Completed', summary.completed, 'check-ins/completed'], ['Overdue', summary.overdue, 'check-ins/overdue'], ['Missed', summary.missed, 'check-ins/missed'], ['Pending sync', summary.pending, 'check-ins/pending'], ['Stale', summary.stale, 'check-ins/stale'], ['Unknown', summary.unknown, 'personnel?state=unknown'] ] as const;
  return <div className="people-summary" aria-label="Accountability summary">{metrics.map(([label, value, target]) => {
    const [path, raw] = target.split('?');
    return <Link key={label} to={peopleLink(path, Object.fromEntries(new URLSearchParams(raw)))} className={['Overdue', 'Missed', 'Stale'].includes(label) && value ? 'people-summary--attention' : ''}><span>{label}{uncertain ? ' · snapshot' : ''}</span><strong>{value}</strong></Link>;
  })}</div>;
}
export function PersonnelFilters({ options, mode = 'personnel', fixedState = false, fixedSync = false, fixedFreshness = false }: { options: PersonnelOptions; mode?: 'personnel' | 'check-ins' | 'history' | 'teams' | 'activity'; fixedState?: boolean; fixedSync?: boolean; fixedFreshness?: boolean }) {
  const { query, change, clear, active, params } = usePersonnelQuery();
  const select = (key: string, label: string, values: { id: string; name: string }[], value: string) => <label><span className="sr-only">{label}</span><select aria-label={label} value={value} onChange={event => change(key, event.target.value)}><option value="">{label.replace('Filter ', 'All ')}</option>{values.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>;
  const stateOptions = Object.entries(checkInLabels).map(([id, name]) => ({ id, name }));
  const filterNames: Record<string, string> = { q: 'Search', team: 'Team', role: 'Role', state: 'Check-in state', status: 'Operational status', sync: 'Delivery', freshness: 'Freshness', person: 'Person', from: 'From', until: 'Through', method: 'Method' };
  function valueLabel(key: string) { const value = params.get(key)!; return (key === 'team' ? options.teams : key === 'role' ? options.roles : key === 'state' ? stateOptions : []).find(item => item.id === value)?.name ?? value; }
  return <><div className="people-filters"><label className="people-search"><Search size={15} aria-hidden="true" /><span className="sr-only">Search {mode === 'check-ins' ? 'check-ins' : mode}</span><input value={query.q} onChange={event => change('q', event.target.value)} placeholder="Search name, ID, role, team or expedition…" /></label>
    {mode !== 'activity' && select('team', 'Filter teams', options.teams, query.team)}
    {['personnel', 'check-ins'].includes(mode) && <>{select('role', 'Filter roles', options.roles, query.role)}{!fixedState && select('state', 'Filter check-in states', stateOptions, query.state)}</>}
    {mode === 'history' && <><label>From<input aria-label="History from date" type="date" value={query.from} onChange={event => change('from', event.target.value)} /></label><label>Through<input aria-label="History through date" type="date" value={query.until} onChange={event => change('until', event.target.value)} /></label>{select('method', 'Filter methods', [{ id: 'operator', name: 'Operator' }, { id: 'manual', name: 'Manual / self' }], query.method)}</>}
    {mode !== 'teams' && mode !== 'activity' && <details className="people-more-filters"><summary>More filters</summary><div>
      {mode === 'personnel' && select('status', 'Filter operational statuses', Object.entries({ active: 'Active', deployed: 'Deployed', planned: 'Planned', unavailable: 'Unavailable', inactive: 'Inactive', archived: 'Archived' }).map(([id, name]) => ({ id, name })), query.status)}
      {!fixedSync && select('sync', 'Filter delivery states', [{ id: 'pending', name: 'Pending sync' }, { id: 'fixture', name: 'Fixture receipt / no local report' }], query.sync)}
      {mode !== 'history' && !fixedFreshness && select('freshness', 'Filter freshness', [{ id: 'stale', name: 'Stale' }, { id: 'unknown', name: 'Unknown' }, { id: 'current', name: 'Current fixture' }], query.freshness)}
    </div></details>}
  </div>{active.length > 0 && <div className="people-active-filters" aria-label={`Active filters, ${active.length}`}><span>{active.length} active</span>{active.map(key => <button key={key} type="button" onClick={() => change(key, '')} aria-label={'Remove ' + filterNames[key] + ' filter'}>{filterNames[key]}: {valueLabel(key)}<X size={12} aria-hidden="true" /></button>)}<button className="text-link" type="button" onClick={clear}>Clear filters</button></div>}</>;
}
export function PeoplePagination({ result }: { result: Pick<PageResult<unknown>, 'total' | 'page' | 'pages'> }) {
  const { change } = usePersonnelQuery();
  return <div className="people-table-footer"><span role="status">{result.total} record{result.total === 1 ? '' : 's'} · Fictional demo data</span><div><button className="op-button" type="button" disabled={result.page <= 1} onClick={() => change('page', String(result.page - 1))}>Previous</button><span>Page {result.page} of {result.pages}</span><button className="op-button" type="button" disabled={result.page >= result.pages} onClick={() => change('page', String(result.page + 1))}>Next</button></div></div>;
}
