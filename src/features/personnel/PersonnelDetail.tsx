import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { useOperations } from '../../app/operations';
import { useSession } from '../../app/session';
import { personnelCapabilities, personnelLabels, personnelTime, type PersonnelDetail, type PersonnelOptions } from '../../domain/personnel';
import { DataState, DataTable, Notice, Overlay, Panel, Status } from '../../shared/operational-ui';
import { AssignmentDialog, CheckInDialog } from './PersonnelForms';
import { CheckInStatus, Delivery, PeopleHeading, PeopleNotices, PeopleReadState, peopleLink, personnelIncidentLink } from './PersonnelUI';
import { usePersonnelQuery, usePersonnelRead } from './usePersonnel';

export function PersonDetailContent({ detail, options, full = false }: { detail: PersonnelDetail; options: PersonnelOptions; full?: boolean }) {
  const { person, history, assignments, events } = detail;
  const { session } = useSession();
  const { offline } = useOperations();
  const [action, setAction] = useState<'assign' | 'record' | null>(null);
  const [saved, setSaved] = useState(false);
  const label = (values: { id: string; name: string }[], id: string | null | undefined) => values.find(item => item.id === id)?.name ?? 'Not assigned';
  const capability = session ? personnelCapabilities(session, person) : { assign: false, record: false };
  const reportable = !!person.checkIn && !['not_due', 'unknown'].includes(person.checkIn.state);
  return <div className={`people-detail ${full ? 'people-detail--full' : ''}`}>
    <div className="people-detail-identity"><strong>{person.id}</strong><Status status={person.status === 'unavailable' ? 'warning' : person.status === 'inactive' || person.status === 'archived' ? 'informational' : 'normal'} label={personnelLabels[person.status]} subtle /><span>Personnel state</span></div>
    {saved && <Notice status="pending">Assignment saved locally. Previous assignment retained in history; no server submission.</Notice>}
    {person.version > 1 && <Notice status="pending">This assignment includes device-local changes. Original source receipt: {personnelTime(person.lastSync)}.</Notice>}
    <dl className="people-facts"><div><dt>Operational role</dt><dd>{label(options.roles, person.roleId)}</dd></div><div><dt>Expedition</dt><dd>{person.assignment ? <Link to={'/app/expeditions/' + person.assignment.expeditionId}>{label(options.expeditions, person.assignment.expeditionId)}</Link> : 'Unassigned'}</dd></div><div><dt>Team</dt><dd>{person.assignment?.teamId ? <Link to={peopleLink('teams', { team: person.assignment.teamId })}>{label(options.teams, person.assignment.teamId)}</Link> : 'No team assigned'}</dd></div><div><dt>Assigned station / base</dt><dd>{label(options.locations, person.assignment?.locationId)}</dd></div><div><dt>Assignment duty</dt><dd>{person.assignment?.duty ?? 'No assignment supplied'}</dd></div></dl>
    <section className="people-detail-section" aria-label="Current accountability"><h3>Current accountability</h3><CheckInStatus window={person.checkIn} pending={person.pending} freshness={person.freshness} /><dl className="people-facts"><div><dt>Expected report</dt><dd>{personnelTime(person.checkIn?.expectedAt ?? null)}{person.checkIn && <small>{person.checkIn.window}</small>}</dd></div><div><dt>Last received observation</dt><dd>{personnelTime(person.lastCheckIn?.observedAt ?? null)}</dd></div><div><dt>Last check-in location</dt><dd>{person.lastCheckIn ? label(options.locations, person.lastCheckIn.locationId) : 'Not supplied'}</dd></div><div><dt>Source receipt</dt><dd>{personnelTime(person.lastCheckIn?.receivedAt ?? null)} · fictional fixture</dd></div><div><dt>Personnel source exchange</dt><dd>{personnelTime(person.lastSync)}</dd></div><div><dt>Coordinator</dt><dd>{person.checkIn?.coordinator ?? 'Not supplied'}</dd></div></dl>
      {person.pending && <Notice status="pending">Local observation {personnelTime(person.pending.observedAt)} at {label(options.locations, person.pending.locationId)}. Pending sync · no server receipt.</Notice>}
      {!person.checkIn && <Notice status="informational">No reporting schedule is supplied for the current assignment. Accountability is Unknown.</Notice>}
      {person.checkIn?.incidentId && <Notice status="informational">Linked incident {person.checkIn.incidentId}. Inspect its response record for current lifecycle and delivery state.<Link to={personnelIncidentLink(person.checkIn.incidentId, session?.role)}>View incident context</Link></Notice>}
      <p className="people-note">Assigned location and observed location are distinct. A check-in is an observation, not live tracking. Overdue and missed reports are accountability exceptions; escalation requires domain authority.</p>
    </section>
    <div className="people-detail-actions">{capability.record && reportable && <button className="op-button exp-primary" type="button" onClick={() => setAction('record')}>{person.pending || person.checkIn?.state === 'completed' ? 'Review / record check-in' : 'Record check-in'}</button>}{capability.assign && !['inactive', 'unavailable', 'archived'].includes(person.status) && <button className="op-button" type="button" disabled={offline} onClick={() => setAction('assign')}>Change assignment</button>}</div>
    <details className="people-detail-section"><summary>Check-in history · {history.length} recent observations</summary>{history.length ? <DataTable label="Recent person check-ins" records={history} columns={[
      { id: 'observed', label: 'Observed / recorded', render: record => <>{personnelTime(record.observedAt)}<small>Recorded {personnelTime(record.recordedAt)}</small></> },
      { id: 'location', label: 'Location / reporter', render: record => <>{label(options.locations, record.locationId)}<small>{record.reporterName} · {record.source === 'self' ? 'Self report' : 'On behalf'}</small></> },
      { id: 'delivery', label: 'Delivery', render: record => <><Delivery record={record} /><small>{record.receivedAt ? 'Receipt ' + personnelTime(record.receivedAt) : 'No server receipt'}</small></> },
    ]} /> : <DataState state="empty" title="No check-in history supplied" description="No observations are available for this person in your authorized scope." />}<Link className="text-link" to={peopleLink('check-ins/history', { person: person.id })}>Open filtered check-in history</Link></details>
    <details className="people-detail-section"><summary>Assignment history · {assignments.length} allocation{assignments.length === 1 ? '' : 's'}</summary>{assignments.length ? <ul className="people-history">{assignments.map(assignment => <li key={assignment.id}><strong>{assignment.expeditionId} · {label(options.teams, assignment.teamId)}</strong><p>{label(options.locations, assignment.locationId)} · {assignment.duty}</p><small>{personnelTime(assignment.start)} → {assignment.end ? personnelTime(assignment.end) : 'Current assignment'}</small><small>{assignment.actor} · {assignment.reason}</small></li>)}</ul> : <p>No assignments supplied.</p>}</details>
    <details className="people-detail-section"><summary>Recent activity · {events.length} event{events.length === 1 ? '' : 's'}</summary><ul className="people-history">{events.map(event => <li key={event.id}><strong>{event.title}</strong><p>{event.detail}</p><small>{personnelTime(event.at)} · {event.actor}</small>{event.local && <Status status="pending" label="Local demo event" subtle />}</li>)}</ul>{!events.length && <p>No personnel activity supplied.</p>}<Link className="text-link" to={peopleLink('activity', { person: person.id })}>View personnel activity</Link></details>
    {!full && <Link className="op-button" to={peopleLink('personnel/' + person.id)}>Open full personnel details</Link>}
    {action === 'assign' && <AssignmentDialog key={person.id} person={person} options={options} onClose={() => setAction(null)} onSaved={() => setSaved(true)} />}
    {action === 'record' && <CheckInDialog key={person.id} person={person} options={options} onClose={() => setAction(null)} />}
  </div>;
}
export function PersonnelDrawer({ options }: { options: PersonnelOptions }) {
  const { params, query, change } = usePersonnelQuery();
  const id = params.get('inspect') ?? '';
  const { data, loading, error, refresh } = usePersonnelRead('get', query, id);
  if (!id) return null;
  return <Overlay sheet open onOpenChange={open => { if (!open) change('inspect', ''); }} title={data?.person.name ?? 'Personnel detail'} description={data ? `${data.person.id} · Operational identity, assignment and accountability.` : 'Loading a personnel record within your permitted scope.'}>
    {data ? <><PeopleNotices error={error} retry={refresh} /><PersonDetailContent detail={data} options={options} /></> : <PeopleReadState loading={loading} error={error} title="personnel detail" retry={refresh} />}
  </Overlay>;
}
export function PersonDetailPage() {
  const { personId = '' } = useParams();
  const { query } = usePersonnelQuery();
  const { data, error, loading, refresh } = usePersonnelRead('get', query, personId);
  const choices = usePersonnelRead('list', query);
  return <div className="command-workspace people-workspace"><PeopleHeading title={data?.person.name ?? 'Personnel detail'} description={personId + ' · Operational identity and history'} active="personnel" refresh={refresh} loading={loading}><Link className="op-button" to={peopleLink('personnel')}>Personnel registry</Link></PeopleHeading><PeopleNotices error={data ? error : undefined} retry={refresh} />{data && choices.data ? <Panel title="Operational personnel record"><PersonDetailContent full detail={data} options={choices.data.options} /></Panel> : <PeopleReadState loading={loading || choices.loading} error={error ?? choices.error} title="personnel record" retry={() => { refresh(); choices.refresh(); }} />}</div>;
}
