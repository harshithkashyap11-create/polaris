import { ArrowRight, Boxes, ClipboardList, HeartPulse, MapPinned, RadioTower, Search, ShieldAlert } from 'lucide-react';
import { Link } from 'react-router';
import { useSession } from '../../app/session';
import { canViewCommand, roleLabels } from '../../domain/models';
import { PageHeading, StatusBadge } from '../../shared/ui';

const roleDescriptions = {
  admin: 'Review the expedition picture and governance controls.',
  commander: 'See the people and mission risks that need your attention.',
  logistics: 'Find and verify cargo, containers and equipment.',
  medical: 'Monitor readiness and safety context for assigned personnel.',
  scientist: 'Follow the equipment and cargo behind your mission.',
  field: 'Keep your team context close when conditions change.',
};

export function WorkspacePage() {
  const { session } = useSession();
  if (!session) return null;

  const modules = [
    ...(canViewCommand(session.role) ? [{ to: '/app/command', title: 'Command center', description: 'A five-question view of the expedition.', icon: ShieldAlert, tag: 'Available preview' }] : []),
    { to: '/app/lookup', title: 'Identifier lookup', description: 'Resolve a cargo, container or asset code.', icon: Search, tag: 'Available preview' },
  ];

  const upcoming = session.role === 'medical'
    ? [{ title: 'Readiness records', icon: HeartPulse }, { title: 'Incident response', icon: RadioTower }]
    : session.role === 'field'
      ? [{ title: 'Team check-ins', icon: MapPinned }, { title: 'Incident reporting', icon: RadioTower }]
      : session.role === 'logistics'
        ? [{ title: 'Cargo movements', icon: Boxes }, { title: 'Inventory', icon: ClipboardList }]
        : [{ title: 'Mission dependencies', icon: MapPinned }, { title: 'Field check-ins', icon: RadioTower }];

  return (
    <div className="content-stack">
      <PageHeading
        eyebrow={`YOUR WORKSPACE / ${roleLabels[session.role].toUpperCase()}`}
        title="Expedition workspace"
        description={roleDescriptions[session.role]}
      />
      <section className="expedition-banner" aria-label="Active expedition">
        <div>
          <span className="expedition-banner__label">ACTIVE FICTIONAL EXPEDITION</span>
          <h2>Antarctic Expedition 2026–27</h2>
          <p>Bharati Station · East Antarctica <span aria-hidden="true">/</span> EXP-2026-27</p>
        </div>
        <StatusBadge tone="warning">Prototype dataset</StatusBadge>
      </section>
      <section aria-labelledby="available-heading">
        <div className="section-heading"><h2 id="available-heading">Available now</h2><span>PHASE 01</span></div>
        <div className="module-grid">
          {modules.map(({ to, title, description, icon: Icon, tag }) => (
            <Link key={to} to={to} className="module-card">
              <span className="module-card__icon"><Icon aria-hidden="true" size={23} /></span>
              <span className="module-card__tag">{tag}</span>
              <strong>{title}</strong>
              <span>{description}</span>
              <ArrowRight className="module-card__arrow" aria-hidden="true" size={19} />
            </Link>
          ))}
        </div>
      </section>
      <section aria-labelledby="upcoming-heading">
        <div className="section-heading"><h2 id="upcoming-heading">Next operational modules</h2><span>PLANNED</span></div>
        <div className="upcoming-list">
          {upcoming.map(({ title, icon: Icon }) => <div key={title}><Icon aria-hidden="true" size={19} /><span>{title}</span><small>In development</small></div>)}
        </div>
      </section>
    </div>
  );
}
