import { ArrowLeft, ArrowRight, Check, ChevronRight, Plus, Save, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useOperations } from '../../app/operations';
import { useSession } from '../../app/session';
import { demoExpeditionRepository, planSchema } from '../../data/expeditions';
import { blankPlan, expeditionCapabilities, expeditionLink, operationalDate, planErrors, type ExpeditionDetail, type ExpeditionPlan, type PlanningOptions } from '../../domain/expeditions';
import { DataState, Notice, Overlay, Panel, Status } from '../../shared/operational-ui';
import { ExpeditionNotices, ExpeditionReadState } from './ExpeditionUI';
import { planningDraftKey, useExpeditionRead } from './useExpeditions';

const steps = ['Mission & dates', 'Destinations & transport', 'Leadership & team', 'Cargo & resources', 'Milestones & readiness', 'Review'];
const stepFields: (keyof ExpeditionPlan)[][] = [['name', 'code', 'description', 'startDate', 'endDate'], ['primaryLocation', 'destinations', 'transport'], ['lead', 'teamPlan'], ['cargoPlan', 'resourcePlan'], ['milestonePlan', 'milestones'], []];
function Field({ label, name, error, children, required = false, hint }: { label: string; name: string; error?: string; children: ReactNode; required?: boolean; hint?: string }) {
  return <div className="exp-field"><label htmlFor={'plan-' + name}>{label}{required && <span aria-hidden="true"> *</span>}</label>{children}{hint && <p id={'hint-' + name} className="exp-field-hint">{hint}</p>}{error && <p id={'error-' + name} className="exp-form-error" role="alert">{error}</p>}</div>;
}
function ExpeditionForm({ options, record }: { options: PlanningOptions; record?: ExpeditionDetail }) {
  const { session } = useSession();
  const { offline, scenario } = useOperations();
  const navigate = useNavigate();
  const key = planningDraftKey(session!.id, record?.id);
  const [initial] = useState(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw) { const value = JSON.parse(raw); const parsed = planSchema.safeParse(value.plan); if (parsed.success && (!record || value.version === record.version)) return { plan: parsed.data, step: Math.min(5, Math.max(0, Number(value.step) || 0)), restored: true }; }
    } catch { /* The editable form remains usable when recovery storage is unavailable. */ }
    return { plan: record?.plan ?? { ...blankPlan, destinations: [], milestones: [] }, step: 0, restored: false };
  });
  const [plan, setPlan] = useState<ExpeditionPlan>(initial.plan);
  const [step, setStep] = useState(initial.step);
  const [errors, setErrors] = useState<Partial<Record<keyof ExpeditionPlan, string>>>({});
  const [failure, setFailure] = useState('');
  const [storageState, setStorageState] = useState(initial.restored ? 'Local planning draft restored. Review before submission.' : '');
  const [busy, setBusy] = useState(false);
  const [exitTarget, setExitTarget] = useState<string>();
  const [milestone, setMilestone] = useState({ title: '', date: '', owner: '' });
  const [milestoneError, setMilestoneError] = useState('');
  const dirty = JSON.stringify(plan) !== JSON.stringify(record?.plan ?? blankPlan);
  const committed = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const previousStep = useRef(step);
  useEffect(() => { if (previousStep.current !== step) { heading.current?.focus(); previousStep.current = step; } }, [step]);
  useEffect(() => {
    if (!dirty || committed.current) return;
    try { localStorage.setItem(key, JSON.stringify({ plan, step, version: record?.version })); setStorageState('Planning draft saved on this device. Not submitted or synced.'); }
    catch { setStorageState('Draft not saved: local storage is unavailable. Keep this page open or copy your plan.'); }
  }, [plan, step, dirty, key, record?.version]);
  useEffect(() => {
    if (!dirty) return;
    const unload = (event: BeforeUnloadEvent) => { if (!committed.current) { event.preventDefault(); event.returnValue = ''; } };
    const links = (event: MouseEvent) => {
      const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
      if (!link || committed.current || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0 || !(link instanceof HTMLAnchorElement)) return;
      if (link.origin !== window.location.origin || link.pathname === window.location.pathname && link.search === window.location.search) return;
      event.preventDefault(); event.stopPropagation(); setExitTarget(link.pathname + link.search + link.hash);
    };
    window.addEventListener('beforeunload', unload); document.addEventListener('click', links, true);
    return () => { window.removeEventListener('beforeunload', unload); document.removeEventListener('click', links, true); };
  }, [dirty]);
  if (!session) return null;
  function update<K extends keyof ExpeditionPlan>(name: K, value: ExpeditionPlan[K]) { setPlan(previous => ({ ...previous, [name]: value })); setErrors(previous => ({ ...previous, [name]: undefined })); }
  function validate(all = false) {
    const found = planErrors(plan);
    const selected = all ? found : Object.fromEntries(Object.entries(found).filter(([name]) => stepFields[step]!.includes(name as keyof ExpeditionPlan)));
    setErrors(selected);
    if (Object.keys(selected).length) {
      if (all) setStep(stepFields.findIndex(fields => fields.some(name => found[name])));
      requestAnimationFrame(() => (document.getElementById('plan-' + Object.keys(selected)[0]) ?? heading.current)?.focus());
      return false;
    }
    return true;
  }
  function continueLater() {
    try { localStorage.setItem(key, JSON.stringify({ plan, step, version: record?.version })); committed.current = true; navigate('/app/expeditions?draft=saved'); }
    catch { setFailure('Your draft could not be saved on this device. Keep editing here or copy your plan before leaving.'); }
  }
  async function save(draft: boolean) {
    if (!draft && !validate(true)) return;
    if (draft) { const found = planErrors(plan, false); setErrors(found); if (Object.keys(found).length) { setStep(0); requestAnimationFrame(() => document.getElementById('plan-name')?.focus()); return; } }
    setBusy(true); setFailure('');
    try {
      const id = await demoExpeditionRepository.save(session!, plan, { offline, scenario }, { id: record?.id, version: record?.version, draft });
      committed.current = true;
      try { localStorage.removeItem(key); } catch { /* The persisted expedition is safe even if recovery cleanup is unavailable. */ }
      navigate(expeditionLink(id) + '?created=1');
    } catch (error) { setFailure(error instanceof Error ? error.message : 'Your expedition could not be saved. Your input is retained.'); }
    finally { setBusy(false); }
  }
  const input = (name: keyof ExpeditionPlan, label: string, type = 'text', required = false, hint?: string, disabled = false) => <Field name={name} label={label} required={required} hint={hint} error={errors[name]}><input id={'plan-' + name} type={type} value={String(plan[name])} onInput={type === 'date' ? event => update(name, event.currentTarget.value as never) : undefined} onChange={event => update(name, event.target.value as never)} disabled={busy || disabled} required={required} maxLength={name === 'code' ? 40 : 100} aria-invalid={!!errors[name]} aria-describedby={[hint ? 'hint-' + name : '', errors[name] ? 'error-' + name : ''].filter(Boolean).join(' ') || undefined} /></Field>;
  const textarea = (name: keyof ExpeditionPlan, label: string, required = false, hint?: string) => <Field name={name} label={label} required={required} hint={hint} error={errors[name]}><textarea id={'plan-' + name} value={String(plan[name])} onChange={event => update(name, event.target.value as never)} rows={3} maxLength={4000} disabled={busy} required={required} aria-invalid={!!errors[name]} aria-describedby={[hint ? 'hint-' + name : '', errors[name] ? 'error-' + name : ''].filter(Boolean).join(' ') || undefined} /></Field>;
  const select = (name: 'primaryLocation' | 'lead', label: string, choices: { id: string; label: string }[]) => <Field name={name} label={label} required error={errors[name]}><select id={'plan-' + name} value={plan[name]} required disabled={busy} onChange={event => update(name, event.target.value)} aria-invalid={!!errors[name]} aria-describedby={errors[name] ? 'error-' + name : undefined}><option value="">Select {name === 'lead' ? 'a lead' : 'a station / base'}</option>{choices.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}</select></Field>;
  const missing = ['transport', 'teamPlan', 'cargoPlan', 'resourcePlan'].filter(name => !plan[name as keyof ExpeditionPlan]);
  function addMilestone() {
    const dateValid = /^\d{4}-\d{2}-\d{2}$/.test(milestone.date) && !Number.isNaN(Date.parse(milestone.date));
    if (!milestone.title.trim() || !dateValid || !milestone.owner) { setMilestoneError('Enter a milestone title, valid date and owner.'); return; }
    if (plan.startDate && milestone.date < plan.startDate || plan.endDate && milestone.date > plan.endDate) { setMilestoneError('The milestone must be within the expedition date range.'); return; }
    update('milestones', [...plan.milestones, { ...milestone, title: milestone.title.trim(), id: crypto.randomUUID() }]); setMilestone({ title: '', date: '', owner: '' }); setMilestoneError('');
  }
  return <div className="exp-form-workspace">
    <p className="op-breadcrumb"><Link to="/app/expeditions">Expeditions</Link><ChevronRight size={12} aria-hidden="true" />{record ? record.id + ' / Edit plan' : 'Create expedition'}</p>
    <div className="command-heading"><div><h1>{record ? 'Edit expedition plan' : 'Create expedition'}</h1><p>{record ? record.name + ' · ' + record.id : 'Build a mission plan, then review the handoff.'}</p></div><Status status="informational" label="Local demo workflow" subtle /></div>
    <ExpeditionNotices retry={() => {}} />
    {storageState && <p className={'exp-draft-status ' + (storageState.includes('not saved') ? 'exp-form-error' : '')} role="status"><Save size={13} aria-hidden="true" />{storageState}</p>}
    <ol className="exp-form-progress" aria-label="Expedition planning steps">{steps.map((label, index) => <li key={label} aria-current={step === index ? 'step' : undefined}><button type="button" disabled={busy || index > step + 1 || index > step && !stepFields[step]!.every(name => !planErrors(plan)[name])} onClick={() => { if (index < step || validate()) setStep(index); }}><span>{index < step ? <Check size={13} aria-hidden="true" /> : index + 1}</span>{label}</button></li>)}</ol>
    <form noValidate onSubmit={event => { event.preventDefault(); if (step < 5) { if (validate()) setStep(step + 1); } else void save(false); }}>
      <Panel title={'Step ' + (step + 1) + ' of 6'} aside={<span className="exp-muted">Required fields marked *</span>}>
        <div className="exp-form-body"><h2 ref={heading} tabIndex={-1}>{steps[step]}</h2>
          {failure && <Notice status="failed"><span role="alert">{failure}</span></Notice>}
          {step === 0 && <><div className="exp-form-grid">{input('name', 'Expedition name', 'text', true)}{input('code', 'Expedition code', 'text', true, record ? 'Fixed after creation.' : 'Unique code, for example EXP-ANT-2027.', !!record)}</div>{textarea('description', 'Mission objective', true)}<div className="exp-form-grid">{input('startDate', 'Start date', 'date', true)}{input('endDate', 'End date', 'date', true)}</div><p className="exp-field-hint">Dates use the UTC operational calendar. A planned date is not a confirmed movement.</p></>}
          {step === 1 && <>{select('primaryLocation', 'Primary station / base', options.locations.map(item => ({ id: item.id, label: item.name + ' · ' + item.type })))}<fieldset className="exp-destinations" disabled={busy}><legend>Supporting destinations</legend>{options.locations.filter(item => item.id !== plan.primaryLocation).map(item => <label key={item.id}><input type="checkbox" checked={plan.destinations.includes(item.id)} onChange={event => update('destinations', event.target.checked ? [...plan.destinations, item.id] : plan.destinations.filter(id => id !== item.id))} />{item.name}<small>{item.type}</small></label>)}</fieldset>{textarea('transport', 'Transport plan', false, 'Record planned legs and outstanding confirmations. This does not book or dispatch transport.')}</>}
          {step === 2 && <>{select('lead', 'Operational lead', options.leads.map(name => ({ id: name, label: name })))}{textarea('teamPlan', 'Personnel & team planning', false, 'Record participation needs and team structure. Assignments and restricted clearance remain in People & Safety.')}</>}
          {step === 3 && <>{textarea('cargoPlan', 'Cargo & logistics planning', false, 'Summarize shipment needs and critical handling. Full manifests stay in Logistics.')}{textarea('resourcePlan', 'Resources & equipment planning', false, 'Record required supplies and equipment. These notes do not reserve or credit station stock.')}</>}
          {step === 4 && <>{textarea('milestonePlan', 'Milestone & readiness notes', false, 'Record outstanding reviews. No official readiness threshold is configured.')}
            {errors.milestones && <p className="exp-form-error" role="alert">{errors.milestones}</p>}<fieldset className="exp-milestone-editor" disabled={busy}><legend>Add a dated milestone</legend><label className="exp-field">Milestone title<input value={milestone.title} maxLength={160} onChange={event => setMilestone(previous => ({ ...previous, title: event.target.value }))} /></label><div className="exp-form-grid"><label className="exp-field">Milestone date<input type="date" value={milestone.date} onInput={event => { const date = event.currentTarget.value; setMilestone(previous => ({ ...previous, date })); }} min={plan.startDate || undefined} max={plan.endDate || undefined} onChange={event => setMilestone(previous => ({ ...previous, date: event.target.value }))} /></label><label className="exp-field">Milestone owner<select value={milestone.owner} onChange={event => setMilestone(previous => ({ ...previous, owner: event.target.value }))}><option value="">Select owner</option>{options.leads.map(name => <option key={name}>{name}</option>)}</select></label></div>{milestoneError && <p className="exp-form-error" role="alert">{milestoneError}</p>}<button className="op-button" type="button" onClick={addMilestone}><Plus size={13} aria-hidden="true" />Add milestone</button></fieldset>
            <ul className="exp-planned-milestones">{plan.milestones.map(item => <li key={item.id}><span><strong>{item.title}</strong><small>{operationalDate(item.date)} · {item.owner}</small></span><button className="op-icon-button" type="button" disabled={busy} aria-label={'Remove milestone ' + item.title} onClick={() => update('milestones', plan.milestones.filter(entry => entry.id !== item.id))}><Trash2 size={14} aria-hidden="true" /></button></li>)}</ul><Notice status="pending">Readiness remains unassessed until the owning domains provide evidence. Creating a plan does not activate the expedition.</Notice></>}
          {step === 5 && <><dl className="exp-review-facts">{[['Mission', plan.name + ' · ' + plan.code, 0], ['Objective', plan.description, 0], ['Dates', operationalDate(plan.startDate) + ' → ' + operationalDate(plan.endDate), 0], ['Destinations', [plan.primaryLocation, ...plan.destinations.filter(id => id !== plan.primaryLocation)].filter(Boolean).map(id => options.locations.find(item => item.id === id)?.name).join(' · '), 1], ['Transport', plan.transport || 'Planning pending', 1], ['Leadership & team', plan.lead + ' · ' + (plan.teamPlan || 'Team planning pending'), 2], ['Cargo & resources', (plan.cargoPlan || 'Cargo planning pending') + ' · ' + (plan.resourcePlan || 'Resource planning pending'), 3], ['Milestones', plan.milestones.length + ' dated milestones · ' + (plan.milestonePlan || 'Review notes pending'), 4]].map(([label, value, index]) => <div key={label}><dt>{label}</dt><dd>{value}</dd><button className="text-link" type="button" onClick={() => setStep(Number(index))}>Edit<span className="sr-only"> {label}</span></button></div>)}</dl>{missing.length > 0 && <Notice status="warning">{missing.length} optional planning areas remain incomplete. The plan can be created; unresolved readiness remains explicit.</Notice>}<Notice status="informational">{record ? 'Updates remain in the current lifecycle.' : 'This creates a Preparing expedition in local demo storage.'} No transport booking, personnel assignment, readiness approval or server delivery occurs.</Notice></>}
        </div>
        <div className="exp-form-actions"><button className="op-button" type="button" disabled={busy} onClick={() => dirty ? setExitTarget('/app/expeditions') : navigate('/app/expeditions')}>Cancel</button>{step > 0 && <button className="op-button" type="button" disabled={busy} onClick={() => setStep(value => value - 1)}><ArrowLeft size={13} aria-hidden="true" />Back</button>}<span className="exp-action-spacer" />{!record && <button className="op-button" type="button" disabled={busy || offline} onClick={() => void save(true)}>Save as draft</button>}<button className="op-button" type="button" disabled={busy} onClick={continueLater}>Continue later</button><button className="op-button exp-primary" type="submit" disabled={busy || step === 5 && offline}>{busy ? 'Saving…' : step < 5 ? 'Next' : record ? 'Save plan changes' : 'Create expedition'}<ArrowRight size={13} aria-hidden="true" /></button></div>
      </Panel>
    </form>
    <Overlay open={!!exitTarget} onOpenChange={open => { if (!open) setExitTarget(undefined); }} title="Leave expedition planning?" description="Your current form has changes. Keep editing, retain a local planning draft, or discard this draft.">
      <div className="exp-form-actions"><button className="op-button" type="button" onClick={() => setExitTarget(undefined)}>Keep editing</button><button className="op-button" type="button" onClick={() => { try { localStorage.removeItem(key); committed.current = true; navigate(exitTarget!); } catch { setFailure('Draft could not be discarded from local storage.'); setExitTarget(undefined); } }}>Discard draft</button><button className="op-button exp-primary" type="button" onClick={() => { try { localStorage.setItem(key, JSON.stringify({ plan, step, version: record?.version })); committed.current = true; navigate(exitTarget!); } catch { setFailure('Draft could not be saved. Keep editing or copy the plan.'); setExitTarget(undefined); } }}>Save draft & leave</button></div>
    </Overlay>
  </div>;
}
function EditExpeditionForm({ id }: { id: string }) {
  const { session } = useSession();
  const { data: record, loading, error, refresh } = useExpeditionRead<ExpeditionDetail>('detail', id);
  const { data: options, loading: optionsLoading, error: optionsError, refresh: optionsRefresh } = useExpeditionRead<PlanningOptions>('options');
  if (!record || !options) return <ExpeditionReadState loading={loading || optionsLoading} error={error ?? optionsError} title="expedition plan" retry={() => { refresh(); optionsRefresh(); }} />;
  if (!session || !expeditionCapabilities(session, record).edit) return <DataState state="denied" title="This expedition plan is read-only" description="Your role, assignment or the expedition lifecycle does not permit editing. The existing plan remains readable in the expedition workspace." />;
  return <ExpeditionForm options={options} record={record} />;
}
export function ExpeditionFormPage() {
  const { expeditionId } = useParams();
  return expeditionId ? <EditExpeditionForm id={expeditionId} /> : <CreateExpeditionForm />;
}
function CreateExpeditionForm() {
  const { session } = useSession();
  const { scenario, setScenario } = useOperations();
  const { data: options, loading, error, refresh } = useExpeditionRead<PlanningOptions>('options');
  if (!session || !expeditionCapabilities(session).create) return <div className="exp-stack"><DataState state="denied" title="Expedition creation requires an admin" description="Your assigned expedition remains available for permitted planning work. Ask an administrator to establish a new expedition." /><Link className="text-link" to="/app/expeditions">Return to expeditions</Link></div>;
  if (!options) return <ExpeditionReadState loading={loading} error={error} title="planning choices" retry={() => scenario === 'error' ? setScenario('normal') : refresh()} />;
  return <ExpeditionForm options={options} />;
}
