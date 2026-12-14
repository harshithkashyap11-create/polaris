import { ArrowRight, Search, SlidersHorizontal } from 'lucide-react';
import { useSearchParams } from 'react-router';
import { useOperations } from '../../app/operations';
import { inScope, utcTime, type AttentionItem } from '../../domain/operations';
import { DataState, DataTable, Panel, Status, type TableColumn } from '../../shared/operational-ui';

const priorityRank = { critical: 0, warning: 1, informational: 2 };
export function AttentionQueue({ inspect, expanded }: { inspect: (id: string) => void; expanded: boolean }) {
  const { snapshot, scope } = useOperations();
  const [params, setParams] = useSearchParams();
  const query = params.get('q') ?? '';
  const priority = params.get('priority') ?? 'all';
  const sort = params.get('sort') ?? 'priority';
  const direction = params.get('direction') ?? 'ascending';
  function update(patch: Record<string, string>) { setParams(previous => { const next = new URLSearchParams(previous); Object.entries(patch).forEach(([key, value]) => value ? next.set(key, value) : next.delete(key)); return next; }, { replace: true }); }
  const scoped = snapshot?.attention.filter(item => inScope(item, scope)) ?? [];
  const filtered = scoped.filter(item => (priority === 'all' || item.severity === priority) && `${item.id} ${item.title} ${item.owner}`.toLowerCase().includes(query.toLowerCase()));
  const ordered = [...filtered].sort((a, b) => {
    const compared = sort === 'updated' ? Date.parse(a.receivedAt) - Date.parse(b.receivedAt) : priorityRank[a.severity] - priorityRank[b.severity];
    return (direction === 'descending' ? -compared : compared) || a.id.localeCompare(b.id);
  });
  // Keep every critical issue visible even in the compact overview.
  const records = expanded ? ordered : ordered.filter((item, index) => index < 5 || item.severity === 'critical');
  function toggle(column: string) { update({ sort: column, direction: sort === column && direction === 'ascending' ? 'descending' : 'ascending' }); }
  const columns: TableColumn<AttentionItem>[] = [
    { id: 'severity', label: 'Priority', className: 'priority-column', sort: { direction: sort === 'priority' ? direction as 'ascending' | 'descending' : 'none', toggle: () => toggle('priority') }, render: item => <Status status={item.severity} label={item.severity === 'warning' ? 'Warning' : item.severity === 'informational' ? 'Monitor' : 'Critical'} /> },
    { id: 'issue', label: 'Operational issue', render: item => <><button type="button" id={`issue-${item.id}`} className="record-link" aria-current={params.get('issue') === item.id ? 'true' : undefined} onClick={() => inspect(item.id)}>{item.title}</button><small><span className="mono">{item.id}</span> · {snapshot?.locations.find(location => location.id === item.locationId)?.name} · {item.status}</small></> },
    { id: 'owner', label: 'Owner', className: 'owner-column', render: item => <span className="table-owner"><span className="owner-initials" aria-hidden="true">{item.ownerInitials}</span>{item.owner}</span> },
    { id: 'updated', label: 'Receipt', className: 'receipt-column', sort: { direction: sort === 'updated' ? direction as 'ascending' | 'descending' : 'none', toggle: () => toggle('updated') }, render: item => <span className="mono">{utcTime(item.receivedAt)}<small>UTC</small></span> },
    { id: 'action', label: 'Action', className: 'action-column', render: item => <button className="queue-action" type="button" onClick={() => inspect(item.id)} aria-label={`${item.action}: ${item.id}`}><span>{item.action}</span><ArrowRight size={15} aria-hidden="true" /></button> },
  ];
  return <Panel title="Needs attention" aside={<span className="panel-count">{scoped.length}</span>} className="attention-panel"><div className="queue-filters"><label className="queue-search"><Search size={15} aria-hidden="true" /><span className="sr-only">Filter attention queue</span><input placeholder="Filter issues or identifiers…" value={query} onChange={event => update({ q: event.target.value })} /></label><label className="queue-priority"><SlidersHorizontal size={14} aria-hidden="true" /><span className="sr-only">Filter by priority</span><select value={priority} onChange={event => update({ priority: event.target.value })}><option value="all">All priorities</option><option value="critical">Critical</option><option value="warning">Warning</option><option value="informational">Monitor</option></select></label></div>
    {records.length > 0 ? <DataTable label="Operational attention queue" records={records} columns={columns} selectedId={params.get('issue') ?? undefined} /> : <DataState state="empty" title="No issues match these filters" description="Change the search or priority to inspect other issues in this scope." onRetry={() => update({ q: '', priority: 'all' })} />}
    <div className="panel-bottom"><span role="status">Showing {records.length} of {filtered.length} matching issues</span><button type="button" className="text-link" onClick={() => update({ view: expanded ? 'overview' : 'attention' })}>{expanded ? 'Compact overview' : 'View full queue'}<ArrowRight size={13} aria-hidden="true" /></button></div>
  </Panel>;
}
