import { ArrowRight, ArrowUpRight, ChevronRight, Clock3, Package, Users } from 'lucide-react';
import { useOperations } from '../../app/operations';
import { inScope, utcTime, type LocationSummary } from '../../domain/operations';
import { DataTable, Panel, Status, type TableColumn } from '../../shared/operational-ui';

export function AccountabilityPanel({ locations, inspect }: { locations: LocationSummary[]; inspect: (id: string) => void }) {
  const expected = locations.reduce((total, item) => total + item.expected, 0);
  const reported = locations.reduce((total, item) => total + item.reported, 0);
  const overdue = locations.reduce((total, item) => total + item.overdue, 0);
  const unverified = locations.reduce((total, item) => total + item.unverified, 0);
  return <Panel title="Personnel accountability" aside={<Users size={16} aria-hidden="true" />}><div className="accountability-total"><strong>{reported}<span> / {expected}</span></strong><p>Personnel with a reported observation</p></div><div className="accountability-counts"><div><strong>{overdue}</strong><span>Overdue</span></div><div><strong>{unverified}</strong><span>Unverified</span></div><div><strong>{locations.length}</strong><span>Locations</span></div></div>
    <p className="panel-note">Overdue and unverified may overlap. A report is an observation, not continuous tracking.</p>
    {locations.some(item => item.id === 'maitri') && <button type="button" className="accountability-exception" onClick={() => inspect('CHK-014')}><div><Status status="overdue" /><strong>Team Delta</strong><span>6 personnel · Maitri</span></div><ChevronRight size={17} aria-hidden="true" /></button>}
    <div className="panel-bottom"><Clock3 size={13} aria-hidden="true" />Observation cutoff: 06:40 UTC</div>
  </Panel>;
}
export function ResourcesPanel() {
  const { snapshot, scope } = useOperations();
  const resources = snapshot?.resources.filter(item => inScope(item, scope)) ?? [];
  return <Panel title="Resource runway" aside={<span className="panel-meta">TO RESERVE</span>}><div className="runway-list">{resources.map(item => <details className="runway-row" key={item.id}><summary><div><strong>{item.name}<small>{snapshot?.locations.find(location => location.id === item.locationId)?.name}</small></strong><span className="runway-value">{item.daysToReserve ?? '—'}<small>days</small></span></div><div><Status status={item.status} subtle /><span>{item.trend}</span></div><small>Resupply {item.resupply}</small></summary><div className="runway-explanation"><p>{item.reason}</p><small>Inputs observed {utcTime(item.inputAt)} UTC · 29 Sep 2026</small></div></details>)}</div><p className="panel-note">Planning estimates from domain fixtures. Stale inputs do not imply healthy supplies.</p></Panel>;
}
export function LocationsPanel({ locations, selectLocation }: { locations: LocationSummary[]; selectLocation: (id: string) => void }) {
  const columns: TableColumn<LocationSummary>[] = [
    { id: 'location', label: 'Location', render: item => <button className="record-link" type="button" onClick={() => selectLocation(item.id)}>{item.name}<small>{item.type}</small></button> },
    { id: 'state', label: 'Assessment', render: item => <Status status={item.status} /> },
    { id: 'people', label: 'Reported', className: 'numeric', render: item => <span>{item.reported}<span className="text-muted"> / {item.expected}</span></span> },
    { id: 'cargo', label: 'Cargo', render: item => <span>{item.cargoMoving} moving<small>{item.cargoDelayed} delayed</small></span> },
    { id: 'resource', label: 'Reserve / resupply', render: item => <span>{item.resource} · {item.daysToReserve} days<small>{item.resupply}</small></span> },
    { id: 'freshness', label: 'Last receipt', render: item => <span className="mono">{utcTime(item.lastReceived)}<small>UTC</small></span> },
  ];
  return <Panel title="Location readiness" aside={<span className="panel-meta">{locations.length} LOCATIONS</span>} className="locations-panel"><DataTable label="Location readiness" records={locations} columns={columns} /><div className="panel-bottom"><span>Unique personnel · shared resources counted once</span><span>UTC</span></div></Panel>;
}
export function ActivityPanel() {
  const { snapshot, scope } = useOperations();
  const events = snapshot?.events.filter(item => inScope(item, scope)) ?? [];
  return <Panel title="Recent operational activity" aside={<span className="panel-meta">OBSERVED TIME · UTC</span>}><ol className="activity-list">{events.map(item => <li key={item.id}><time dateTime={item.time}>{utcTime(item.time)}</time><span className={`activity-dot activity-dot--${item.status}`} aria-hidden="true" /><div><strong>{item.title}</strong><p>{item.detail}</p><small>{item.source} · {snapshot?.locations.find(location => location.id === item.locationId)?.name}</small></div></li>)}</ol>{events.length === 0 && <p className="panel-note">No events in the selected scope.</p>}</Panel>;
}
export function MovementPanel({ inspect }: { inspect: (id: string) => void }) {
  const { snapshot, scope } = useOperations();
  const locations = snapshot?.locations.filter(item => inScope({ locationId: item.id, expeditionId: item.expeditionId }, scope)) ?? [];
  const moving = locations.reduce((total, item) => total + item.cargoMoving, 0);
  const delayed = locations.reduce((total, item) => total + item.cargoDelayed, 0);
  return <Panel title="Logistics & next commitments" aside={<Package size={16} aria-hidden="true" />}><div className="movement-summary"><div><strong>{moving}</strong><span>Cargo in transit</span></div><div><strong>{delayed}</strong><span>Delayed movements</span></div></div>
    {locations.some(item => item.id === 'bharati') && <div className="commitment"><span className="date-block"><strong>30</strong>SEP</span><div><strong>Sensor package arrival</strong><p>Bharati · 09:00 UTC · planned</p><button className="text-link" type="button" onClick={() => inspect('CG-047')}>Inspect CG-047<ArrowUpRight size={14} aria-hidden="true" /></button></div><Status status="delayed" /></div>}
    {locations.some(item => item.id === 'himadri') && <div className="commitment"><span className="date-block"><strong>08</strong>OCT</span><div><strong>Himadri fuel replenishment</strong><p>Delivery window unconfirmed</p><button className="text-link" type="button" onClick={() => inspect('RES-008')}>Review reserve crossing<ArrowRight size={14} aria-hidden="true" /></button></div><Status status="pending" /></div>}
    <p className="panel-note">Planned arrivals do not increase available stock.</p></Panel>;
}
