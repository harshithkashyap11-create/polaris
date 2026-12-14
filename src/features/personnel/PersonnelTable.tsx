import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import { useSession } from '../../app/session';
import { personnelLabels, type PersonnelOptions, type PersonnelRow } from '../../domain/personnel';
import { DataTable, Status, type TableColumn } from '../../shared/operational-ui';
import { CheckInStatus, Delivery, ObservationTime, peopleLink, personnelIncidentLink } from './PersonnelUI';
import { usePersonnelQuery } from './usePersonnel';

export function PersonnelTable({ records, options, assignments = false }: { records: PersonnelRow[]; options: PersonnelOptions; assignments?: boolean }) {
  const { query, change, changeMany, params } = usePersonnelQuery();
  const { session } = useSession();
  function sort(key: string) { changeMany({ sort: key, direction: query.sort === key && !query.descending ? 'desc' : 'asc' }); }
  const sortColumn = (key: string) => ({ direction: query.sort === key ? query.descending ? 'descending' as const : 'ascending' as const : 'none' as const, toggle: () => sort(key) });
  const label = (values: { id: string; name: string }[], id: string | null | undefined) => values.find(item => item.id === id)?.name ?? 'Unassigned';
  const columns: TableColumn<PersonnelRow>[] = [
    { id: 'identity', label: 'Person / operational role', sort: sortColumn('name'), render: person => <><button className="record-link people-record-link" type="button" onClick={() => change('inspect', person.id)}>{person.name}</button><small>{person.id}</small><span className="people-role">{label(options.roles, person.roleId)}</span>{person.checkIn?.incidentId && <small><Link className="people-incident-link" to={personnelIncidentLink(person.checkIn.incidentId, session?.role)}>Linked incident · {person.checkIn.incidentId}</Link></small>}</> },
    { id: 'assignment', label: 'Expedition / team', render: person => <>{person.assignment ? <Link className="people-expedition-link" to={'/app/expeditions/' + person.assignment.expeditionId}>{person.assignment.expeditionId}</Link> : 'Unassigned'}<small>{label(options.teams, person.assignment?.teamId)}</small>{assignments && <small>{person.assignment?.duty ?? 'No current duty'}</small>}</> },
    { id: 'location', label: 'Assigned base', className: 'people-secondary', render: person => <>{label(options.locations, person.assignment?.locationId)}<small>Assignment location</small></> },
    { id: 'checkIn', label: 'Check-in state', sort: sortColumn('attention'), render: person => <CheckInStatus window={person.checkIn} pending={person.pending} freshness={person.freshness} /> },
    { id: 'last', label: 'Last observation / delivery', sort: sortColumn('last'), render: person => <><ObservationTime value={person.pending?.observedAt ?? person.lastCheckIn?.observedAt ?? null} /><small>{person.pending ? label(options.locations, person.pending.locationId) : person.lastCheckIn ? label(options.locations, person.lastCheckIn.locationId) : 'No observation supplied'}</small><small><Delivery record={person.pending ?? person.lastCheckIn} /></small></> },
    { id: 'operational', label: 'Personnel status', className: 'people-secondary', render: person => <Status status={person.status === 'unavailable' ? 'warning' : person.status === 'inactive' || person.status === 'archived' ? 'informational' : 'normal'} label={personnelLabels[person.status]} subtle /> },
    { id: 'open', label: 'Inspect', render: person => <button className="op-icon-button" type="button" aria-label={'Inspect ' + person.name} onClick={() => change('inspect', person.id)}><ArrowRight size={16} aria-hidden="true" /></button> },
  ];
  return <div className="people-table"><DataTable label={assignments ? 'Personnel assignments' : 'Personnel registry'} records={records} columns={columns} selectedId={params.get('inspect') ?? undefined} /><div className="people-table-mobile-note">Inspect a person for personnel status, full assignment and history.</div></div>;
}
export function PersonnelSubnav({ active }: { active: string }) {
  return <nav className="people-subnav" aria-label="Personnel views">{[['personnel', 'All personnel'], ['teams', 'Teams'], ['assignments', 'Assignments'], ['activity', 'Activity']].map(([path, title]) => <Link key={path} to={peopleLink(path)} aria-current={active === path ? 'page' : undefined}>{title}</Link>)}</nav>;
}
