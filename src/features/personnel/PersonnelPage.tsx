import { Link, useLocation } from 'react-router';
import { useOperations } from '../../app/operations';
import { DataState, Panel, Status } from '../../shared/operational-ui';
import { PersonnelDrawer } from './PersonnelDetail';
import { PersonnelSubnav, PersonnelTable } from './PersonnelTable';
import { AccountabilityStrip, PeopleHeading, PeopleNotices, PeoplePagination, PeopleReadState, PersonnelFilters, peopleLink } from './PersonnelUI';
import { usePersonnelQuery, usePersonnelRead } from './usePersonnel';

export function PersonnelPage() {
  const assignments = useLocation().pathname.endsWith('/assignments');
  const { query, clear } = usePersonnelQuery();
  const { scenario, setScenario } = useOperations();
  const { data, loading, error, refresh } = usePersonnelRead('list', query);
  const retry = () => scenario === 'error' ? setScenario('normal') : refresh();
  const available = data && scenario !== 'loading' ? data : undefined;
  return <div className="command-workspace people-workspace"><PeopleHeading title={assignments ? 'Personnel assignments' : 'Personnel'} description="Find a person, understand their assignment, and review accountability." active="personnel" refresh={retry} loading={loading}><Link className="op-button" to={peopleLink('check-ins')}>Check-in board</Link></PeopleHeading><PersonnelSubnav active={assignments ? 'assignments' : 'personnel'} />
    <PeopleNotices error={available ? error : undefined} retry={retry} capturedAt={available?.capturedAt} />
    {!available ? <PeopleReadState loading={loading} error={error} title="personnel registry" retry={retry} /> : <><AccountabilityStrip summary={available.summary} personnel uncertain={scenario === 'stale' || scenario === 'offline' || !!error} />
      <Panel title={assignments ? 'Assignment registry' : 'Personnel registry'} aside={<span className="people-muted">{available.total} match · {available.summary.total} in scope</span>}>
        <PersonnelFilters options={available.options} />
        {available.records.length ? <PersonnelTable records={available.records} options={available.options} assignments={assignments} /> : <DataState state="empty" title={available.summary.total ? 'No personnel match these filters' : 'No personnel in this scope'} description={available.summary.total ? 'Clear one or more filters to inspect other personnel.' : 'This fictional snapshot has no personnel records in the selected scope. Missing data is not an accountability confirmation.'} onRetry={clear} />}
        <PeoplePagination result={available} />
      </Panel><p className="people-note"><Status status="informational" label="Operational identity" subtle />Role, assignment and check-in state are separate. Use the expedition and location selectors above for scope.</p>
      <PersonnelDrawer options={available.options} />
    </>}
  </div>;
}
