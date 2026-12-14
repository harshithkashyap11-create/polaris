import { useState, useSyncExternalStore } from 'react';
import { ArrowRight, LogOut, Search } from 'lucide-react';
import { useNavigate } from 'react-router';
import { navigationFor, modulePath } from './navigation';
import { useSession } from './session';
import { useOperations } from './operations';
import { canViewCommand, roleLabels } from '../domain/models';
import { utcTime } from '../domain/operations';
import { DataState, Overlay, Status } from '../shared/operational-ui';
import { demoIncidentRepository } from '../data/incidents';
import { incidentTime, relativeAge } from '../domain/incidents';

export type ShellOverlay = 'search' | 'alerts' | 'emergency' | 'sync' | 'profile' | null;
export function ShellOverlays({ panel, setPanel }: { panel: ShellOverlay; setPanel: (panel: ShellOverlay) => void }) {
  const { session, signOut } = useSession();
  const { expeditionIndex, snapshot, scope, offline, scenario, loading, refresh } = useOperations();
  const [query, setQuery] = useState('');
  const { alerts } = useSyncExternalStore(demoIncidentRepository.subscribe, demoIncidentRepository.snapshot);
  const navigate = useNavigate();
  if (!session) return null;
  const commandAllowed = canViewCommand(session.role);
  const scopeQuery = new URLSearchParams();
  if (scope.expedition !== 'all') scopeQuery.set('expedition', scope.expedition);
  if (scope.location !== 'all') scopeQuery.set('location', scope.location);
  function openIssue(id: string) {
    if (id.startsWith('INC-')) navigate(`/app/people/incidents/${id}`);
    else { scopeQuery.set('issue', id); navigate(`/app/command?${scopeQuery}`); }
    setPanel(null);
  }
  function openAlert(sourceType: string, sourceId: string, incidentId: string | null) {
    if (incidentId) navigate(`/app/people/incidents/${incidentId}`);
    else if (sourceType === 'Resource') navigate('/app/resources?section=Survival%20Runway');
    else if (sourceType === 'PolarSync') navigate('/app/sync');
    else if (sourceType === 'Check-in') navigate('/app/people/check-ins/overdue');
    else { scopeQuery.set('issue', sourceId); navigate(`/app/command?${scopeQuery}`); }
    setPanel(null);
  }
  const titles = { search: 'Search workspace', alerts: 'Operational alerts', emergency: 'Critical incidents', sync: 'PolarSync status', profile: 'Your workspace' };
  const descriptions = { search: 'Find a workspace or inspect a permitted operational record.', alerts: 'Attention signals across all permitted locations. Acknowledgement does not clear the source.', emergency: 'Critical incidents stay visible across location filters. This is a fictional operational snapshot.', sync: 'Connectivity, delivery and freshness are separate. This preview does not run a real synchronization service.', profile: 'Demo identity and session. Role selection does not grant production permissions.' };
  const title = panel ? titles[panel] : '';
  const issues = commandAllowed ? snapshot?.attention.filter(item => panel !== 'emergency' || item.severity === 'critical') ?? [] : [];
  const searchResults = [
    ...navigationFor(session.role).map(item => ({ id: item.id, title: item.label, detail: 'Workspace', to: modulePath(item.id, session.role) })),
    ...(expeditionIndex ?? []).map(item => ({ id: item.id, title: item.name, detail: item.id + ' · Expedition', to: '/app/expeditions/' + encodeURIComponent(item.id) + '/overview' })),
    { id: 'lookup', title: 'Identifier lookup', detail: 'Cargo, container or asset', to: '/app/lookup' },
    ...(commandAllowed ? (snapshot?.attention ?? []).map(item => ({ id: item.id, title: `${item.id} · ${item.title}`, detail: item.owner, to: item.kind === 'incident' ? `/app/people/incidents/${item.id}` : `/app/command?issue=${item.id}` })) : []),
  ].filter(item => `${item.title} ${item.detail}`.toLowerCase().includes(query.toLowerCase()));
  return <Overlay open={panel !== null} onOpenChange={open => { if (!open) setPanel(null); }} title={title} description={panel ? descriptions[panel] : ''} sheet={panel !== 'search'}>
    {panel === 'search' && <><label className="command-input"><Search size={18} aria-hidden="true" /><span className="sr-only">Search destinations and records</span><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search destinations, incidents, identifiers…" /></label><div className="command-results" aria-label="Search results">{searchResults.map(item => <button type="button" key={item.id} onClick={() => { navigate(item.to); setPanel(null); setQuery(''); }}><span>{item.title}<small>{item.detail}</small></span><ArrowRight size={16} aria-hidden="true" /></button>)}{searchResults.length === 0 && <DataState state="empty" title="No matching destinations or records" description={offline ? 'Search covers this demo snapshot only. Other records are unavailable offline.' : 'Try a workspace name or use identifier lookup for an exact cargo code.'} />}</div><p className="overlay-footnote">Esc to close · Tab to move through results · Enter to open</p></>}
    {panel === 'emergency' && <div className="alert-list">{issues.map(item => <button type="button" key={item.id} onClick={() => openIssue(item.id)}><div><Status status={item.severity} /><span className="mono">{item.id}</span></div><strong>{item.title}</strong><p>{snapshot?.locations.find(location => location.id === item.locationId)?.name ?? 'Location unknown'} · {item.owner} · reported {relativeAge(item.observedAt)} ago</p><span className="text-link">Open incident response<ArrowRight size={14} aria-hidden="true" /></span></button>)}{issues.length === 0 && <DataState state="empty" title={commandAllowed ? 'No critical incidents in this snapshot' : 'Critical incident entry is outside your demo role'} description="This is a fictional snapshot, not confirmation of live mission conditions." />}</div>}
    {panel === 'alerts' && <div className="alert-list">{(commandAllowed ? alerts.filter(item => !item.clearedAt) : []).map(item => <button type="button" key={item.id} onClick={() => openAlert(item.sourceType, item.sourceId, item.incidentId)}><div><Status status={item.severity === 'critical' ? 'critical' : item.severity === 'low' ? 'informational' : 'warning'} label={item.severity} /><span className="mono">{item.id}</span></div><strong>{item.title}</strong><p>{item.locationLabel ?? 'Location unknown'} · {item.owner ?? 'Unassigned'} · observed {incidentTime(item.observedAt)}</p><span className="text-link">Inspect {item.sourceType.toLowerCase()} source<ArrowRight size={14} aria-hidden="true" /></span></button>)}{!commandAllowed && <DataState state="empty" title="Alert tray is outside your demo role" description="Use the Alerts workspace for records in your assigned scope." />}<button type="button" onClick={() => { navigate('/app/alerts'); setPanel(null); }}><strong>Open Alerts workspace</strong><span className="text-link">Review acknowledgement and source state<ArrowRight size={14} aria-hidden="true" /></span></button></div>}
    {panel === 'sync' && <div className="sync-detail"><Status status={offline ? 'offline' : scenario === 'failed' ? 'failed' : scenario === 'syncing' ? 'syncing' : 'pending'} label={offline ? 'Device offline' : scenario === 'failed' ? 'Exchange failed' : scenario === 'syncing' ? 'Simulated exchange in progress' : 'Device online · 2 pending'} />
      <dl className="op-facts"><div><dt>Last successful exchange</dt><dd>{snapshot ? `${utcTime(snapshot.lastSync)} UTC · 29 Sep 2026` : 'Not yet available'}</dd></div><div><dt>This device’s pending operations</dt><dd>{snapshot?.pendingOperations ?? 'Unknown'} · simulated</dd></div><div><dt>Last reported station failures</dt><dd>{snapshot?.failedOperations ?? 'Unknown'} · remote queue now unknown</dd></div><div><dt>Data coverage</dt><dd>{snapshot?.locations.length ?? 0} locations in fixture snapshot</dd></div><div><dt>Local persistence</dt><dd>Operational outbox not implemented</dd></div></dl>
      <p className="overlay-footnote">Refreshing loads a fixture. It does not deliver operations, resolve custody conflicts, or notify headquarters.</p><button type="button" className="op-button" onClick={refresh} disabled={loading || offline}>{loading ? 'Refreshing…' : 'Refresh demo snapshot'}</button><button type="button" className="op-button" onClick={() => { navigate('/app/sync'); setPanel(null); }}>Open PolarSync workspace <ArrowRight size={14} aria-hidden="true" /></button>{offline && <p className="overlay-footnote">Reconnect before refreshing. Available fixture rows remain readable.</p>}
    </div>}
    {panel === 'profile' && <div className="profile-detail"><div className="profile-person"><span className="op-avatar">{session.name.split(' ').map(word => word[0]).slice(0, 2).join('')}</span><div><strong>{session.name}</strong><p>{roleLabels[session.role]}</p></div></div><dl className="op-facts"><div><dt>Session</dt><dd>Fictional demo · no authentication</dd></div><div><dt>Organization context</dt><dd>NCPOR / MoES SIH problem statement</dd></div><div><dt>Operational time display</dt><dd>UTC</dd></div></dl><button className="op-button" type="button" onClick={async () => { setPanel(null); navigate('/?sun=set'); await signOut(); }}><LogOut size={16} aria-hidden="true" />Exit demo</button></div>}
  </Overlay>;
}
