import { useOperations } from '../../app/operations';
import { personnelTime } from '../../domain/personnel';
import { DataState, DataTable, Panel, Status } from '../../shared/operational-ui';
import { PersonnelDrawer } from './PersonnelDetail';
import { PersonnelSubnav } from './PersonnelTable';
import { PeopleHeading, PeopleNotices, PeoplePagination, PeopleReadState, PersonnelFilters } from './PersonnelUI';
import { usePersonnelQuery, usePersonnelRead } from './usePersonnel';

export function PersonnelActivity() {
  const { query, change, clear } = usePersonnelQuery();
  const { data, loading, error, refresh } = usePersonnelRead('activity', query);
  const { scenario, setScenario } = useOperations();
  const available = data && scenario !== 'loading' ? data : undefined;
  const retry = () => scenario === 'error' ? setScenario('normal') : refresh();
  return <div className="command-workspace people-workspace"><PeopleHeading title="Personnel activity" description="Assignment and accountability changes with actor, time and original scope." active="personnel" refresh={retry} loading={loading} /><PersonnelSubnav active="activity" /><PeopleNotices error={available ? error : undefined} retry={retry} capturedAt={available?.capturedAt} />{!available ? <PeopleReadState loading={loading} error={error} title="personnel activity" retry={retry} /> : <><Panel title="Personnel audit history"><PersonnelFilters options={available.options} mode="activity" />{available.records.length ? <DataTable label="Personnel activity" records={available.records} columns={[
    { id: 'at', label: 'Time (UTC) / actor', render: event => <>{personnelTime(event.at)}<small>{event.actor}</small></> },
    { id: 'person', label: 'Person / scope', render: event => <><button className="record-link people-record-link" type="button" onClick={() => change('inspect', event.personId)}>{event.personName}</button><small>{event.personId} · {event.expeditionId}</small></> },
    { id: 'change', label: 'Change', render: event => <><strong>{event.title}</strong><small>{event.detail}</small></> },
    { id: 'delivery', label: 'Provenance', render: event => <Status status={event.local ? 'pending' : 'informational'} label={event.local ? 'Local demo event' : 'Fictional source event'} subtle /> },
  ]} /> : <DataState state="empty" title="No personnel activity in this view" description="No matching audit events are supplied in your permitted scope." onRetry={clear} />}<PeoplePagination result={available} /></Panel><PersonnelDrawer options={available.options} /></>}</div>;
}
