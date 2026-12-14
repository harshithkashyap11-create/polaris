import { ArrowLeft, ArrowRight, Boxes, Flag, Microscope, MountainSnow, Settings, ShieldPlus, type LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useSession } from '../../app/session';
import { canViewCommand, roleLabels, type Role } from '../../domain/models';
import { PublicHeader } from '../../shared/Brand';

const choices: { role: Role; description: string; icon: LucideIcon }[] = [
  { role: 'admin', icon: Settings, description: 'Manage users, master data and system configuration.' },
  { role: 'commander', icon: Flag, description: 'Oversee the mission, track progress and make critical decisions.' },
  { role: 'logistics', icon: Boxes, description: 'Plan and manage cargo, equipment and supplies.' },
  { role: 'medical', icon: ShieldPlus, description: 'Ensure health, safety and emergency preparedness.' },
  { role: 'scientist', icon: Microscope, description: 'Plan and manage research activities and data.' },
  { role: 'field', icon: MountainSnow, description: 'Access field operations, assignments and daily reports.' },
];
export function LoginPage() {
  const [role, setRole] = useState<Role>('commander');
  const [busy, setBusy] = useState(false);
  const { signIn } = useSession();
  const navigate = useNavigate();
  async function enterDemo() {
    setBusy(true);
    try { await signIn(role); navigate(canViewCommand(role) ? '/app/command' : '/app'); }
    finally { setBusy(false); }
  }
  return <div className="public-page role-page"><PublicHeader /><main className="role-content">
    <div className="role-heading"><span className="polar-rule" aria-hidden="true" /><h1>Select Your <span>Mission Role</span></h1><p>Choose the role that matches your responsibilities for the expedition.</p></div>
    <div className="role-grid" role="radiogroup" aria-label="Operational role">{choices.map(({ role: value, description, icon: Icon }, index) => <button key={value} className={`role-card ${role === value ? 'role-card--selected' : ''}`} type="button" role="radio" aria-checked={role === value} tabIndex={role === value ? 0 : -1} onClick={() => setRole(value)} onKeyDown={event => {
      const offset = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 0;
      if (offset) { event.preventDefault(); const next = (index + offset + choices.length) % choices.length; setRole(choices[next]!.role); (event.currentTarget.parentElement?.children[next] as HTMLElement)?.focus(); }
    }}><div className="role-card__art"><Icon size={58} strokeWidth={1.25} aria-hidden="true" /></div><h2>{roleLabels[value]}</h2><p>{description}</p><span className="role-card__arrow"><ArrowRight size={19} aria-hidden="true" /></span>{role === value && <span className="role-card__selected">Selected</span>}</button>)}</div>
    <div className="role-actions"><Link to="/" className="polar-back"><ArrowLeft size={19} aria-hidden="true" />Back</Link><button type="button" className="polar-cta" disabled={busy} onClick={enterDemo}>{busy ? 'Opening workspace…' : 'Continue'}<ArrowRight size={19} aria-hidden="true" /></button></div>
    <p className="role-disclaimer">Demo role selection, not authentication. All expedition records are fictional.</p>
  </main></div>;
}
