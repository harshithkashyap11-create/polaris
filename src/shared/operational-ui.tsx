import { useId, useRef, type ReactNode } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import * as Tooltip from '@radix-ui/react-tooltip';
import { AlertTriangle, ArrowDown, ArrowUp, CheckCircle2, CircleDot, Clock3, Info, LoaderCircle, LockKeyhole, ShieldAlert, WifiOff, X, type LucideIcon } from 'lucide-react';
import type { OperationalStatus } from '../domain/operations';

const statuses: Record<OperationalStatus, { tone: string; label: string; icon: LucideIcon }> = {
  healthy: { tone: 'success', label: 'Healthy', icon: CheckCircle2 }, normal: { tone: 'info', label: 'Normal', icon: CircleDot },
  complete: { tone: 'success', label: 'Complete', icon: CheckCircle2 }, informational: { tone: 'info', label: 'Information', icon: Info },
  warning: { tone: 'warning', label: 'Attention', icon: AlertTriangle }, critical: { tone: 'critical', label: 'Critical', icon: ShieldAlert },
  emergency: { tone: 'critical', label: 'Emergency', icon: ShieldAlert }, delayed: { tone: 'warning', label: 'Delayed', icon: Clock3 },
  overdue: { tone: 'warning', label: 'Overdue', icon: Clock3 }, blocked: { tone: 'warning', label: 'Blocked', icon: LockKeyhole },
  offline: { tone: 'offline', label: 'Offline', icon: WifiOff }, syncing: { tone: 'info', label: 'Syncing', icon: LoaderCircle },
  partial: { tone: 'warning', label: 'Partial data', icon: Info }, stale: { tone: 'warning', label: 'Stale', icon: Clock3 },
  pending: { tone: 'pending', label: 'Pending', icon: Clock3 }, acknowledged: { tone: 'info', label: 'Acknowledged', icon: CheckCircle2 },
  unresolved: { tone: 'warning', label: 'Unresolved', icon: AlertTriangle }, sensitive: { tone: 'info', label: 'Sensitive', icon: LockKeyhole },
  failed: { tone: 'critical', label: 'Failed', icon: AlertTriangle },
};
export function Status({ status, label, subtle = false }: { status: OperationalStatus; label?: string; subtle?: boolean }) {
  const { icon: Icon, tone, label: defaultLabel } = statuses[status];
  return <span className={`op-status op-status--${tone} ${subtle ? 'op-status--subtle' : ''}`}><Icon size={13} aria-hidden="true" className={status === 'syncing' ? 'is-spinning' : ''} />{label ?? defaultLabel}</span>;
}
export function Panel({ title, aside, children, className = '' }: { title: string; aside?: ReactNode; children: ReactNode; className?: string }) {
  const id = useId();
  return <section className={`op-panel ${className}`} aria-labelledby={id}><div className="op-panel__header"><h2 id={id}>{title}</h2>{aside}</div>{children}</section>;
}
export function Hint({ label, children }: { label: string; children: ReactNode }) {
  return <Tooltip.Root><Tooltip.Trigger asChild>{children}</Tooltip.Trigger><Tooltip.Portal><Tooltip.Content className="op-tooltip" side="right" sideOffset={8}>{label}<Tooltip.Arrow /></Tooltip.Content></Tooltip.Portal></Tooltip.Root>;
}
export function Overlay({ open, onOpenChange, title, description, children, sheet = false, className = '' }: { open: boolean; onOpenChange: (open: boolean) => void; title: string; description: string; children: ReactNode; sheet?: boolean; className?: string }) {
  const contentRef = useRef<HTMLDivElement>(null);
  const returnFocus = useRef<{ node: HTMLElement | null; url: string }>({ node: null, url: '' });
  return <Dialog.Root open={open} onOpenChange={onOpenChange}><Dialog.Portal><Dialog.Overlay className="op-overlay" /><Dialog.Content ref={contentRef} className={`op-dialog ${sheet ? 'op-dialog--sheet' : ''} ${className}`} onOpenAutoFocus={event => {
    returnFocus.current = { node: document.activeElement instanceof HTMLElement ? document.activeElement : null, url: window.location.href };
    const input = contentRef.current?.querySelector('input');
    if (input) { event.preventDefault(); input.focus(); }
  }} onCloseAutoFocus={event => {
    event.preventDefault();
    const { node, url } = returnFocus.current;
    if (window.location.href === url && node?.isConnected) node.focus({ preventScroll: true });
    else if (!document.querySelector('.issue-detail')) document.getElementById('main-content')?.focus({ preventScroll: true });
  }}>
    <div className="op-dialog__header"><Dialog.Title>{title}</Dialog.Title><Dialog.Close className="op-icon-button" aria-label={`Close ${title}`}><X size={19} aria-hidden="true" /></Dialog.Close></div>
    <Dialog.Description className="op-dialog__description">{description}</Dialog.Description>{children}
  </Dialog.Content></Dialog.Portal></Dialog.Root>;
}
export function DataState({ state, title, description, onRetry }: { state: 'loading' | 'empty' | 'error' | 'denied' | 'offline'; title?: string; description?: string; onRetry?: () => void }) {
  const Icon = { loading: LoaderCircle, empty: CircleDot, error: AlertTriangle, denied: LockKeyhole, offline: WifiOff }[state];
  return <div className={`op-state op-state--${state}`} role={state === 'error' ? 'alert' : 'status'} aria-busy={state === 'loading'}>
    <Icon size={24} aria-hidden="true" className={state === 'loading' ? 'is-spinning' : ''} />
    <h3>{title ?? { loading: 'Loading command snapshot', empty: 'No operational records', error: 'Snapshot unavailable', denied: 'Access unavailable', offline: 'This record is not available offline' }[state]}</h3>
    <p>{description ?? 'Reconnect or choose another authorized scope to continue.'}</p>
    {onRetry && <button className="op-button" onClick={onRetry} type="button">{state === 'empty' ? 'Clear filters' : 'Try again'}</button>}
    {state === 'loading' && <div className="op-skeletons" aria-hidden="true"><span /><span /><span /></div>}
  </div>;
}
export type TableColumn<T> = { id: string; label: string; render: (record: T) => ReactNode; className?: string; sort?: { direction: 'ascending' | 'descending' | 'none'; toggle: () => void } };
export function DataTable<T extends { id: string }>({ label, records, columns, selectedId, groupBy }: { label: string; records: T[]; columns: TableColumn<T>[]; selectedId?: string; groupBy?: (record: T) => string }) {
  const groups = new Map<string, T[]>();
  records.forEach(record => { const group = groupBy?.(record) ?? ''; const items = groups.get(group); if (items) items.push(record); else groups.set(group, [record]); });
  // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- A labeled scroll region needs keyboard access to hidden columns.
  return <div className="op-table-wrap" role="region" aria-label={`${label}, scroll for more columns`} tabIndex={0}><table className="op-table"><caption className="sr-only">{label}</caption><thead><tr>{columns.map(column => <th key={column.id} scope="col" className={column.className} aria-sort={column.sort?.direction}>{column.sort ? <button className="table-sort" type="button" onClick={column.sort.toggle}>{column.label}{column.sort.direction === 'descending' ? <ArrowDown size={12} aria-hidden="true" /> : <ArrowUp size={12} aria-hidden="true" />}</button> : column.label}</th>)}</tr></thead>{[...groups].map(([group, items]) => <tbody key={group}>{groupBy && <tr className="op-table-group"><th scope="rowgroup" colSpan={columns.length}>{group}</th></tr>}{items.map(record => <tr key={record.id} className={record.id === selectedId ? 'is-selected' : ''}>{columns.map(column => <td key={column.id} className={column.className} data-label={column.label}>{column.render(record)}</td>)}</tr>)}</tbody>)}</table></div>;
}
export function Notice({ status, children }: { status: OperationalStatus; children: ReactNode }) {
  return <div className="op-notice" role="status"><Status status={status} />{children}</div>;
}
