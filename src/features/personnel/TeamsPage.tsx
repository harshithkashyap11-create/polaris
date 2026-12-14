import { Link } from 'react-router';
import { useOperations } from '../../app/operations';
import { DataState, DataTable, Panel } from '../../shared/operational-ui';
import { PersonnelDrawer } from './PersonnelDetail';
import { PersonnelSubnav, PersonnelTable } from './PersonnelTable';
import { PeopleHeading, PeopleNotices, PeoplePagination, PeopleReadState, PersonnelFilters, peopleLink } from './PersonnelUI';
import { usePersonnelQuery, usePersonnelRead } from './usePersonnel';

export function TeamsPage() {
  const { query, change, clear } = usePersonnelQuery();
  const { scenario, setScenario } = useOperations();
  const { data, loading, error, refresh } = usePersonnelRead('teams', query);
  const members = usePersonnelRead('list', { ...query, q: '', role: '', state: '', status: '', sync: '', freshness: '', person: '' });
  const available = data && scenario !== 'loading' ? data : undefined;
  const retry = () => scenario === 'error' ? setScenario('normal') : refresh();
  return <div className="command-workspace people-workspace"><PeopleHeading title="Personnel teams" description="Working groups, roster assignments and reporting exceptions." active="personnel" refresh={retry} loading={loading} /><PersonnelSubnav active="teams" /><PeopleNotices error={available ? error : undefined} retry={retry} capturedAt={available?.capturedAt} />
    {!available ? <PeopleReadState loading={loading} error={error} title="personnel teams" retry={retry} /> : <><Panel title="Team registry"><PersonnelFilters mode="teams" options={available.options} />{available.records.length ? <DataTable label="Personnel teams" records={available.records} columns={[
      { id: 'team', label: 'Team / lead', render: team => <><button className="record-link people-record-link" type="button" onClick={() => change('team', team.id)}>{team.name}</button><small>Lead: {team.leadName}</small></> },
      { id: 'expedition', label: 'Expedition / assignment', render: team => <><Link to={'/app/expeditions/' + team.expeditionId}>{team.expeditionId}</Link><small>{team.duty}</small></> },
      { id: 'location', label: 'Assigned base', render: team => available.options.locations.find(item => item.id === team.locationId)?.name },
      { id: 'completed', label: 'Accountability', render: team => <>{team.completed} / {team.members} completed<small>{team.outstanding} outstanding · {team.stale} stale / unverified</small></> },
      { id: 'attention', label: 'Exceptions / delivery', render: team => <>{team.overdue} overdue · {team.missed} missed<small>{team.pending} pending sync</small></> },
      { id: 'open', label: 'Members', render: team => <Link className="text-link" to={peopleLink('personnel', { team: team.id })}>View roster</Link> },
    ]} /> : <DataState state="empty" title="No teams in this view" description="Clear filters or select another permitted expedition." onRetry={clear} />}<PeoplePagination result={available} /></Panel>
    {query.team && <Panel title={(available.options.teams.find(item => item.id === query.team)?.name ?? 'Selected team') + ' · members'}>{members.data ? <>{members.data.records.length ? <PersonnelTable records={members.data.records} options={available.options} /> : <DataState state="empty" title="No team members supplied" description="The selected team has no members in this roster subset." />}<PeoplePagination result={members.data} /></> : <PeopleReadState loading={members.loading} error={members.error} title="team members" retry={members.refresh} />}</Panel>}<PersonnelDrawer options={available.options} /></>}
  </div>;
}
