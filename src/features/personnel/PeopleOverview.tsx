import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import { useOperations } from '../../app/operations';
import { DataState, Panel, Status } from '../../shared/operational-ui';
import { PersonnelDrawer } from './PersonnelDetail';
import { PersonnelTable } from './PersonnelTable';
import { AccountabilityStrip, PeopleHeading, PeopleNotices, PeopleReadState, peopleLink } from './PersonnelUI';
import { usePersonnelQuery, usePersonnelRead } from './usePersonnel';

export function PeopleOverview() {
  const { query } = usePersonnelQuery();
  const overviewQuery = { ...query, q: '', team: '', role: '', state: '', status: '', sync: '', freshness: '', person: '', sort: 'attention', descending: false, page: 1 };
  const { data, loading, error, refresh } = usePersonnelRead('list', overviewQuery);
  const teams = usePersonnelRead('teams', overviewQuery);
  const { scenario, setScenario } = useOperations();
  const retry = () => { if (scenario === 'error') setScenario('normal'); else { refresh(); teams.refresh(); } };
  const available = data && scenario !== 'loading' ? data : undefined;
  const attention = available?.records.filter(person => !person.checkIn || ['overdue', 'missed', 'unknown'].includes(person.checkIn.state) || person.freshness !== 'current' || person.pending) ?? [];
  return <div className="command-workspace people-workspace"><PeopleHeading title="People & Safety" description="Personnel accountability, outstanding reports and operational assignments." active="overview" refresh={retry} loading={loading}><Link className="op-button exp-primary" to={peopleLink('check-ins')}>Open check-in board<ArrowRight size={14} aria-hidden="true" /></Link></PeopleHeading><PeopleNotices error={available ? error : undefined} retry={retry} capturedAt={available?.capturedAt} />
    {!available ? <PeopleReadState loading={loading} error={error} title="personnel overview" retry={retry} /> : <><AccountabilityStrip summary={available.summary} uncertain={scenario === 'stale' || scenario === 'offline' || !!error} />
      <div className="people-overview-grid"><div className="people-stack"><Panel title="Accountability attention" aside={<Link className="text-link" to={peopleLink('check-ins')}>All check-ins<ArrowRight size={12} aria-hidden="true" /></Link>}>
        {attention.length ? <PersonnelTable records={attention} options={available.options} /> : <DataState state="empty" title="No accountability exceptions in this subset" description="This is a fictional roster snapshot. Verify coverage and freshness before interpreting an empty exception list." />}
      </Panel><Panel title="Team accountability" aside={<Link className="text-link" to={peopleLink('teams')}>Teams<ArrowRight size={12} aria-hidden="true" /></Link>}>
        {teams.data ? <ul className="people-team-summary">{teams.data.records.map(team => <li key={team.id}><div><Link to={peopleLink('teams', { team: team.id })}>{team.name}</Link><small>{team.expeditionId} · {available.options.locations.find(item => item.id === team.locationId)?.name}</small></div><span>{team.completed} / {team.members} completed<small>{team.overdue} overdue · {team.missed} missed{team.pending ? ' · ' + team.pending + ' pending' : ''}</small></span></li>)}</ul> : <PeopleReadState loading={teams.loading} error={teams.error} title="team summaries" retry={teams.refresh} />}
      </Panel></div><aside className="people-stack" aria-label="Personnel context"><Panel title="Reporting context"><div className="people-context-body"><Status status="informational" label="Fictional roster subset" subtle /><p>{available.summary.total} unique personnel in this scope. Expedition totals in Command Center describe a separate aggregate fixture.</p><p>Completed counts use supplied reporting states. Local observations remain pending until delivery is confirmed.</p><Link className="text-link" to={peopleLink('check-ins/pending')}>{available.summary.pending} pending check-in{available.summary.pending === 1 ? '' : 's'}<ArrowRight size={12} aria-hidden="true" /></Link></div></Panel>
        <Panel title="Personnel attention"><div className="people-context-body"><Link to={peopleLink('personnel', { freshness: 'stale' })}>{available.summary.stale} personnel with stale data</Link><Link to={peopleLink('personnel', { state: 'unknown' })}>{available.summary.unknown} unknown / unverified</Link>{available.summary.incidents > 0 && <><Status status="critical" label="Linked incident supplied" subtle /><p>{available.summary.incidents} personnel observations reference INC-026. A completed check-in does not resolve the incident.</p><Link to="/app/module/people?section=Incidents">Incident context</Link></>}</div></Panel>
        <Panel title="Recent changes"><div className="people-context-body"><Link to={peopleLink('activity')}>Review personnel activity<ArrowRight size={12} aria-hidden="true" /></Link><Link to={peopleLink('assignments')}>Inspect assignment history<ArrowRight size={12} aria-hidden="true" /></Link></div></Panel>
      </aside></div><PersonnelDrawer options={available.options} /></>}
  </div>;
}
