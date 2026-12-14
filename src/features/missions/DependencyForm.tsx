import { useRef, useState, type FormEvent } from 'react';
import { useOperations } from '../../app/operations';
import { useSession } from '../../app/session';
import { demoMissionRepository, clearMissionDraft, readMissionDraft, saveMissionDraft, type MissionDraft } from '../../data/missions';
import { personnelTeams } from '../../data/personnel-fixtures';
import { calculateImpact, validateDependency } from '../../domain/dependencies';
import type { DependencyEdge, DependencyInput, MissionSnapshot } from '../../domain/missions';
import { nodeKindLabels } from '../../domain/missions';
import { operationalDate } from '../../domain/expeditions';
import { Notice, Overlay } from '../../shared/operational-ui';
import { ImpactPanel } from './DependencyChain';

function errorText(cause: unknown) { return cause instanceof Error ? cause.message : 'The dependency could not be saved. Your input is retained.'; }
export function DependencyForm({ snapshot, operationId, editing, close, saved }: { snapshot: MissionSnapshot; operationId: string; editing?: DependencyEdge; close: () => void; saved: (id: string) => void }) {
  const { session } = useSession(); const { scenario, offline } = useOperations();
  const draftScope = editing ? editing.id : operationId || 'new';
  const [commandId] = useState(() => crypto.randomUUID());
  const [input, setInput] = useState<DependencyInput>(() => editing ? { from: editing.from, to: editing.to, condition: editing.condition, owner: editing.owner, teamId: editing.teamId, expectedResolution: editing.expectedResolution, severity: editing.severity } : { from: '', to: operationId || snapshot.operations[0]?.id || '', condition: '', owner: '', teamId: '', expectedResolution: null, severity: 'warning' });
  const [expectedVersion, setExpectedVersion] = useState(editing?.version ?? null);
  const [search, setSearch] = useState(''); const [review, setReview] = useState(false); const [busy, setBusy] = useState(false);
  const [error, setError] = useState(''); const [draftNotice, setDraftNotice] = useState('');
  const errorRef = useRef<HTMLDivElement>(null); const reviewRef = useRef<HTMLHeadingElement>(null);
  const target = snapshot.operations.find(item => item.id === input.to);
  const source = snapshot.nodes.find(item => item.id === input.from);
  const prerequisites = snapshot.nodes.filter(node => node.expeditionId === target?.expeditionId && node.kind !== 'team_activity' && (node.id === input.from || `${node.id} ${node.label} ${node.kind} ${node.state}`.toLowerCase().includes(search.toLowerCase())));
  const locked = editing && !editing.waivable;
  function change<K extends keyof DependencyInput>(key: K, value: DependencyInput[K]) { setInput(previous => ({ ...previous, [key]: value })); setError(''); setReview(false); setDraftNotice(''); }
  function showError(cause: unknown) { setError(errorText(cause)); requestAnimationFrame(() => errorRef.current?.focus()); }
  function draft(): MissionDraft { return { ...input, editingId: editing?.id ?? null, expectedVersion }; }
  function saveDraft(thenClose = false) {
    if (!session) return;
    try { saveMissionDraft(session, draftScope, draft()); setDraftNotice('Dependency draft saved on this device. It has not changed any operation.'); if (thenClose) close(); }
    catch (cause) { showError(cause); }
  }
  function restoreDraft() {
    if (!session) return;
    try {
      const savedDraft = readMissionDraft(session, draftScope);
      if (!savedDraft) { setDraftNotice('No draft saved for this form on this device.'); return; }
      if (savedDraft.editingId !== (editing?.id ?? null)) throw new Error('This draft belongs to a different dependency. It has not been loaded or overwritten.');
      setInput(savedDraft); setExpectedVersion(savedDraft.expectedVersion); setReview(false); setError(''); setDraftNotice('Saved draft restored. Review the current prerequisite evidence before saving.');
    } catch (cause) { showError(cause); }
  }
  function reviewImpact(event: FormEvent) {
    event.preventDefault();
    try { validateDependency(snapshot, input, editing?.id); calculateImpact(snapshot, input.to); setError(''); setReview(true); requestAnimationFrame(() => reviewRef.current?.focus()); }
    catch (cause) { showError(cause); }
  }
  async function save() {
    if (!session || busy) return;
    setBusy(true); setError('');
    try {
      const context = { scenario, offline, commandId };
      const result = editing ? await demoMissionRepository.editDependency(session, editing.id, input, expectedVersion ?? editing.version, context) : await demoMissionRepository.createDependency(session, input, context);
      try { clearMissionDraft(session, draftScope); } catch { /* The accepted local dependency remains durable; a retained draft cannot change it. */ }
      saved(result.id);
    } catch (cause) { showError(cause); } finally { setBusy(false); }
  }
  return <Overlay className="mission-overlay" open onOpenChange={open => { if (!open && !busy) saveDraft(true); }} title={editing ? 'Edit dependency' : 'Create dependency'} description="Frontend demo. Record an explicit prerequisite, review its consequences, then save on this device. No backend engine or synchronization is connected.">
    <div className="mission-form people-form">{error && <div ref={errorRef} tabIndex={-1} role="alert" className="people-form-error"><strong>Dependency not accepted</strong><p>{error}</p><button className="text-link" type="button" onClick={() => { setReview(false); document.getElementById('mission-prerequisite')?.focus(); }}>Change prerequisite</button></div>}{draftNotice && <p role="status">{draftNotice}</p>}
      {!review ? <form onSubmit={reviewImpact}><fieldset disabled={busy}>
        <label>Blocked operation<select value={input.to} required disabled={!!locked} onChange={event => { const next = snapshot.operations.find(item => item.id === event.target.value); setInput(previous => ({ ...previous, to: event.target.value, from: snapshot.nodes.find(node => node.id === previous.from)?.expeditionId === next?.expeditionId ? previous.from : '' })); setError(''); }}>{snapshot.operations.map(item => <option key={item.id} value={item.id}>{item.id} · {item.name} · {item.expeditionId}</option>)}</select></label>
        <label>Search prerequisite entities<input type="search" value={search} disabled={!!locked} onChange={event => setSearch(event.target.value)} placeholder="Find cargo, asset, person, team, operation or milestone" /></label>
        <label>Prerequisite entity<select id="mission-prerequisite" required value={input.from} disabled={!!locked} onChange={event => change('from', event.target.value)}><option value="">Choose a prerequisite</option>{prerequisites.map(node => <option key={node.id} value={node.id}>{nodeKindLabels[node.kind]} · {node.id} · {node.label} · {node.state}</option>)}</select></label>
        {source && <small>{source.source} · {source.updatedAt ? operationalDate(source.updatedAt, true) : 'Observation time unknown'} · {source.freshness} evidence</small>}
        <label>Explicit condition<textarea required minLength={1} maxLength={500} rows={3} value={input.condition} disabled={!!locked} onChange={event => change('condition', event.target.value)} placeholder="What must be true before this operation can proceed?" /></label>
        {locked && <p className="mission-warning">This required physical prerequisite cannot be weakened or replaced. Review its owner or expected resolution.</p>}
        <div className="mission-form-columns"><label>Responsible owner<input required maxLength={100} value={input.owner} onChange={event => change('owner', event.target.value)} /></label><label>Responsible team<select value={input.teamId} onChange={event => change('teamId', event.target.value)}><option value="">Unassigned team</option>{personnelTeams.filter(team => team.expeditionId === target?.expeditionId).map(team => <option key={team.id} value={team.id}>{team.name}</option>)}</select></label></div>
        <div className="mission-form-columns"><label>Expected resolution (UTC, optional)<input type="datetime-local" value={input.expectedResolution?.slice(0, 16) ?? ''} onChange={event => change('expectedResolution', event.target.value ? event.target.value + ':00Z' : null)} /><small>Leave empty when resolution is unknown.</small></label><label>Impact severity<select value={input.severity} onChange={event => change('severity', event.target.value as DependencyInput['severity'])}><option value="critical">Critical</option><option value="warning">Warning</option><option value="informational">Informational</option></select></label></div>
        <div className="mission-form-actions"><button className="op-button" type="button" onClick={() => saveDraft()}>Save draft on device</button><button className="text-link" type="button" onClick={restoreDraft}>Restore saved draft</button><button className="op-button op-button--primary" type="submit">Review impact</button></div>
      </fieldset></form> : <div className="people-review"><h3 ref={reviewRef} tabIndex={-1}>Review dependency impact</h3><dl><div><dt>Blocked operation</dt><dd>{target?.name} · {input.to}</dd></div><div><dt>Prerequisite and condition</dt><dd>{source?.label} · {input.from}<p>{input.condition}</p></dd></div><div><dt>Owner / expected resolution</dt><dd>{input.owner} · {input.expectedResolution ? operationalDate(input.expectedResolution, true) : 'Resolution date unknown'}</dd></div><div><dt>Cycle validation</dt><dd>No cycle in the current snapshot. Validation runs again at save.</dd></div></dl><Notice status="partial">New or changed conditions require verification and start as Unknown. No operation will start automatically. New dependencies have no scheduling lag; precise date impact is unavailable until that contract is supplied.</Notice><ImpactPanel sourceId={input.to} snapshot={snapshot} /><div className="mission-form-actions"><button type="button" className="op-button" disabled={busy} onClick={() => setReview(false)}>Back to condition</button><button type="button" className="op-button op-button--primary" disabled={busy} onClick={save}>{busy ? 'Saving locally…' : 'Save mock dependency'}</button></div></div>}
      <button className="text-link mission-form-cancel" type="button" disabled={busy} onClick={() => saveDraft(true)}>Cancel · preserve draft</button>
    </div>
  </Overlay>;
}
