import { ArrowRight, ChevronRight, Plus, RefreshCw, Search, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useOperations } from '../../app/operations';
import { useSession } from '../../app/session';
import { expeditionCapabilities, expeditionLink, lifecycleLabels, lifecycleTone, operationalDate, type ExpeditionSummary } from '../../domain/expeditions';
import { DataState, DataTable, Panel, Status, type TableColumn } from '../../shared/operational-ui';
import { ExpeditionNotices, ExpeditionReadState } from './ExpeditionUI';
import { planningDraftKey, useExpeditionRead } from './useExpeditions';

const views = [{ id: 'all', name: 'All expeditions' }, { id: 'active', name: 'Active' }, { id: 'upcoming', name: 'Upcoming' }, { id: 'completed', name: 'Completed' }, { id: 'archived', name: 'Archived' }];
const filterKeys = ['q', 'lifecycle', 'destination', 'lead', 'risk', 'sync', 'from', 'until'];
const riskOrder: Record<string, number> = { critical: 0, emergency: 0, blocked: 1, warning: 2, stale: 3, pending: 4, healthy: 5, normal: 5, complete: 6 };
export function ExpeditionsPage() {
  const { session } = useSession();
  const { scope, offline, scenario, setScenario } = useOperations();
  const { data, loading, error, refresh } = useExpeditionRead<ExpeditionSummary[]>('list');
  const [params, setParams] = useSearchParams();
  const queryRef = useRef(params);
  useEffect(() => { queryRef.current = params; }, [params]);
  if (!session) return null;
  let hasDraft = false;
  try { hasDraft = !!localStorage.getItem(planningDraftKey(session.id)); } catch { /* Draft availability is unknown without storage access. */ }
  const view = views.some(item => item.id === params.get('view')) ? params.get('view')! : 'all';
  const q = params.get('q') ?? '';
  const sort = params.get('sort') ?? 'risk';
  const descending = params.get('direction') === 'desc';
  const records = data?.filter(item => (scope.expedition === 'all' || item.id === scope.expedition) && (scope.location === 'all' || item.destinationIds.includes(scope.location))) ?? [];
  const visibleView = (record: ExpeditionSummary, selected: string) => selected === 'archived' ? record.archived : !record.archived && (selected === 'all' || selected === 'active' && record.lifecycle === 'active' || selected === 'upcoming' && ['draft', 'preparing'].includes(record.lifecycle) || selected === 'completed' && ['closed', 'cancelled'].includes(record.lifecycle));
  const filtered = records.filter(item => visibleView(item, view) &&
    [item.name, item.id, item.lead, ...item.destinationNames].join(' ').toLowerCase().includes(q.toLowerCase()) &&
    (!params.get('lifecycle') || item.lifecycle === params.get('lifecycle')) &&
    (!params.get('destination') || item.destinationNames.includes(params.get('destination')!)) &&
    (!params.get('lead') || item.lead === params.get('lead')) &&
    (!params.get('risk') || (params.get('risk') === 'blockers' ? item.blockers > 0 : ['critical', 'warning', 'blocked'].includes(item.health))) &&
    (!params.get('sync') || item.sync === params.get('sync')) &&
    (!params.get('from') || !!item.endDate && item.endDate >= params.get('from')!) &&
    (!params.get('until') || !!item.startDate && item.startDate <= params.get('until')!));
  const sorted = [...filtered].sort((a, b) => {
    const value = sort === 'name' ? a.name.localeCompare(b.name) : sort === 'start' ? a.startDate.localeCompare(b.startDate) : sort === 'updated' ? a.updatedAt.localeCompare(b.updatedAt) : (riskOrder[a.health] ?? 4) - (riskOrder[b.health] ?? 4);
    return (descending ? -value : value) || a.id.localeCompare(b.id);
  });
  const pageCount = Math.max(1, Math.ceil(sorted.length / 10));
  const page = Math.min(pageCount, Math.max(1, Number(params.get('page')) || 1));
  function change(key: string, value: string) {
    const next = new URLSearchParams(queryRef.current); if (value) next.set(key, value); else next.delete(key); if (key !== 'page') next.delete('page'); queryRef.current = next; setParams(next, { replace: key === 'q' });
  }
  function clear() { const next = new URLSearchParams(queryRef.current); filterKeys.forEach(key => next.delete(key)); next.delete('page'); queryRef.current = next; setParams(next); }
  function sortColumn(key: string) { const next = new URLSearchParams(queryRef.current); next.set('sort', key); next.set('direction', sort === key && !descending ? 'desc' : 'asc'); queryRef.current = next; setParams(next); }
  const columns: TableColumn<ExpeditionSummary>[] = [
    { id: 'identity', label: 'Expedition / lead', sort: { direction: sort === 'name' ? descending ? 'descending' : 'ascending' : 'none', toggle: () => sortColumn('name') }, render: item => <><Link className="record-link" to={expeditionLink(item.id) + '?' + params}>{item.name}</Link><small>{item.id} · {item.lead || 'Lead not assigned'}</small></> },
    { id: 'lifecycle', label: 'Lifecycle / phase', render: item => <><Status status={lifecycleTone[item.lifecycle]} label={lifecycleLabels[item.lifecycle]} subtle /><small>{item.phase}</small></> },
    { id: 'health', label: 'Assessment', sort: { direction: sort === 'risk' ? descending ? 'descending' : 'ascending' : 'none', toggle: () => sortColumn('risk') }, render: item => <><Status status={scenario === 'stale' ? 'stale' : item.health} subtle /><small>{item.criticalExceptions ? item.criticalExceptions + ' critical exception' : item.blockers ? item.blockers + ' blocker' : 'No recorded blockers'}</small></> },
    { id: 'destination', label: 'Primary base', render: item => <>{item.primaryLocation}<small>{item.destinationNames.length > 1 ? '+' + (item.destinationNames.length - 1) + ' supporting location' : 'Single destination'}</small></> },
    { id: 'dates', label: 'Dates', className: 'exp-registry-secondary', sort: { direction: sort === 'start' ? descending ? 'descending' : 'ascending' : 'none', toggle: () => sortColumn('start') }, render: item => <>{operationalDate(item.startDate)}<small>to {operationalDate(item.endDate)}</small></> },
    { id: 'readiness', label: 'Cargo / resources', className: 'exp-registry-secondary', render: item => <div className="exp-cell-status"><Status status={scenario === 'stale' ? 'stale' : item.cargoStatus} label={'Cargo · ' + (scenario === 'stale' ? 'stale' : item.cargoStatus === 'healthy' ? 'ready' : item.cargoStatus)} subtle /><Status status={scenario === 'stale' ? 'stale' : item.resourceStatus} label={'Resources · ' + (scenario === 'stale' ? 'stale' : item.resourceStatus === 'healthy' ? 'ready' : item.resourceStatus)} subtle /></div> },
    { id: 'update', label: 'Last update / sync', className: 'exp-registry-secondary', render: item => <>{operationalDate(item.updatedAt, true)}<small><Status status={item.localOnly || !item.lastSync ? 'informational' : item.sync} label={item.localOnly || !item.lastSync ? 'Local demo only' : undefined} subtle /></small></> },
    { id: 'action', label: 'Open', render: item => <Link className="op-icon-button" aria-label={'Open ' + item.id} to={expeditionLink(item.id) + '?' + params}><ArrowRight size={15} aria-hidden="true" /></Link> },
  ];
  const activeFilters = filterKeys.filter(key => params.get(key));
  const retry = () => { if (scenario === 'error') setScenario('normal'); else refresh(); };
  return <div className="command-workspace expeditions-workspace">
    <div className="command-heading"><div><p className="op-breadcrumb">Operations<ChevronRight size={12} aria-hidden="true" />Expeditions</p><h1>Expeditions</h1><p>Plan the next mission. Keep active operations in view.</p></div><div className="command-heading__actions">{expeditionCapabilities(session).create && <Link className="op-button exp-primary" to="/app/expeditions/new"><Plus size={15} aria-hidden="true" />Create expedition</Link>}{hasDraft && expeditionCapabilities(session).create && <Link className="op-button" to="/app/expeditions/new">Resume planning draft</Link>}<button className="op-icon-button" type="button" aria-label="Refresh expeditions" disabled={loading || offline} onClick={retry}><RefreshCw size={16} aria-hidden="true" /></button></div></div>
    <ExpeditionNotices error={data ? error : undefined} retry={retry} />
    {!data ? <ExpeditionReadState loading={loading} error={error} title="expedition registry" retry={retry} /> : <>
      <nav className="exp-registry-views" aria-label="Expedition registry views">{views.map(item => <button key={item.id} type="button" aria-current={item.id === view ? 'page' : undefined} className={item.id === view ? 'is-active' : ''} onClick={() => change('view', item.id)}>{item.name}<span>{records.filter(record => visibleView(record, item.id)).length}</span></button>)}</nav>
      {records.some(item => !item.archived && item.criticalExceptions > 0) && <div className="exp-attention-line"><Status status="critical" /><span>{records.filter(item => !item.archived && item.criticalExceptions > 0).length} expedition has an open critical exception.</span><Link className="text-link" to={expeditionLink(records.find(item => !item.archived && item.criticalExceptions > 0)!.id, 'safety')}>Review safety<ArrowRight size={13} aria-hidden="true" /></Link></div>}
      <Panel title="Expedition registry" aside={<span className="exp-muted">{filtered.length} of {records.length} in scope</span>}>
        <div className="exp-filters"><label className="exp-search"><Search size={15} aria-hidden="true" /><span className="sr-only">Search expeditions</span><input value={q} onChange={event => change('q', event.target.value)} placeholder="Search name, code, lead or station…" /></label>
          <label><span className="sr-only">Filter expedition lifecycle</span><select value={params.get('lifecycle') ?? ''} onChange={event => change('lifecycle', event.target.value)}><option value="">All lifecycles</option>{Object.entries(lifecycleLabels).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
          <label><span className="sr-only">Filter expedition destination</span><select value={params.get('destination') ?? ''} onChange={event => change('destination', event.target.value)}><option value="">All destinations</option>{[...new Set(records.flatMap(item => item.destinationNames))].sort().map(name => <option key={name}>{name}</option>)}</select></label>
          <label><span className="sr-only">Filter expedition attention</span><select value={params.get('risk') ?? ''} onChange={event => change('risk', event.target.value)}><option value="">Any assessment</option><option value="attention">Requires attention</option><option value="blockers">Has blockers</option></select></label>
          <details className="exp-more-filters"><summary>More filters{['lead', 'sync', 'from', 'until'].some(key => params.get(key)) ? ' · active' : ''}</summary><div><label>Lead<select value={params.get('lead') ?? ''} onChange={event => change('lead', event.target.value)}><option value="">Any lead</option>{[...new Set(records.map(item => item.lead))].filter(Boolean).map(name => <option key={name}>{name}</option>)}</select></label><label>Sync state<select value={params.get('sync') ?? ''} onChange={event => change('sync', event.target.value)}><option value="">Any sync state</option>{['normal', 'stale', 'partial', 'offline'].map(state => <option key={state}>{state}</option>)}</select></label><label>Dates overlap from<input type="date" value={params.get('from') ?? ''} onChange={event => change('from', event.target.value)} /></label><label>Through<input type="date" value={params.get('until') ?? ''} onChange={event => change('until', event.target.value)} /></label></div></details>
        </div>
        {activeFilters.length > 0 && <div className="exp-active-filters" aria-label="Active expedition filters">{activeFilters.map(key => <button type="button" key={key} onClick={() => change(key, '')} aria-label={'Remove ' + key + ' filter'}>{key}: {params.get(key)}<X size={12} aria-hidden="true" /></button>)}<button type="button" className="text-link" onClick={clear}>Clear filters</button></div>}
        {sorted.length ? <DataTable label="Expedition registry" records={sorted.slice((page - 1) * 10, page * 10)} columns={columns} /> : <DataState state="empty" title={records.length ? 'No expeditions match this view' : 'No expeditions in this scope'} description={records.length ? 'Change the registry view or clear filters to find another expedition.' : 'Choose another permitted scope, or create a mission plan when your role allows it.'} onRetry={activeFilters.length ? clear : undefined} />}
        <div className="exp-table-footer"><span role="status">{filtered.length} expedition{filtered.length === 1 ? '' : 's'} · Fictional demo records</span><label>Sort<select aria-label="Sort expeditions" value={sort} onChange={event => change('sort', event.target.value)}><option value="risk">Assessment</option><option value="name">Name</option><option value="start">Start date</option><option value="updated">Last update</option></select></label>{pageCount > 1 && <div><button className="op-button" type="button" disabled={page === 1} onClick={() => change('page', String(page - 1))}>Previous</button><span>Page {page} / {pageCount}</span><button className="op-button" type="button" disabled={page === pageCount} onClick={() => change('page', String(page + 1))}>Next</button></div>}</div>
      </Panel>
    </>}
  </div>;
}
