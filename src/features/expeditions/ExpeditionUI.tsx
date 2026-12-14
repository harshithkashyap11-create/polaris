import { ArrowRight, Clock3 } from 'lucide-react';
import { Link } from 'react-router';
import { useOperations } from '../../app/operations';
import type { ServiceError } from '../../data/contracts';
import { expeditionLink, operationalDate, type ExpeditionDetail, type ExpeditionSummary } from '../../domain/expeditions';
import { DataState, Notice, Status } from '../../shared/operational-ui';

export function ExpeditionReadState({ loading, error, title, retry }: { loading: boolean; error?: ServiceError; title: string; retry: () => void }) {
  return <DataState state={error?.code === 'forbidden' ? 'denied' : error?.code === 'not_found' ? 'empty' : loading ? 'loading' : 'error'} title={error?.code === 'forbidden' ? 'Expedition access unavailable' : error?.code === 'not_found' ? 'Expedition not found' : loading ? 'Loading ' + title : 'Could not load ' + title} description={error?.message ?? 'Loading the expedition snapshot. Readiness is unverified until records arrive.'} onRetry={error?.code !== 'forbidden' && error?.code !== 'not_found' && !loading ? retry : undefined} />;
}
export function ExpeditionNotices({ record, error, retry }: { record?: ExpeditionSummary; error?: ServiceError; retry: () => void }) {
  const { offline, scenario } = useOperations();
  return <>
    {offline && <Notice status="offline">Offline · Retained demo snapshot. Operational editing is unavailable; no changes have been sent to a server.</Notice>}
    {(scenario === 'stale' || record?.sync === 'stale' || record?.sync === 'partial') && <Notice status={record?.sync === 'partial' && scenario !== 'stale' ? 'partial' : 'stale'}>{record?.sync === 'partial' && scenario !== 'stale' ? 'Maitri reporting is stale; expedition coverage is partial.' : 'Expedition data is stale; current readiness cannot be established.'} Last successful fixture exchange: {record?.lastSync ? operationalDate(record.lastSync, true) : '29 Sep 2026, 06:38 UTC'}. Retained values require verification.</Notice>}
    {scenario === 'partial' && <Notice status="partial">Partial demo coverage. Missing source data must be reviewed in the owning module.</Notice>}
    {scenario === 'syncing' && <Notice status="syncing">Simulated exchange in progress. Retained records remain visible; delivery is unverified.</Notice>}
    {scenario === 'failed' && <Notice status="failed">Simulated sync failure. Expedition writes will report a save failure and preserve your input.</Notice>}
    {error && <Notice status="warning">{error.message} <button className="text-link" type="button" onClick={retry}>Retry expedition read</button></Notice>}
  </>;
}
export function Freshness({ record }: { record: ExpeditionSummary }) {
  return <div className="snapshot-line"><Clock3 size={13} aria-hidden="true" /><span>Updated {operationalDate(record.updatedAt, true)}</span><Status status={record.localOnly || !record.lastSync ? 'informational' : record.sync} label={record.localOnly || !record.lastSync ? 'Local demo record · no server sync' : undefined} subtle /></div>;
}
export function ReadinessRows({ record }: { record: ExpeditionDetail }) {
  const { scenario } = useOperations();
  const readiness = scenario === 'stale' ? record.readiness.map(item => ({ ...item, status: 'stale' as const })) : record.readiness;
  return <ul className="exp-readiness">{readiness.map(item => <li key={item.id}><div><Link to={expeditionLink(record.id, item.section)}>{item.name}<ArrowRight size={12} aria-hidden="true" /></Link><p>{item.detail}</p><small>Owner: {item.owner}</small></div><Status status={item.status} label={item.status === 'healthy' ? 'Ready' : undefined} subtle /></li>)}</ul>;
}
