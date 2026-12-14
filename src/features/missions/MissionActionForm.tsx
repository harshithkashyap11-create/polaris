import { useRef, useState, type FormEvent } from 'react';
import { useOperations } from '../../app/operations';
import { useSession } from '../../app/session';
import { demoMissionRepository } from '../../data/missions';
import { operationReadiness } from '../../domain/dependencies';
import type { DependencyEdge, MissionOperation, MissionSnapshot, VerificationInput } from '../../domain/missions';
import { executionLabels, verificationLabels } from '../../domain/missions';
import { operationalDate } from '../../domain/expeditions';
import { Notice, Overlay } from '../../shared/operational-ui';
import { ImpactPanel } from './DependencyChain';

export type MissionAction = { kind: 'verify'; edge: DependencyEdge } | { kind: 'waive'; edge: DependencyEdge } | { kind: 'progress'; operation: MissionOperation };
export function MissionActionForm({ action, snapshot, close, saved }: { action: MissionAction; snapshot: MissionSnapshot; close: () => void; saved: () => void }) {
  const { session } = useSession(); const { scenario, offline } = useOperations();
  const title = action.kind === 'verify' ? 'Record prerequisite evidence' : action.kind === 'waive' ? 'Waive dependency' : 'Record operation progress';
  const [state, setState] = useState(action.kind === 'progress' ? action.operation.execution : 'unknown');
  const [evidence, setEvidence] = useState(''); const [source, setSource] = useState('Demo operator observation');
  const [observedAt, setObservedAt] = useState(snapshot.capturedAt.slice(0, 16));
  const [resolution, setResolution] = useState(action.kind !== 'progress' ? action.edge.expectedResolution?.slice(0, 16) ?? '' : '');
  const [validity, setValidity] = useState('');
  const [scope, setScope] = useState(action.kind === 'waive' ? action.edge.to + ' only' : ''); const [expiry, setExpiry] = useState('');
  const [review, setReview] = useState(false); const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [success, setSuccess] = useState(false);
  const [commandId] = useState(() => crypto.randomUUID()); const reviewRef = useRef<HTMLHeadingElement>(null); const errorRef = useRef<HTMLDivElement>(null);
  const targetId = action.kind === 'progress' ? action.operation.id : action.edge.to;
  const readiness = operationReadiness(targetId, snapshot);
  function submit(event: FormEvent) { event.preventDefault(); setReview(true); setError(''); requestAnimationFrame(() => reviewRef.current?.focus()); }
  async function save() {
    if (!session || busy) return;
    setBusy(true); setError('');
    const context = { scenario, offline, commandId };
    try {
      if (action.kind === 'verify') await demoMissionRepository.verify(session, action.edge.id, { state: state as VerificationInput['state'], evidence, source, observedAt: observedAt + ':00Z', expectedResolution: resolution ? resolution + ':00Z' : null, validUntil: validity ? validity + ':00Z' : null }, action.edge.version, context);
      else if (action.kind === 'waive') await demoMissionRepository.waive(session, action.edge.id, { reason: evidence, scope, expiresAt: expiry ? expiry + ':00Z' : null }, action.edge.version, context);
      else await demoMissionRepository.updateOperation(session, action.operation.id, { execution: state as MissionOperation['execution'], evidence }, action.operation.version, context);
      setSuccess(true); saved();
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Local save failed. Your input is retained.'); requestAnimationFrame(() => errorRef.current?.focus()); } finally { setBusy(false); }
  }
  return <Overlay className="mission-overlay" open onOpenChange={open => { if (!open && !busy) close(); }} title={title} description="An explicit local demo change. Readiness can recalculate; no resource, personnel assignment or external decision is changed automatically."><div className="mission-form people-form">
    {error && <div ref={errorRef} tabIndex={-1} className="people-form-error" role="alert">{error}</div>}
    {success ? <><Notice status="pending">Saved locally · Pending sync. Headquarters has not received this simulated change.</Notice><button className="op-button" type="button" onClick={close}>Close review</button></> : !review ? <form onSubmit={submit}><fieldset disabled={busy}>
      {action.kind === 'verify' && <><label>Verification state<select value={state} onChange={event => setState(event.target.value)}>{Object.entries(verificationLabels).filter(([value]) => value !== 'waived' && (action.edge.waivable || value !== 'not_applicable')).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label><label>Observation source<input required maxLength={200} value={source} onChange={event => setSource(event.target.value)} /></label><label>Observed at (UTC)<input required type="datetime-local" value={observedAt} onChange={event => setObservedAt(event.target.value)} /></label>{snapshot.nodes.find(node => node.id === action.edge.from)?.kind === 'external' && <label>Observation valid until (UTC)<input type="datetime-local" required={state === 'satisfied'} value={validity} onChange={event => setValidity(event.target.value)} /><small>A valid observation does not start work or record an external departure decision automatically.</small></label>}<label>Expected resolution (UTC, optional)<input type="datetime-local" value={resolution} onChange={event => setResolution(event.target.value)} /></label></>}
      {action.kind === 'waive' && <><Notice status="warning">Waived remains distinct from Satisfied. Review downstream consequences and take responsibility for this exception.</Notice><label>Waiver scope<input required minLength={3} maxLength={300} value={scope} onChange={event => setScope(event.target.value)} /></label><label>Waiver expiry (UTC, optional)<input type="datetime-local" value={expiry} onChange={event => setExpiry(event.target.value)} /><small>Without expiry, this demo exception remains active until explicitly updated.</small></label></>}
      {action.kind === 'progress' && <><p>Current readiness: <strong>{readiness.state}</strong>. {readiness.explanation}</p><label>Execution status<select value={state} onChange={event => setState(event.target.value)}>{Object.entries(executionLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label></>}
      <label>{action.kind === 'waive' ? 'Waiver reason' : 'Evidence / reason'}<textarea required minLength={5} maxLength={action.kind === 'waive' ? 1000 : 2000} rows={4} value={evidence} onChange={event => setEvidence(event.target.value)} /></label><button className="op-button op-button--primary" type="submit">Review change</button>
    </fieldset></form> : <div className="people-review"><h3 ref={reviewRef} tabIndex={-1}>Review local change</h3><dl><div><dt>Target</dt><dd>{targetId}</dd></div><div><dt>Recorded change</dt><dd>{action.kind === 'progress' ? executionLabels[state as MissionOperation['execution']] : action.kind === 'waive' ? 'Waived' : verificationLabels[state as VerificationInput['state']]}</dd></div><div><dt>Evidence / reason</dt><dd>{evidence}</dd></div>{action.kind === 'waive' && <><div><dt>Scope / expiry</dt><dd>{scope} · {expiry ? operationalDate(expiry + ':00Z', true) : 'No expiry supplied'}</dd></div><div><dt>Responsible actor</dt><dd>{session?.name}</dd></div></>}</dl>{action.kind === 'waive' && <ImpactPanel sourceId={action.edge.from} snapshot={snapshot} />}<Notice status="pending">This change is saved on this device, including while offline. It remains pending sync. Conflicting versions are rejected.</Notice><div className="mission-form-actions"><button className="op-button" type="button" disabled={busy} onClick={() => setReview(false)}>Back to evidence</button><button className="op-button op-button--primary" type="button" disabled={busy} onClick={save}>{busy ? 'Saving locally…' : 'Save change locally'}</button></div></div>}
  </div></Overlay>;
}
