import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useOperations } from '../../app/operations';
import { useSession } from '../../app/session';
import { demoPersonnelRepository } from '../../data/personnel';
import { personnelTime, type AssignmentInput, type CheckIn, type PersonnelOptions, type PersonnelRow } from '../../domain/personnel';
import { Notice, Overlay, Status } from '../../shared/operational-ui';
import { Delivery } from './PersonnelUI';

export function AssignmentDialog({ person, options, onClose, onSaved }: { person: PersonnelRow; options: PersonnelOptions; onClose: () => void; onSaved: () => void }) {
  const { session } = useSession();
  const { offline, scenario } = useOperations();
  const [input, setInput] = useState<AssignmentInput>({ expeditionId: person.assignment?.expeditionId ?? '', teamId: person.assignment?.teamId ?? null, locationId: person.assignment?.locationId ?? '', roleId: person.roleId, duty: person.assignment?.duty ?? '', reason: '' });
  const [review, setReview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const reviewRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (review) reviewRef.current?.focus(); }, [review]);
  const teams = options.teams.filter(team => team.expeditionId === input.expeditionId);
  const expedition = options.expeditions.find(item => item.id === input.expeditionId);
  const label = (items: { id: string; name: string }[], id: string | null | undefined) => items.find(item => item.id === id)?.name ?? 'Not assigned';
  async function submit(event: FormEvent) {
    event.preventDefault(); setError('');
    if (!review) { setReview(true); return; }
    if (!session || saving) return;
    setSaving(true);
    try { await demoPersonnelRepository.assign(session, person.id, person.version, input, { offline, scenario }); onSaved(); onClose(); }
    catch (error) { setError(error instanceof Error ? error.message : 'Assignment could not be saved. Your input is retained.'); }
    finally { setSaving(false); }
  }
  return <Overlay open onOpenChange={open => { if (!open && !saving) onClose(); }} title="Change assignment" description={`${person.name} · ${person.id}. Review the operational role and assignment separately before saving.`}>
    <form className="people-form" onSubmit={submit}>
      {offline && <Notice status="offline">Reconnect before saving an assignment. Your form remains available.</Notice>}
      {error && <p className="people-form-error" role="alert">{error}</p>}
      {!review ? <fieldset disabled={saving}><legend className="sr-only">Assignment details</legend>
        <label>Expedition<select aria-label="Expedition" required value={input.expeditionId} onChange={event => setInput({ ...input, expeditionId: event.target.value, teamId: null, locationId: '', duty: '' })}><option value="">Choose expedition</option>{options.expeditions.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
        <label>Team<select aria-label="Team" value={input.teamId ?? ''} onChange={event => { const team = teams.find(item => item.id === event.target.value); setInput({ ...input, teamId: team?.id ?? null, locationId: team?.locationId ?? input.locationId, duty: team?.duty ?? input.duty }); }}><option value="">No team assignment</option>{teams.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
        <label>Assigned station / base<select aria-label="Assigned station / base" required value={input.locationId} onChange={event => setInput({ ...input, locationId: event.target.value, teamId: teams.find(item => item.id === input.teamId)?.locationId === event.target.value ? input.teamId : null })}><option value="">Choose destination</option>{options.locations.filter(item => expedition?.destinationIds.includes(item.id)).map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
        <label>Operational role<select aria-label="Operational role" required value={input.roleId} onChange={event => setInput({ ...input, roleId: event.target.value })}>{options.roles.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select><small>Role describes responsibility. Duty describes this assignment.</small></label>
        <label>Assignment duty<input required maxLength={200} value={input.duty} onChange={event => setInput({ ...input, duty: event.target.value })} /></label>
        <label>Reason for change<textarea required maxLength={1000} rows={3} value={input.reason} onChange={event => setInput({ ...input, reason: event.target.value })} /></label>
      </fieldset> : <div className="people-review"><h3 ref={reviewRef} tabIndex={-1}>Review assignment change</h3><dl>
        <div><dt>Person affected</dt><dd>{person.name} · {person.id}</dd></div>
        <div><dt>Current assignment</dt><dd>{person.assignment?.expeditionId ?? 'Unassigned'} · {label(options.teams, person.assignment?.teamId)} · {label(options.locations, person.assignment?.locationId)}</dd></div>
        <div><dt>New assignment</dt><dd>{label(options.expeditions, input.expeditionId)} · {label(options.teams, input.teamId)} · {label(options.locations, input.locationId)}</dd></div>
        <div><dt>Operational role</dt><dd>{label(options.roles, person.roleId)} → {label(options.roles, input.roleId)}</dd></div>
        <div><dt>Duty</dt><dd>{input.duty}</dd></div><div><dt>Reason</dt><dd>{input.reason}</dd></div>
      </dl><p>The current assignment will end and remain in history. Check-in observations keep their original expedition, team and location. A changed reporting scope requires a new domain-supplied schedule.</p><Notice status="pending">This saves a local demo assignment and audit event. No operational server submission is available.</Notice></div>}
      <div className="people-form-actions"><button className="op-button" type="button" disabled={saving} onClick={() => review ? setReview(false) : onClose()}>{review ? 'Back to assignment' : 'Cancel'}</button><button className="op-button exp-primary" type="submit" disabled={saving || offline}>{saving ? 'Saving locally…' : review ? 'Confirm assignment' : 'Review assignment'}</button></div>
    </form>
  </Overlay>;
}

export function CheckInDialog({ person, options, onClose }: { person: PersonnelRow; options: PersonnelOptions; onClose: () => void }) {
  const { session } = useSession();
  const { offline, scenario } = useOperations();
  // Keep the operation identity through retries. The repository also deduplicates by reporting window.
  const [operationId] = useState(() => crypto.randomUUID());
  const [observedAt, setObservedAt] = useState(() => new Date().toISOString().slice(0, 16));
  const [locationId, setLocationId] = useState(person.assignment?.locationId ?? '');
  const [note, setNote] = useState('');
  const [review, setReview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ record: CheckIn; duplicate: boolean }>();
  const reviewRef = useRef<HTMLHeadingElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (result) resultRef.current?.focus(); else if (review) reviewRef.current?.focus(); }, [review, result]);
  const location = (id: string) => options.locations.find(item => item.id === id)?.name ?? id;
  async function submit(event: FormEvent) {
    event.preventDefault(); setError('');
    const iso = new Date(observedAt + 'Z');
    if (!observedAt || Number.isNaN(iso.getTime()) || iso.getTime() > Date.now()) { setError('Enter a valid observation time in UTC that is not in the future.'); return; }
    if (!review) { setReview(true); return; }
    if (!session || !person.checkIn || saving) return;
    setSaving(true);
    try { setResult(await demoPersonnelRepository.record(session, { operationId, windowId: person.checkIn.id, observedAt: iso.toISOString(), locationId, note }, { offline, scenario })); }
    catch (error) { setError(error instanceof Error ? error.message : 'Check-in was not saved. Your input is retained.'); }
    finally { setSaving(false); }
  }
  return <Overlay open onOpenChange={open => { if (!open && !saving) onClose(); }} title="Record check-in" description={`${person.name} · ${person.id}. Record an observation for this person only; other team members are not covered.`}>
    {result ? <div ref={resultRef} tabIndex={-1} className="people-record-result" role="status"><Status status={result.record.delivery === 'pending' ? 'pending' : 'informational'} label={result.duplicate ? 'Already checked in for this window' : 'Recorded locally'} />
      <dl className="people-facts"><div><dt>Person</dt><dd>{person.name} · {person.id}</dd></div><div><dt>Observation</dt><dd>{personnelTime(result.record.observedAt)}</dd></div><div><dt>Location</dt><dd>{location(result.record.locationId)}</dd></div><div><dt>Delivery</dt><dd><Delivery record={result.record} /></dd></div><div><dt>Server receipt</dt><dd>{result.record.receivedAt ? personnelTime(result.record.receivedAt) + ' · fictional fixture' : 'Not delivered'}</dd></div></dl>
      <p>{result.duplicate ? 'The existing record is shown. No duplicate was created.' : 'Saved on this device. The domain-supplied reporting state remains visible until a server accepts the observation. This does not resolve a related incident.'}</p><button className="op-button" type="button" onClick={onClose}>Close recording</button>
    </div> : <form className="people-form" onSubmit={submit}>
      {offline && <Notice status="offline">Offline · This report can be saved on this device and will remain pending sync.</Notice>}
      {error && <p className="people-form-error" role="alert">{error}</p>}
      <dl className="people-facts"><div><dt>Expedition / team</dt><dd>{person.assignment?.expeditionId} · {options.teams.find(item => item.id === person.assignment?.teamId)?.name ?? 'No team'}</dd></div><div><dt>Expected</dt><dd>{personnelTime(person.checkIn?.expectedAt ?? null)}</dd></div><div><dt>Reporter</dt><dd>{session?.name} · {['field', 'scientist'].includes(session?.role ?? '') ? 'Self report' : 'On behalf of named person'}</dd></div></dl>
      {!review ? <fieldset disabled={saving}><legend className="sr-only">Check-in observation</legend><label>Observation time (UTC)<input aria-label="Observation time (UTC)" type="datetime-local" required value={observedAt} onChange={event => setObservedAt(event.target.value)} /><small>Observation time is distinct from recording and receipt time.</small></label><label>Observation location<select aria-label="Observation location" required value={locationId} onChange={event => setLocationId(event.target.value)}><option value="">Choose operational location</option>{options.locations.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select><small>Manually reported location; no live or GPS tracking.</small></label><label>Note (optional)<textarea rows={3} maxLength={1000} value={note} onChange={event => setNote(event.target.value)} /></label></fieldset> : <div className="people-review"><h3 ref={reviewRef} tabIndex={-1}>Confirm identity and observation</h3><p><strong>{person.name} · {person.id}</strong><br />{personnelTime(new Date(observedAt + 'Z').toISOString())}<br />{location(locationId)}</p>{note && <p>{note}</p>}<Notice status="pending">Save locally · Pending sync. No server delivery is available in this demo.</Notice></div>}
      <div className="people-form-actions"><button className="op-button" type="button" disabled={saving} onClick={() => review ? setReview(false) : onClose()}>{review ? 'Back to observation' : 'Cancel'}</button><button className="op-button exp-primary" type="submit" disabled={saving || !person.checkIn}>{saving ? 'Saving locally…' : review ? 'Save check-in locally' : 'Review check-in'}</button></div>
    </form>}
  </Overlay>;
}
