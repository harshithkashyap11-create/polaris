import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import * as Tooltip from '@radix-ui/react-tooltip';
import { Bell, ChevronLeft, ChevronRight, CircleHelp, Globe2, Menu, Search, ShieldAlert, Sun, X } from 'lucide-react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { useSession } from './session';
import { OperationsProvider, useOperations } from './operations';
import { navigationFor, modulePath } from './navigation';
import { ShellOverlays, type ShellOverlay } from './ShellOverlays';
import { canViewCommand, roleLabels } from '../domain/models';
import { demoScenarios, utcTime } from '../domain/operations';
import { Brand } from '../shared/Brand';
import { Hint, Status } from '../shared/operational-ui';
import { demoIncidentRepository } from '../data/incidents';

const mobileQuery = '(max-width: 760px)';
function subscribeViewport(callback: () => void) {
  const media = window.matchMedia(mobileQuery);
  media.addEventListener('change', callback);
  return () => media.removeEventListener('change', callback);
}

function OperationalShell() {
  const { session } = useSession();
  const { snapshot, expeditionIndex, scope, setScope, scenario, setScenario, offline } = useOperations();
  const { alerts } = useSyncExternalStore(demoIncidentRepository.subscribe, demoIncidentRepository.snapshot);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [panel, setPanel] = useState<ShellOverlay>(null);
  const isMobile = useSyncExternalStore(subscribeViewport, () => window.matchMedia(mobileQuery).matches, () => false);
  const navRef = useRef<HTMLElement>(null);
  const menuRef = useRef<HTMLButtonElement>(null);
  const location = useLocation();
  useEffect(() => {
    if (!isMobile || !mobileNav) return;
    const nav = navRef.current;
    const menu = menuRef.current;
    const controls = () => Array.from(nav?.querySelectorAll<HTMLElement>('a[href], button:not([disabled])') ?? []).filter(node => node.getClientRects().length > 0);
    controls()[0]?.focus();
    const trap = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return;
      const items = controls();
      const edge = event.shiftKey ? items[0] : items[items.length - 1];
      if (document.activeElement === edge) { event.preventDefault(); (event.shiftKey ? items[items.length - 1] : items[0])?.focus(); }
    };
    window.addEventListener('keydown', trap);
    return () => { window.removeEventListener('keydown', trap); menu?.focus(); };
  }, [isMobile, mobileNav]);
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); setPanel(current => current === 'search' ? null : 'search'); }
      if (event.key === 'Escape') setMobileNav(false);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);
  if (!session) return null;
  const commandAllowed = canViewCommand(session.role);
  const nav = navigationFor(session.role);
  const globalIncidents = commandAllowed ? snapshot?.attention.filter(item => item.severity === 'critical').length ?? 0 : 0;
  const scopeQuery = new URLSearchParams();
  if (scope.expedition !== 'all') scopeQuery.set('expedition', scope.expedition);
  if (scope.location !== 'all') scopeQuery.set('location', scope.location);
  const suffix = scopeQuery.size ? `?${scopeQuery}` : '';
  const locations = snapshot?.locations.filter(item => scope.expedition === 'all' || item.expeditionId === scope.expedition) ?? [];
  return <Tooltip.Provider delayDuration={250}><div className={`operations-shell ${collapsed ? 'operations-shell--collapsed' : ''} ${mobileNav ? 'operations-shell--nav-open' : ''}`}>
    <a className="skip-link" href="#main-content">Skip to content</a>
    {mobileNav && <button className="nav-scrim" type="button" aria-label="Close navigation" onClick={() => setMobileNav(false)} />}
    <aside ref={navRef} className="operations-nav" aria-label="Workspace navigation" inert={isMobile && !mobileNav}><div className="operations-nav__brand"><Brand compact /><button className="op-icon-button mobile-close" type="button" aria-label="Close navigation" onClick={() => setMobileNav(false)}><X size={18} aria-hidden="true" /></button></div>
      <div className="operations-nav__organization"><Globe2 size={17} aria-hidden="true" /><span>Expedition operations<small>NCPOR · Demo workspace</small></span></div>
      <nav aria-label="Primary navigation">{(['primary', 'utility'] as const).map(group => <div className="nav-group" key={group}><span className="nav-caption">{group === 'primary' ? 'OPERATIONS' : 'WORKSPACE'}</span>{nav.filter(item => item.group === group).map(({ id, label, icon: Icon }) => {
        const path = modulePath(id, session.role);
        return <Hint key={id} label={label}><NavLink aria-label={label} end={id === 'overview'} to={`${path}${suffix}`} className={`operations-nav__link ${location.pathname === path || ['expeditions', 'people'].includes(id) && location.pathname.startsWith(path + '/') ? 'is-active' : ''}`} onClick={() => setMobileNav(false)}><Icon size={18} aria-hidden="true" /><span>{label}</span>{id === 'alerts' && <small>{alerts.filter(item => !item.clearedAt).length}</small>}</NavLink></Hint>;
      })}</div>)}</nav>
      <div className="operations-nav__bottom"><Hint label="Identifier lookup"><Link aria-label="Identifier lookup" className={`operations-nav__link ${location.pathname.includes('lookup') ? 'is-active' : ''}`} to={`/app/lookup${suffix}`} onClick={() => setMobileNav(false)}><Search size={18} aria-hidden="true" /><span>Identifier lookup</span></Link></Hint>
        <button className="nav-profile" aria-label={`Open profile for ${session.name}`} type="button" onClick={() => setPanel('profile')}><span className="op-avatar">{session.name.split(' ').map(word => word[0]).slice(0, 2).join('')}</span><span><strong>{session.name}</strong><small>{roleLabels[session.role]}</small></span><ChevronRight size={15} aria-hidden="true" /></button>
        <button className="nav-collapse" type="button" onClick={() => setCollapsed(value => !value)} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} aria-expanded={!collapsed}>{collapsed ? <ChevronRight size={17} aria-hidden="true" /> : <ChevronLeft size={17} aria-hidden="true" />}<span>Collapse navigation</span></button></div>
    </aside>
    <div className="operations-body" inert={isMobile && mobileNav}><header className="operational-bar"><div className="operational-bar__context"><button ref={menuRef} className="op-icon-button mobile-menu" type="button" aria-label="Open navigation" aria-expanded={mobileNav} onClick={() => setMobileNav(true)}><Menu size={20} aria-hidden="true" /></button><label><span className="sr-only">Expedition scope</span><select value={scope.expedition} onChange={event => setScope({ expedition: event.target.value })}><option value="all">All permitted expeditions</option>{expeditionIndex?.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label><span className="bar-divider" aria-hidden="true" /><label><span className="sr-only">Location scope</span><select value={scope.location} onChange={event => setScope({ location: event.target.value })}><option value="all">All locations</option>{locations.map(item => <option key={item.id} value={item.id}>{item.name} Station</option>)}</select></label></div>
      <div className="operational-bar__actions"><Hint label="Search workspace · Ctrl K"><button className="op-icon-button global-search" type="button" aria-label="Search workspace" onClick={() => setPanel('search')}><Search size={18} aria-hidden="true" /><kbd>Ctrl K</kbd></button></Hint><button className="sync-trigger" type="button" onClick={() => setPanel('sync')} aria-label="Open PolarSync status"><Status status={offline ? 'offline' : scenario === 'failed' ? 'failed' : scenario === 'syncing' ? 'syncing' : 'informational'} label={offline ? 'Device offline' : scenario === 'failed' ? 'Demo sync failed' : scenario === 'syncing' ? 'Demo syncing' : 'Device online · demo sync'} subtle /></button>{commandAllowed && <button className="op-icon-button notification-button" type="button" aria-label="Open operational alerts" onClick={() => setPanel('alerts')}><Bell size={18} aria-hidden="true" />{globalIncidents > 0 && <span className="notification-dot" />}</button>}<button className="top-avatar" type="button" aria-label="Open profile and session" onClick={() => setPanel('profile')}>{session.name.split(' ').map(word => word[0]).slice(0, 2).join('')}</button></div>
    </header>
    <div className="workspace-atmosphere"><span><Sun size={13} aria-hidden="true" />POLARIS / OPERATIONS</span><span className="demo-label">FICTIONAL DATA</span>{globalIncidents > 0 && <button className="global-incident" type="button" onClick={() => setPanel('emergency')}><ShieldAlert size={14} aria-hidden="true" />{globalIncidents} critical incident · all permitted locations<ChevronRight size={14} aria-hidden="true" /></button>}</div>
    <main id="main-content" className="operations-main" tabIndex={-1}><Outlet context={{ openOverlay: setPanel }} /></main>
    <footer className="operations-footer"><span><CircleHelp size={13} aria-hidden="true" />Demo snapshot{snapshot && ` · 29 Sep 2026, ${utcTime(snapshot.capturedAt)} UTC`} · No live connection</span><details className="demo-controls"><summary>Demo states</summary><label>Preview state<select value={scenario} onChange={event => setScenario(event.target.value as typeof scenario)}>{demoScenarios.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label></details></footer>
    </div><ShellOverlays panel={panel} setPanel={setPanel} />
  </div></Tooltip.Provider>;
}
export function AppShell() { return <OperationsProvider><OperationalShell /></OperationsProvider>; }
