import { ArrowRight, ChevronRight, Clock3, RefreshCw, ShieldAlert } from 'lucide-react';
import { useRef } from 'react';
import { Link, useOutletContext, useSearchParams } from 'react-router';
import { useOperations } from '../../app/operations';
import type { ShellOverlay } from '../../app/ShellOverlays';
import { inScope, utcTime } from '../../domain/operations';
import { DataState, Notice } from '../../shared/operational-ui';
import { AttentionQueue } from './AttentionQueue';
import { AccountabilityPanel, ActivityPanel, LocationsPanel, MovementPanel, ResourcesPanel } from './CommandPanels';
import { IssueDetail } from './IssueDetail';

export function CommandPage() {
  const { snapshot, loading, error, offline, scope, setScope, scenario, setScenario, refresh } = useOperations();
  const { openOverlay } = useOutletContext<{ openOverlay: (panel: ShellOverlay) => void }>();
  const [params, setParams] = useSearchParams();
  const view = ['overview', 'attention', 'activity'].includes(params.get('view') ?? '') ? params.get('view')! : 'overview';
  const selected = snapshot?.attention.find(item => item.id === params.get('issue'));
  const locations = snapshot?.locations.filter(item => inScope({ locationId: item.id, expeditionId: item.expeditionId }, scope)) ?? [];
  const attention = snapshot?.attention.filter(item => inScope(item, scope)) ?? [];
  const critical = snapshot?.attention.find(item => item.severity === 'critical');
  const exceptions = locations.reduce((total, item) => total + item.overdue, 0);
  const issueOpener = useRef<HTMLElement | null>(null);
  function inspect(id: string) { issueOpener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null; setParams(previous => { const next = new URLSearchParams(previous); next.set('issue', id); return next; }); }
  function close() {
    const id = selected?.id;
    setParams(previous => { const next = new URLSearchParams(previous); next.delete('issue'); return next; });
    requestAnimationFrame(() => {
      const target = issueOpener.current?.isConnected ? issueOpener.current : id ? document.getElementById(`issue-${id}`) : null;
      (target ?? document.getElementById(`tab-${view}`))?.focus({ preventScroll: true });
    });
  }
  function selectView(nextView: string) { setParams(previous => { const next = new URLSearchParams(previous); next.set('view', nextView); next.delete('issue'); return next; }); }
  const tabs = [{ id: 'overview', label: 'Overview' }, { id: 'attention', label: 'Attention queue', count: attention.length }, { id: 'activity', label: 'Activity' }];
  const blocked = !snapshot || scenario === 'loading' || scenario === 'denied';
  return <div className="command-workspace"><div className="command-heading"><div><p className="op-breadcrumb">Overview<ChevronRight size={12} aria-hidden="true" />Command Center</p><h1>Command center</h1><p>{scope.expedition === 'all' ? 'Your operational picture across permitted expeditions.' : snapshot?.expeditions.find(item => item.id === scope.expedition)?.name ?? 'Selected expedition'}{scope.location !== 'all' && ` · ${locations[0]?.name ?? 'Selected location'}`}</p></div><div className="command-heading__actions"><Link className="op-button" to="/app/lookup">Identifier lookup<ArrowRight size={14} aria-hidden="true" /></Link><button type="button" className="op-icon-button" aria-label="Refresh command snapshot" onClick={refresh} disabled={loading || offline}><RefreshCw size={16} aria-hidden="true" className={loading ? 'is-spinning' : ''} /></button></div></div>
    <div className="snapshot-line"><Clock3 size={13} aria-hidden="true" /><span>{snapshot ? `Snapshot: 29 Sep 2026, ${utcTime(snapshot.capturedAt)} UTC` : 'Snapshot pending'}</span><span className="snapshot-coverage">{snapshot ? `${snapshot.locations.filter(item => item.status !== 'stale').length} current · ${snapshot.locations.filter(item => item.status === 'stale').length} stale${scenario === 'partial' ? ' · 1 unavailable' : ''}` : 'Coverage unverified'}</span></div>
    {!blocked && critical && <div className="critical-banner"><span className="critical-banner__symbol"><ShieldAlert size={20} aria-hidden="true" /></span><div><strong>{critical.title}</strong><p>{critical.id} · {snapshot?.locations.find(item => item.id === critical.locationId)?.name ?? 'Location unknown'} · Response lead: {critical.owner}</p></div><span className="critical-label">CRITICAL</span><button type="button" onClick={() => inspect(critical.id)}>Open response<ArrowRight size={15} aria-hidden="true" /></button></div>}
    {offline && <Notice status="offline">Offline. Showing the last received fixture; updates have not been delivered to headquarters.</Notice>}
    {scenario === 'stale' && <Notice status="stale">All displayed datasets are stale. Last successful fixture exchange: 06:38 UTC. Refresh before operational decisions.</Notice>}
    {scenario === 'partial' && <Notice status="partial">2 of 3 locations available. Himadri coverage is unavailable; summary counts are partial.</Notice>}
    {scenario === 'syncing' && <Notice status="syncing">Simulated exchange in progress. Existing rows and timestamps are retained.</Notice>}
    {scenario === 'failed' && <Notice status="failed">Demo exchange failed. 2 operations remain pending. <button className="text-link" type="button" onClick={() => openOverlay('sync')}>Inspect delivery</button></Notice>}
    {error && snapshot && !blocked && <Notice status="warning">{error} Previous snapshot retained. <button className="text-link" type="button" onClick={() => setScenario('normal')}>Retry refresh</button></Notice>}
    {blocked ? <DataState state={scenario === 'denied' ? 'denied' : error && !loading ? 'error' : 'loading'} description={scenario === 'denied' ? 'The fixture is unavailable for this preview state. Choose another demo state to recover.' : error ?? 'Loading scoped records and coverage. No health assessment is available yet.'} onRetry={error && scenario !== 'denied' ? () => setScenario('normal') : undefined} /> : snapshot.locations.length === 0 ? <DataState state="empty" description="No locations have been configured in this demo state. Select Normal snapshot in Demo states to restore the fixture." /> : <>
    <section className="mission-status-strip" aria-label="Operational priorities"><button type="button" onClick={() => openOverlay('emergency')}><span className="summary-number summary-number--critical">{snapshot.attention.filter(item => item.severity === 'critical').length}</span><span><strong>Critical incident</strong><small>Across all permitted locations</small></span><ChevronRight size={15} aria-hidden="true" /></button><button type="button" onClick={() => { selectView('attention'); }}><span className="summary-number summary-number--warning">{exceptions}</span><span><strong>Accountability exceptions</strong><small>Personnel overdue in this scope</small></span><ChevronRight size={15} aria-hidden="true" /></button><button type="button" onClick={() => document.getElementById('location-readiness')?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })}><span className="summary-number">{locations.filter(item => item.status !== 'healthy').length}</span><span><strong>Locations requiring review</strong><small>Risks or stale reporting</small></span><ChevronRight size={15} aria-hidden="true" /></button></section>
    <div className="command-tabs" role="tablist" aria-label="Command Center views">{tabs.map((tab, index) => <button key={tab.id} id={`tab-${tab.id}`} role="tab" type="button" aria-selected={view === tab.id} aria-controls="command-view" tabIndex={view === tab.id ? 0 : -1} onClick={() => selectView(tab.id)} onKeyDown={event => {
      const next = event.key === 'ArrowRight' ? (index + 1) % tabs.length : event.key === 'ArrowLeft' ? (index + tabs.length - 1) % tabs.length : event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : -1;
      if (next >= 0) { event.preventDefault(); selectView(tabs[next]!.id); document.getElementById(`tab-${tabs[next]!.id}`)?.focus(); }
    }}>{tab.label}{tab.count !== undefined && <span>{tab.count}</span>}</button>)}</div>
    <div id="command-view" role="tabpanel" aria-labelledby={`tab-${view}`} className={`command-layout ${selected ? 'command-layout--detail' : ''}`}><div className="command-primary">{view === 'activity' ? <ActivityPanel /> : <AttentionQueue inspect={inspect} expanded={view === 'attention'} />}{view === 'overview' && <><div id="location-readiness"><LocationsPanel locations={locations} selectLocation={id => setScope({ location: id })} /></div><MovementPanel inspect={inspect} /><ActivityPanel /></>}</div><div className="command-rail">{selected ? <IssueDetail item={selected} close={close} /> : <><AccountabilityPanel locations={locations} inspect={inspect} /><ResourcesPanel />{locations.some(item => item.id === 'bharati') && <div className="rail-context"><p>Mission dependencies</p><strong>CG-047 <ChevronRight size={12} aria-hidden="true" /> Calibration <ChevronRight size={12} aria-hidden="true" /> Sampling</strong><button className="text-link" type="button" onClick={() => inspect('OP-402')}>Inspect the blocking prerequisite<ArrowRight size={14} aria-hidden="true" /></button></div>}</>}</div></div>
    </>}
  </div>;
}
