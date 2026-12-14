import { ArrowLeft, ArrowRight, ChevronRight, FilePenLine, RefreshCw, ShieldAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { useOperations } from '../../app/operations';
import { useSession } from '../../app/session';
import { demoExpeditionRepository, lifecycleActions } from '../../data/expeditions';
import { expeditionCapabilities, expeditionLink, expeditionSections, lifecycleLabels, lifecycleTone, operationalDate, scopedModule, sectionSlugs, type ExpeditionDetail, type ExpeditionLifecycle } from '../../domain/expeditions';
import { Notice, Overlay, Status } from '../../shared/operational-ui';
import { ExpeditionNotices, ExpeditionReadState, Freshness } from './ExpeditionUI';
import { ExpeditionSection } from './ExpeditionSections';
import { useExpeditionRead } from './useExpeditions';

function actionLabel(action: ExpeditionLifecycle | 'archive' | 'restore') {
  return action === 'archive' ? 'Archive expedition' : action === 'restore' ? 'Restore expedition' : action === 'closed' ? 'Mark expedition completed' : action === 'closing' ? 'Begin closure review' : action === 'cancelled' ? 'Cancel expedition' : 'Move to ' + lifecycleLabels[action];
}
function LifecycleReview({ record, open, close, saved }: { record: ExpeditionDetail; open: boolean; close: () => void; saved: () => void }) {
  const { session } = useSession();
  const { offline, scenario } = useOperations();
  const actions = lifecycleActions(record);
  const [action, setAction] = useState(actions[0]!);
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function confirm() {
    if (!session) return;
    if (!reason.trim()) { setError('Record a reason before confirming the lifecycle change.'); document.getElementById('lifecycle-reason')?.focus(); return; }
    setBusy(true); setError('');
    try { await demoExpeditionRepository.changeLifecycle(session, record.id, record.version, action, reason, { offline, scenario }); saved(); close(); }
    catch (failure) { setError(failure instanceof Error ? failure.message : 'Lifecycle change was not saved. Refresh and review again.'); }
    finally { setBusy(false); }
  }
  return <Overlay open={open} onOpenChange={next => { if (!next && !busy) close(); }} title="Review expedition lifecycle" description={record.id + ' · ' + record.name + '. This changes the local demo record and retains its history.'}>
    <div className="exp-stack"><label className="exp-field">Transition<select value={action} disabled={busy} onChange={event => setAction(event.target.value as typeof action)}>{actions.map(item => <option key={item} value={item}>{actionLabel(item)}</option>)}</select></label>
    <Notice status={record.blockersList.length || record.criticalExceptions ? 'warning' : 'informational'}>{record.blockersList.length} recorded blockers · {record.criticalExceptions} critical exceptions · {record.readiness.filter(item => !['healthy', 'normal', 'complete'].includes(item.status)).length} readiness domains require review. No official activation or closure policy is configured in this demo.</Notice>
    {action === 'closed' && <p className="exp-panel-note">Confirm the return and handoff have been reviewed. Completing this demo record does not resolve source incidents or dependencies.</p>}
    {action === 'archive' && <p className="exp-panel-note">The expedition moves to Archived and remains readable. An admin can restore it.</p>}
    <label className="exp-field" htmlFor="lifecycle-reason">Reason / review outcome <span aria-hidden="true">*</span><textarea id="lifecycle-reason" value={reason} onChange={event => setReason(event.target.value)} required maxLength={2000} disabled={busy} aria-invalid={!!error} aria-describedby={error ? 'lifecycle-error' : undefined} rows={3} /></label>
    {error && <p id="lifecycle-error" className="exp-form-error" role="alert">{error}</p>}
    <div className="exp-form-actions"><button className="op-button" type="button" disabled={busy} onClick={close}>Keep current lifecycle</button><button className="op-button exp-primary" type="button" disabled={busy || offline} onClick={confirm}>{busy ? 'Saving review…' : actionLabel(action)}</button></div></div>
  </Overlay>;
}
export function ExpeditionDetailPage() {
  const { expeditionId = '', section = 'overview' } = useParams();
  const { session } = useSession();
  const { scope, offline, scenario, setScenario } = useOperations();
  const [params] = useSearchParams();
  const { data: record, loading, error, refresh } = useExpeditionRead<ExpeditionDetail>('detail', expeditionId);
  const [review, setReview] = useState(false);
  const [message, setMessage] = useState('');
  const validSection = sectionSlugs.includes(section as typeof sectionSlugs[number]);
  useEffect(() => { if (params.get('focus') === 'readiness' && record && section === 'plan') document.getElementById('exp-readiness')?.scrollIntoView(); }, [params, record, section]);
  const retry = () => { if (scenario === 'error') setScenario('normal'); else refresh(); };
  const listParams = new URLSearchParams(params); listParams.delete('focus'); listParams.delete('created');
  const back = '/app/expeditions' + (listParams.size ? '?' + listParams : '');
  if (!session) return null;
  if (!record) return <div className="exp-stack"><Link className="text-link" to={back}><ArrowLeft size={14} aria-hidden="true" />Return to expeditions</Link><ExpeditionReadState loading={loading} error={error} title="expedition workspace" retry={retry} /></div>;
  const caps = expeditionCapabilities(session, record);
  const outside = scope.expedition !== 'all' && scope.expedition !== record.id || scope.location !== 'all' && !record.destinationIds.includes(scope.location);
  const changes = lifecycleActions(record).filter(action => action === 'archive' || action === 'restore' ? caps.archive : caps.lifecycle);
  const progression = ['draft', 'preparing', 'active', 'closing', 'closed'] as const;
  return <div className="command-workspace expeditions-workspace">
    <p className="op-breadcrumb"><Link to={back}>Expeditions</Link><ChevronRight size={12} aria-hidden="true" /><span>{record.id}</span><ChevronRight size={12} aria-hidden="true" /><span>{expeditionSections[sectionSlugs.indexOf(section as typeof sectionSlugs[number])] ?? 'Unknown section'}</span></p>
    <div className="command-heading exp-detail-heading"><div><h1>{record.name}</h1><p>{record.id} · {record.primaryLocation} · Lead: {record.lead || 'Not assigned'}</p></div><div className="command-heading__actions">{caps.edit && <Link className="op-button" to={'/app/expeditions/' + encodeURIComponent(record.id) + '/edit'}><FilePenLine size={14} aria-hidden="true" />Edit plan</Link>}{changes.length > 0 && <button className="op-button" type="button" disabled={offline || loading} onClick={() => setReview(true)}>{record.archived ? 'Restore record' : record.lifecycle === 'closed' || record.lifecycle === 'cancelled' ? 'Archive record' : 'Review lifecycle'}</button>}<button className="op-icon-button" type="button" disabled={offline || loading} aria-label="Refresh expedition detail" onClick={retry}><RefreshCw size={15} aria-hidden="true" /></button></div></div>
    <div className="exp-identity-line"><Status status={lifecycleTone[record.lifecycle]} label={lifecycleLabels[record.lifecycle]} /><span>{record.phase}</span><span className="exp-identity-label">Operational assessment</span><Status status={scenario === 'stale' ? 'stale' : record.health} /><span className="exp-date-range">{operationalDate(record.startDate)} → {operationalDate(record.endDate)}</span>{record.archived && <Status status="informational" label="Archived" />}</div>
    <Freshness record={record} />
    {outside && <Notice status="informational">Viewing this expedition outside your previous filter. Its identity is shown above. <Link className="text-link" to={back}>Return to filtered registry</Link></Notice>}
    {(params.has('created') || message) && <Notice status="complete">{message || 'Expedition saved in local demo storage. No server submission or synchronization has occurred.'}</Notice>}
    <ExpeditionNotices record={record} error={error} retry={retry} />
    {record.criticalExceptions > 0 && <div className="critical-banner"><span className="critical-banner__symbol"><ShieldAlert size={20} aria-hidden="true" /></span><div><strong>Open expedition safety exception</strong><p>INC-026 · Team Alpha · 4 personnel reported sheltered · Response lead: R. Nair</p></div><span className="critical-label">CRITICAL</span><Link className="op-button" to={expeditionLink(record.id, 'safety')}>Review safety<ArrowRight size={14} aria-hidden="true" /></Link></div>}
    <ol className="exp-lifecycle" aria-label="Expedition lifecycle">{progression.map((stage, index) => <li key={stage} aria-current={record.lifecycle === stage ? 'step' : undefined} className={record.lifecycle === stage ? 'is-current' : progression.indexOf(record.lifecycle as typeof progression[number]) > index ? 'is-past' : ''}><span>{lifecycleLabels[stage]}</span>{index < progression.length - 1 && <ChevronRight size={13} aria-hidden="true" />}</li>)}</ol>
    {record.lifecycle === 'cancelled' && <Notice status="informational">Cancelled expedition. The planning record and history remain readable.</Notice>}
    <nav className="exp-context-tabs" aria-label="Expedition sections">{expeditionSections.map((label, index) => <Link key={label} aria-current={section === sectionSlugs[index] ? 'page' : undefined} className={section === sectionSlugs[index] ? 'is-active' : ''} to={expeditionLink(record.id, sectionSlugs[index]) + '?' + listParams}>{label}{label === 'Safety' && record.criticalExceptions > 0 && <span>{record.criticalExceptions}</span>}</Link>)}</nav>
    <div className="exp-section" key={section}>{validSection ? <ExpeditionSection section={section} record={record} /> : <Notice status="informational">This expedition section does not exist. <Link to={expeditionLink(record.id)}>Open overview</Link></Notice>}</div>
    {caps.export && <div className="exp-detail-foot"><span>Source workflows remain in their dedicated modules.</span><Link className="text-link" to={scopedModule('reports', record.id)}>Situation reports<ArrowRight size={13} aria-hidden="true" /></Link></div>}
    {review && <LifecycleReview key={record.version} record={record} open={review} close={() => setReview(false)} saved={() => { setMessage('Lifecycle review saved in local demo storage. Source incidents remain unchanged.'); refresh(); }} />}
  </div>;
}
