import { ArrowRight, ChevronRight, RefreshCw, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useOperations } from '../../app/operations';
import { useSession } from '../../app/session';
import { demoSyncRepository } from '../../data/sync';
import { missionsChanged } from '../../data/missions';
import { canPreviewRetry, syncAge, syncHealth, syncSections, syncStateStatus, syncTime, type SyncDataset, type SyncHistory, type SyncLocation, type SyncOperation, type SyncSection, type SyncSnapshot } from '../../domain/sync';
import { DataState, DataTable, Notice, Overlay, Panel, Status, type TableColumn } from '../../shared/operational-ui';

const sampleLabel = 'Illustrative sync records · no exchange service connected';
function useSyncSnapshot(syncCase: string, missionContext: boolean) {
  const { scenario } = useOperations();
  const { session } = useSession();
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<{ data?: SyncSnapshot; error?: string; key: string }>();
  const key = `${scenario}:${syncCase}:${revision}:${missionContext}`;
  useEffect(() => {
    if (scenario === 'loading') return;
    const controller = new AbortController();
    demoSyncRepository.read(scenario, syncCase, controller.signal, session ?? undefined, missionContext).then(data => setResult({ data, key })).catch((error: Error) => {
      if (error.name !== 'AbortError') setResult(previous => ({ data: scenario === 'denied' ? undefined : previous?.data, error: error.message, key }));
    });
    return () => controller.abort();
  }, [scenario, syncCase, revision, key, session, missionContext]);
  useEffect(() => {
    const changed = () => setRevision(value => value + 1);
    window.addEventListener(missionsChanged, changed); window.addEventListener('storage', changed);
    return () => { window.removeEventListener(missionsChanged, changed); window.removeEventListener('storage', changed); };
  }, []);
  return { data: scenario === 'denied' ? undefined : result?.data, error: result?.key === key ? result.error : undefined, loading: scenario === 'loading' || result?.key !== key, refresh: () => setRevision(value => value + 1) };
}
function Fact({ label, children }: { label: string; children: React.ReactNode }) { return <div><dt>{label}</dt><dd>{children}</dd></div>; }
function Detail({ operation, offline, role, onClose }: { operation?: SyncOperation; offline: boolean; role: NonNullable<ReturnType<typeof useSession>['session']>['role']; onClose: () => void }) {
  const [retry, setRetry] = useState<{ id: string; state: 'idle' | 'confirm' | 'retrying' | 'failed' }>({ id: '', state: 'idle' });
  const retryState = retry.id === operation?.id ? retry.state : 'idle';
  function setRetryState(state: typeof retry.state) { setRetry({ id: operation?.id ?? '', state }); }
  async function previewRetry() { setRetryState('retrying'); await demoSyncRepository.previewRetry(); setRetryState('failed'); }
  return <Overlay open={!!operation} onOpenChange={open => { if (!open) onClose(); }} title={operation ? `${operation.id} · ${operation.kind}` : 'Operation detail'} description="Sample operation evidence. It does not represent a live device outbox or server acknowledgement." sheet>
    {operation && <div className="sync-detail-body"><div className="sync-detail-status"><Status status={retryState === 'retrying' ? 'syncing' : syncStateStatus(operation.state)} label={retryState === 'retrying' ? 'Demo retry in progress' : operation.state === 'pending' ? 'Awaiting remote receipt' : operation.state === 'conflict' ? 'Conflict · review needed' : undefined} /><span>{sampleLabel}</span></div>
      <dl className="sync-facts"><Fact label="Operation">{operation.kind}</Fact><Fact label="Record">{operation.entity}</Fact><Fact label="Module">{operation.module}</Fact><Fact label="Station / scope">{operation.scope}</Fact><Fact label="Recorded locally">{syncTime(operation.createdAt)}</Fact><Fact label="State">{operation.state === 'pending' ? 'Locally completed in this sample; no remote receipt' : operation.state === 'failed' ? 'Sample exchange rejected; original record retained' : operation.state === 'conflict' ? 'Local and server examples differ' : 'Sample exchange underway; no result yet'}</Fact></dl>
      <p className="sync-detail-explanation">{operation.detail}</p>
      {operation.module === 'Check-ins' && <Notice status="pending"><strong>Check-in completed locally · sync pending.</strong> This sample does not confirm that headquarters received it. Do not treat it as a missed check-in solely because delivery is pending.</Notice>}
      {operation.failure && <Notice status="failed"><strong>Reason:</strong> {operation.failure}</Notice>}
      {operation.state === 'conflict' && <><h3>Version comparison</h3><div className="sync-comparison"><div><strong>Local example</strong><span>{operation.localValue}</span><small>{operation.localVersion}</small></div><div><strong>Server example</strong><span>{operation.serverValue}</span><small>{operation.serverVersion}</small></div></div><Notice status="unresolved">No conflict resolver is connected. Preserve both observations and reconcile through the authorized workflow when it exists.</Notice></>}
      {operation.retry && <p className="sync-detail-explanation">{operation.retry}</p>}
      {operation.state === 'failed' && canPreviewRetry(role) && <div className="sync-retry">{retryState === 'idle' && <button className="op-button" type="button" disabled={offline} onClick={() => setRetryState('confirm')}>Preview retry</button>}{retryState === 'confirm' && <div role="group" aria-label="Confirm retry preview"><p>Preview a retry for {operation.id}. This only changes the sample display; it cannot send the operation or confirm delivery.</p><button className="op-button" type="button" onClick={() => setRetryState('idle')}>Cancel</button><button className="op-button exp-primary" type="button" onClick={previewRetry}>Run preview</button></div>}{retryState === 'retrying' && <Status status="syncing" label="Previewing retry" />}{retryState === 'failed' && <Notice status="failed">Preview ended. The sample operation remains failed because no sync transport is connected.</Notice>}{offline && <small>Reconnect before previewing a retry. No real delivery is available in this demo.</small>}</div>}
      <Link className="text-link sync-related-link" to={operation.relatedPath} onClick={onClose}>Open related {operation.module} workspace <ArrowRight size={14} aria-hidden="true" /></Link>
    </div>}
  </Overlay>;
}
export function PolarSyncPage() {
  const { session } = useSession();
  const { offline, scenario, scope, setScenario } = useOperations();
  const [params, setParams] = useSearchParams();
  const syncCase = ['healthy', 'field', 'backlog', 'recovered'].includes(params.get('syncCase') ?? '') ? params.get('syncCase')! : 'mixed';
  const { data, error, loading, refresh } = useSyncSnapshot(syncCase, params.get('module') === 'Mission Operations' || !!params.get('operation')?.startsWith('DEP-'));
  if (!session) return null;
  const section = syncSections.includes(params.get('section') as SyncSection) ? params.get('section') as SyncSection : 'Overview';
  const selected = data?.operations.find(item => item.id === params.get('operation'));
  const scoped = (record: { expeditionId: string; locationId: string }) => (scope.expedition === 'all' || scope.expedition === record.expeditionId) && (scope.location === 'all' || scope.location === record.locationId);
  const operations = data?.operations.filter(scoped) ?? [];
  const datasets = data?.datasets.filter(scoped) ?? [];
  const failures = operations.filter(item => item.state === 'failed');
  const pending = operations.filter(item => item.state === 'pending' || item.state === 'syncing');
  const conflicts = operations.filter(item => item.state === 'conflict');
  const stale = datasets.filter(item => item.freshness === 'stale' || item.freshness === 'partial' || item.freshness === 'unknown');
  const modules = [...new Set([...operations.map(item => item.module), ...stale.map(item => item.module)])].sort();
  const oldestPending = pending.length ? [...pending].sort((a, b) => a.createdAt.localeCompare(b.createdAt))[0] : undefined;
  const health = data ? syncHealth({ ...data, operations, datasets }, offline) : undefined;
  const q = params.get('q') ?? '';
  const moduleFilter = params.get('module') ?? '';
  function change(key: string, value: string) { setParams(previous => { const next = new URLSearchParams(previous); if (value) next.set(key, value); else next.delete(key); if (key === 'section') { next.delete('q'); next.delete('module'); next.delete('operation'); } if (key !== 'page') next.delete('page'); return next; }, { replace: key === 'q' }); }
  function sectionPath(item: SyncSection) { const next = new URLSearchParams(params); next.set('section', item); next.delete('q'); next.delete('module'); next.delete('operation'); next.delete('page'); return `?${next}`; }
  function open(item: SyncOperation) { change('operation', item.id); }
  const filtered = (items: SyncOperation[]) => items.filter(item => (!moduleFilter || item.module === moduleFilter) && `${item.id} ${item.module} ${item.entity} ${item.scope} ${item.kind}`.toLowerCase().includes(q.toLowerCase()));
  const operationColumns: TableColumn<SyncOperation>[] = [
    { id: 'record', label: 'Record / operation', render: item => <><button type="button" className="record-link" onClick={() => open(item)}>{item.entity}</button><small>{item.id} · {item.kind}</small></> },
    { id: 'module', label: 'Module / scope', render: item => <>{item.module}<small>{item.scope}</small></> },
    { id: 'created', label: 'Recorded locally', render: item => syncTime(item.createdAt) },
    { id: 'state', label: 'Exchange state', render: item => <Status status={syncStateStatus(item.state)} label={item.state === 'pending' ? 'Awaiting receipt' : item.state === 'conflict' ? 'Conflict' : undefined} subtle /> },
    { id: 'inspect', label: 'Inspect', render: item => <button type="button" className="text-link" onClick={() => open(item)}>Details <ArrowRight size={13} aria-hidden="true" /></button> },
  ];
  const filters = <div className="sync-filters"><label><Search size={15} aria-hidden="true" /><span className="sr-only">Search sample operations</span><input type="search" value={q} onChange={event => change('q', event.target.value)} placeholder="Search operation, record or station…" /></label><label><span className="sr-only">Filter module</span><select value={moduleFilter} onChange={event => change('module', event.target.value)}><option value="">All modules</option>{[...new Set(operations.map(item => item.module))].sort().map(item => <option key={item}>{item}</option>)}</select></label>{(q || moduleFilter) && <button className="text-link" type="button" onClick={() => { setParams(previous => { const next = new URLSearchParams(previous); next.delete('q'); next.delete('module'); return next; }); }}>Clear filters</button>}</div>;
  function operationPanel(title: string, items: SyncOperation[], emptyTitle: string) { const visible = filtered(items); const pages = Math.max(1, Math.ceil(visible.length / 10)); const page = Math.min(pages, Math.max(1, Number(params.get('page')) || 1)); return <Panel title={title} aside={<span className="panel-count">{visible.length} sample records</span>}>{filters}{visible.length ? <><DataTable label={title} records={visible.slice((page - 1) * 10, page * 10)} columns={operationColumns} />{pages > 1 && <div className="sync-pagination"><span>Page {page} of {pages} · {visible.length} records</span><div><button className="op-button" type="button" disabled={page === 1} onClick={() => change('page', String(page - 1))}>Previous</button><button className="op-button" type="button" disabled={page === pages} onClick={() => change('page', String(page + 1))}>Next</button></div></div>}</> : <DataState state="empty" title={emptyTitle} description={q || moduleFilter ? 'Clear filters to see other sample records.' : 'No records in this sample and scope. This does not establish the state of a live outbox.'} onRetry={q || moduleFilter ? () => { change('q', ''); change('module', ''); } : undefined} />}</Panel>; }
  const datasetColumns: TableColumn<SyncDataset>[] = [
    { id: 'dataset', label: 'Module / dataset', render: item => <><strong>{item.module}</strong><small>{item.name}</small></> },
    { id: 'scope', label: 'Station / scope', render: item => item.scope },
    { id: 'last', label: 'Last successful exchange', render: item => syncTime(item.lastSyncedAt) },
    { id: 'age', label: 'Age at source update', render: item => syncAge(item.lastSyncedAt, data?.capturedAt ?? '') },
    { id: 'freshness', label: 'Freshness', render: item => <Status status={item.freshness === 'unknown' ? 'informational' : item.freshness} label={item.freshness === 'normal' ? 'Reported current' : item.freshness === 'unknown' ? 'Unknown' : undefined} subtle /> },
    { id: 'impact', label: 'Operational meaning', render: item => item.impact },
    { id: 'action', label: 'Open', render: item => <Link className="text-link" to={item.relatedPath}>Module <ArrowRight size={13} aria-hidden="true" /></Link> },
  ];
  const historyColumns: TableColumn<SyncHistory>[] = [
    { id: 'time', label: 'Time', render: item => syncTime(item.at) }, { id: 'event', label: 'Exchange', render: item => <><strong>{item.event}</strong><small>{item.scope}</small></> },
    { id: 'outcome', label: 'Outcome', render: item => <Status status={item.outcome} subtle /> }, { id: 'detail', label: 'Recorded detail', render: item => item.detail },
  ];
  const locationColumns: TableColumn<SyncLocation>[] = [
    { id: 'name', label: 'Source', render: item => item.name }, { id: 'last', label: 'Last report in sample', render: item => syncTime(item.lastReportAt) },
    { id: 'state', label: 'Coverage', render: item => <Status status={item.state === 'unknown' ? 'informational' : item.state} label={item.state === 'normal' ? 'Reported' : item.state === 'unknown' ? 'Unknown' : undefined} subtle /> },
    { id: 'meaning', label: 'Meaning', render: item => item.detail },
  ];
  return <div className="command-workspace sync-workspace">
    <div className="command-heading"><div><p className="op-breadcrumb">Workspace <ChevronRight size={12} aria-hidden="true" /> PolarSync</p><h1>PolarSync</h1><p>Connection, delivery and data freshness for the operational workspace.</p></div><div className="command-heading__actions"><button className="op-icon-button" type="button" aria-label="Reload sample sync snapshot" title="Reload sample sync snapshot" disabled={loading} onClick={refresh}><RefreshCw size={16} aria-hidden="true" /></button></div></div>
    <p className="sync-provenance">{sampleLabel}. Browser connection reflects this device only. Times and remote outcomes below are fictional fixture evidence.</p>
    <nav className="exp-context-tabs sync-tabs" aria-label="PolarSync sections">{syncSections.map(item => <Link key={item} to={sectionPath(item)} className={section === item ? 'is-active' : ''} aria-current={section === item ? 'page' : undefined}>{item}{data && (item === 'Pending operations' || item === 'Failed operations' || item === 'Conflicts' || item === 'Stale data') && <span>{item === 'Pending operations' ? pending.length : item === 'Failed operations' ? failures.length : item === 'Conflicts' ? conflicts.length : stale.length}</span>}</Link>)}</nav>
    {error && <Notice status="failed">{error} <button className="text-link" type="button" onClick={() => { if (scenario === 'error') setScenario('normal'); else refresh(); }}>Restore sample</button></Notice>}
    {!data ? <DataState state={scenario === 'denied' ? 'denied' : error ? 'error' : 'loading'} title={scenario === 'denied' ? 'Sync evidence unavailable' : error ? 'Sync snapshot unavailable' : 'Loading PolarSync'} description={error ?? 'Reading the fictional synchronization snapshot.'} onRetry={error ? () => { if (scenario === 'error') setScenario('normal'); else refresh(); } : undefined} /> : <>
      {loading && <Notice status="syncing">Loading another demo state. The previous sample remains visible until it is replaced.</Notice>}
      <section className="sync-status-strip" aria-label="Synchronization summary"><div><span>Device connection</span><Status status={offline ? 'offline' : 'healthy'} label={offline ? 'Offline' : 'Online'} /><small>Browser signal only</small></div><div><span>Sample sync health</span><Status status={health!.status} label={health!.label} /><small>{offline ? 'Remote state unknown' : 'Fixture assessment'}</small></div><div><span>Waiting</span><strong>{pending.length}</strong><small>Sample operations</small></div><div><span>Failed / conflicts</span><strong>{failures.length} / {conflicts.length}</strong><small>Require review</small></div><div><span>Freshness exceptions</span><strong>{stale.length}</strong><small>Dataset reports</small></div><div><span>Last successful exchange</span><strong className="sync-time-value">{syncTime(data.lastSuccessAt)}</strong><small>From fixture</small></div></section>
      {offline && <Notice status="offline">This device is offline. The sample remains readable, but remote status and delivery cannot be confirmed. No operation is sent by this page.</Notice>}
      {section === 'Overview' && <div className="sync-overview">
        <div className="sync-primary">
          <Panel title="Needs attention" aside={<span className="panel-count">{failures.length + conflicts.length + stale.length} sample signals</span>}>
            <ul className="sync-attention-list">
              {failures.map(item => <li key={item.id}>
                <Status status="failed" />
                <div><strong>{item.entity}</strong><p>{item.failure}</p><small>{item.module} · {item.scope}</small></div>
                <button className="text-link" type="button" onClick={() => open(item)}>Inspect <ArrowRight size={13} aria-hidden="true" /></button>
              </li>)}
              {conflicts.map(item => <li key={item.id}>
                <Status status="unresolved" label="Conflict" />
                <div><strong>{item.entity}</strong><p>Local and server examples differ. No automatic choice is configured.</p><small>{item.module} · {item.scope}</small></div>
                <button className="text-link" type="button" onClick={() => open(item)}>Compare <ArrowRight size={13} aria-hidden="true" /></button>
              </li>)}
              {stale.map(item => <li key={item.id}>
                <Status status={item.freshness === 'unknown' ? 'informational' : item.freshness} label={item.freshness === 'unknown' ? 'Unknown' : undefined} />
                <div><strong>{item.name}</strong><p>{item.impact}</p><small>{item.module} · {item.scope}</small></div>
                <button className="text-link" type="button" onClick={() => change('section', 'Stale data')}>Review <ArrowRight size={13} aria-hidden="true" /></button>
              </li>)}
              {!failures.length && !conflicts.length && !stale.length && <li className="sync-empty-item"><DataState state="empty" title="No sample exceptions" description="The selected fictional snapshot has no reported exceptions. Live service health is not measured." /></li>}
            </ul>
          </Panel>
          {operationPanel('Waiting for exchange', pending, 'No sample operations waiting')}
        </div>
        <aside className="sync-rail">
          <Panel title="Exchange record"><dl className="sync-facts">
            <Fact label="Last attempt">{syncTime(data.lastAttemptAt)}</Fact>
            <Fact label="Last success">{syncTime(data.lastSuccessAt)}</Fact>
            <Fact label="Source update">{syncTime(data.capturedAt)}</Fact>
            <Fact label="Oldest waiting">{oldestPending ? syncTime(oldestPending.createdAt) : 'None in sample'}</Fact>
            <Fact label="Currently syncing">{operations.filter(item => item.state === 'syncing').length} sample operations</Fact>
          </dl></Panel>
          <Panel title="Affected modules"><ul className="sync-breakdown">
            {modules.map(module => <li key={module}><strong>{module}</strong><span>{operations.filter(item => item.module === module).length} operations · {stale.filter(item => item.module === module).length} freshness exceptions</span></li>)}
            {modules.length === 0 && <li>No sample modules affected.</li>}
          </ul></Panel>
          <Panel title="What is safe now"><div className="sync-guidance">
            <p>Read retained demo records and inspect their source times. A locally completed check-in can remain pending without becoming missed.</p>
            <p>Confirm current custody, quantities and personnel assignments through the approved channel before acting on stale or conflicted records.</p>
            <p>No durable outbox, API exchange or remote acknowledgement is connected to this frontend.</p>
          </div></Panel>
        </aside>
      </div>}
      {section === 'Pending operations' && <div className="sync-stack"><Notice status="pending">These rows illustrate operations awaiting delivery. They are not a read of device storage or edits in other modules.</Notice>{operationPanel('Pending operations', pending, 'No sample operations waiting')}</div>}
      {section === 'Failed operations' && <div className="sync-stack"><Notice status="failed">A failed sample exchange retains its original record. Retry preview does not send it to a server.</Notice>{operationPanel('Failed operations', failures, 'No sample failures')}</div>}
      {section === 'Conflicts' && <div className="sync-stack"><Notice status="unresolved">Compare both versions before choosing an operational value. Resolution is unavailable until a server conflict workflow is implemented.</Notice>{operationPanel('Conflicts', conflicts, 'No sample conflicts')}</div>}
      {section === 'Stale data' && <Panel title="Dataset freshness" aside={<span className="panel-count">{datasets.length} datasets in scope</span>}>{datasets.length ? <DataTable label="Dataset freshness" records={datasets} columns={datasetColumns} /> : <DataState state="empty" title="No sample datasets in scope" description="Choose another scope or sample state. Absence of a report is not proof of current data." />}</Panel>}
      {section === 'Sync history' && <Panel title="Sample exchange history" aside={<span className="panel-count">{data.history.length} entries</span>}>{data.history.length ? <DataTable label="Sample exchange history" records={data.history} columns={historyColumns} /> : <DataState state="empty" title="No exchange history" description="No exchange has been reported by this sample. A live history service is not connected." />}</Panel>}
      {section === 'Connectivity' && <div className="sync-stack"><Notice status={offline ? 'offline' : 'informational'}>Device browser signal: {offline ? 'offline' : 'online'}. API reachability, station links and device identities are not measured by this frontend.</Notice><Panel title="Station and source reports" aside={<span className="panel-count">Fictional reports</span>}>{data.locations.length ? <DataTable label="Station and source reports" records={data.locations} columns={locationColumns} /> : <DataState state="empty" title="No source reports" description="Station connectivity is unknown in this sample." />}</Panel></div>}
      <div className="sync-demo-case"><span>Sample condition</span><label><span className="sr-only">Select PolarSync sample condition</span><select value={syncCase} onChange={event => change('syncCase', event.target.value === 'mixed' ? '' : event.target.value)}><option value="mixed">Attention required</option><option value="field">More field work pending</option><option value="backlog">Large pending queue</option><option value="healthy">No exceptions</option><option value="recovered">Exchange recovered</option></select></label><small>Changes the illustrative records only.</small></div>
    </>}
    <Detail operation={selected} offline={offline} role={session.role} onClose={() => change('operation', '')} />
  </div>;
}
