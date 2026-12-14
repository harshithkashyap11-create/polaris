import { ArrowRight } from 'lucide-react';
import { Link, useParams } from 'react-router';
import { useOperations } from '../../app/operations';
import { useSession } from '../../app/session';
import { personnelCapabilities, personnelTime, type CheckInRow, type PersonnelRow } from '../../domain/personnel';
import { DataState, DataTable, Notice, Panel, type TableColumn } from '../../shared/operational-ui';
import { PersonnelDrawer } from './PersonnelDetail';
import { CheckInDialog } from './PersonnelForms';
import { AccountabilityStrip, CheckInStatus, Delivery, ObservationTime, PeopleHeading, PeopleNotices, PeoplePagination, PeopleReadState, PersonnelFilters, peopleLink } from './PersonnelUI';
import { usePersonnelQuery, usePersonnelRead } from './usePersonnel';
import { useState } from 'react';

const views = [['', 'Overview'], ['expected', 'Expected'], ['completed', 'Completed'], ['overdue', 'Overdue'], ['missed', 'Missed'], ['pending', 'Pending sync'], ['stale', 'Stale'], ['history', 'History']] as const;
export function CheckInsPage() {
  const { view: routeView = '' } = useParams();
  const view = views.some(([id]) => id === routeView) ? routeView : '';
  const { query, change, clear } = usePersonnelQuery();
  const fixedState = ['expected', 'completed', 'overdue', 'missed'].includes(view);
  const effectiveQuery = { ...query, state: fixedState ? view : query.state, sync: view === 'pending' ? 'pending' : query.sync, freshness: view === 'stale' ? 'stale' : query.freshness };
  // Separate hooks keep each service result type explicit, and only the active table mounts.
  return view === 'history' ? <CheckInHistory view={view} /> : <CheckInBoard view={view} fixedState={fixedState} query={effectiveQuery} change={change} clear={clear} />;
}
function CheckInNav({ view }: { view: string }) {
  return <nav className="people-subnav" aria-label="Check-in views">{views.map(([id, label]) => <Link key={id} to={peopleLink('check-ins' + (id ? '/' + id : ''))} aria-current={view === id ? 'page' : undefined}>{label}</Link>)}</nav>;
}
function CheckInBoard({ view, fixedState, query, change, clear }: { view: string; fixedState: boolean; query: ReturnType<typeof usePersonnelQuery>['query']; change: (key: string, value: string) => void; clear: () => void }) {
  const { session } = useSession();
  const { changeMany, params } = usePersonnelQuery();
  const { scenario, setScenario } = useOperations();
  const { data, loading, error, refresh } = usePersonnelRead('checkIns', query);
  const [recording, setRecording] = useState<PersonnelRow | null>(null);
  const retry = () => scenario === 'error' ? setScenario('normal') : refresh();
  const available = data && scenario !== 'loading' ? data : undefined;
  const label = (values: { id: string; name: string }[], id: string | null) => values.find(item => item.id === id)?.name ?? 'Not supplied';
  const sort = (key: string) => ({ direction: query.sort === key ? query.descending ? 'descending' as const : 'ascending' as const : 'none' as const, toggle: () => changeMany({ sort: key, direction: query.sort === key && !query.descending ? 'desc' : 'asc' }) });
  const columns: TableColumn<CheckInRow>[] = available ? [
    { id: 'person', label: 'Person / expedition', sort: sort('name'), render: row => <><button className="record-link people-record-link" type="button" onClick={() => change('inspect', row.person.id)}>{row.person.name}</button><small>{row.person.id} · {label(available.options.roles, row.person.roleId)}</small><small>{row.expeditionId} · {label(available.options.teams, row.teamId)}</small></> },
    { id: 'expected', label: 'Expected report', sort: sort('expected'), render: row => <><ObservationTime value={row.expectedAt} /><small>{row.window}</small></> },
    { id: 'state', label: 'Check-in state', sort: sort('attention'), render: row => <CheckInStatus window={row} pending={row.pending} freshness={row.freshness} /> },
    { id: 'observation', label: 'Last observation / location', render: row => <><ObservationTime value={row.pending?.observedAt ?? row.lastCheckIn?.observedAt ?? null} /><small>{label(available.options.locations, row.pending?.locationId ?? row.lastCheckIn?.locationId ?? null)}</small><small>{row.pending ? 'Local observation' : 'Last received observation'}</small></> },
    { id: 'delivery', label: 'Delivery', className: 'people-delivery-column', render: row => <><Delivery record={row.pending ?? row.lastCheckIn} /><small>{row.pending ? 'No server receipt' : 'Retained fixture record'}</small></> },
    { id: 'record', label: 'Action', render: row => session && personnelCapabilities(session, row.person).record && !['not_due', 'unknown'].includes(row.state) ? <button className="op-button" type="button" onClick={() => setRecording({ ...row.person, checkIn: row, lastCheckIn: row.lastCheckIn, pending: row.pending })}>{row.pending || row.state === 'completed' ? 'Review check-in' : 'Record check-in'}</button> : <button className="op-icon-button" type="button" aria-label={'Inspect ' + row.person.name} onClick={() => change('inspect', row.person.id)}><ArrowRight size={16} aria-hidden="true" /></button> },
  ] : [];
  const title = view ? views.find(([id]) => id === view)![1] + ' check-ins' : 'Check-ins';
  const grouping = params.get('group') ?? 'team';
  const groupBy = available && grouping !== 'individual' ? (row: CheckInRow) => label(available.options.locations, row.locationId) + ' · ' + row.expeditionId + (grouping === 'team' ? ' / ' + label(available.options.teams, row.teamId) : '') : undefined;
  return <div className="command-workspace people-workspace"><PeopleHeading title={title} description="Expected reports, observed accountability and delivery status." active="check-ins" refresh={retry} loading={loading} /><CheckInNav view={view} /><PeopleNotices error={available ? error : undefined} retry={retry} capturedAt={available?.capturedAt} />
    {!available ? <PeopleReadState loading={loading} error={error} title="check-in board" retry={retry} /> : <><AccountabilityStrip summary={available.summary} uncertain={scenario === 'stale' || scenario === 'offline' || !!error} />
      {view === 'missed' && <Notice status="warning">Missed means the supplied reporting window closed without a received check-in. It is not an emergency or a missing-person declaration.</Notice>}
      {view === 'overdue' && <Notice status="warning">Elapsed durations and reporting states are supplied by the fictional domain snapshot. No grace period or automatic escalation is defined here.</Notice>}
      {view === 'pending' && <Notice status="pending">Local observations awaiting delivery. Reconnecting does not create a server receipt; this demo has no sync transport.</Notice>}
      <Panel title={view ? title : 'Accountability board'} aside={<span className="people-muted">{available.total} reporting windows</span>}><PersonnelFilters options={available.options} mode="check-ins" fixedState={fixedState} fixedSync={view === 'pending'} fixedFreshness={view === 'stale'} />
        <div className="people-group-control"><label>Group reports<select aria-label="Group check-in reports" value={grouping} onChange={event => change('group', event.target.value)}><option value="team">Team within base</option><option value="location">Base / station</option><option value="individual">Individual</option></select></label><span>Groups show the reporting windows on this page.</span></div>
        {available.records.length ? <div className="people-check-in-table"><DataTable label="Check-in accountability" records={available.records} columns={columns} groupBy={groupBy} /></div> : <DataState state="empty" title={['overdue', 'missed', 'pending'].includes(view) ? 'No ' + (view === 'pending' ? 'pending local' : view) + ' check-ins in this view' : 'No reporting windows match this view'} description={available.summary.total ? 'This is the retained fictional snapshot. Check active filters, source freshness and reporting coverage before interpreting an empty result.' : 'No reporting data is supplied for the selected scope. This does not establish that everyone is accounted for.'} onRetry={clear} />}<PeoplePagination result={available} />
      </Panel><p className="people-note">Observation time, expected report time and server receipt are separate. A local report preserves the source state until accepted by the domain service.</p><PersonnelDrawer options={available.options} />{recording && <CheckInDialog key={recording.id} person={recording} options={available.options} onClose={() => setRecording(null)} />}</>}
  </div>;
}
function CheckInHistory({ view }: { view: string }) {
  const { query, change, clear } = usePersonnelQuery();
  const { scenario, setScenario } = useOperations();
  const { data, loading, error, refresh } = usePersonnelRead('history', query);
  const available = data && scenario !== 'loading' ? data : undefined;
  const retry = () => scenario === 'error' ? setScenario('normal') : refresh();
  return <div className="command-workspace people-workspace"><PeopleHeading title="Check-in history" description="Observation, recording, reporting source and delivery history in UTC." active="check-ins" refresh={retry} loading={loading} /><CheckInNav view={view} /><PeopleNotices error={available ? error : undefined} retry={retry} capturedAt={available?.capturedAt} />
    {!available ? <PeopleReadState loading={loading} error={error} title="check-in history" retry={retry} /> : <><Panel title="Check-in observations"><PersonnelFilters mode="history" options={available.options} />{available.records.length ? <div className="people-history-table"><DataTable label="Check-in history" records={available.records} columns={[
      { id: 'person', label: 'Person / scope', render: record => <><button className="record-link people-record-link" type="button" onClick={() => change('inspect', record.personId)}>{record.personName}</button><small>{record.personId} · {record.expeditionId}</small><small>{available.options.teams.find(team => team.id === record.teamId)?.name ?? 'No team'}</small></> },
      { id: 'observed', label: 'Observed / recorded (UTC)', render: record => <>{personnelTime(record.observedAt)}<small>Recorded {personnelTime(record.recordedAt)}</small></> },
      { id: 'location', label: 'Location / source', render: record => <>{available.options.locations.find(item => item.id === record.locationId)?.name}<small>{record.method === 'operator' ? 'Operator' : 'Manual'} · {record.source === 'self' ? 'Self report' : 'On behalf'}</small><small>{record.reporterName}</small></> },
      { id: 'delivery', label: 'Delivery / receipt', render: record => <><Delivery record={record} /><small>{record.receivedAt ? personnelTime(record.receivedAt) : 'No server receipt'}</small></> },
      { id: 'note', label: 'Record context', render: record => <details className="people-record-context"><summary>Review record</summary><p>{record.note || 'No note supplied.'}</p><small>Window: {record.windowId}</small><small>Operation: {record.operationId}</small></details> },
    ]} /></div> : <DataState state="empty" title="No check-in history in this view" description="Change the person, date range or delivery filters to inspect another observation." onRetry={clear} />}<PeoplePagination result={available} /></Panel><PersonnelDrawer options={available.options} /></>}
  </div>;
}
