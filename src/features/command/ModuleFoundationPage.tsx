import { ArrowLeft, Construction } from 'lucide-react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router';
import { navigationFor, modulePath } from '../../app/navigation';
import { useSession } from '../../app/session';
import { Notice } from '../../shared/operational-ui';

export function ModuleFoundationPage() {
  const { moduleId } = useParams();
  const { session } = useSession();
  const [params] = useSearchParams();
  const module = session && navigationFor(session.role).find(item => item.id === moduleId);
  if (!module || !session) return <Notice status="offline">This workspace is unavailable for your demo role.</Notice>;
  if (moduleId === 'expeditions') return <Navigate replace to={'/app/expeditions' + (params.size ? '?' + params : '')} />;
  if (moduleId === 'people' && params.get('section') === 'Incidents') {
    const next = new URLSearchParams(params); next.delete('section');
    const incident = next.get('incident'); next.delete('incident');
    return <Navigate replace to={`/app/people/incidents${incident ? '/' + encodeURIComponent(incident) : ''}${next.size ? '?' + next : ''}`} />;
  }
  if (moduleId === 'alerts') return <Navigate replace to={'/app/alerts' + (params.size ? '?' + params : '')} />;
  if (moduleId === 'people' && params.get('section') !== 'Incidents') {
    const next = new URLSearchParams(params); next.delete('section');
    const path = params.get('section') === 'Check-ins' ? '/check-ins' : params.get('section') === 'Personnel & Teams' ? '/personnel' : '';
    return <Navigate replace to={'/app/people' + path + (next.size ? '?' + next : '')} />;
  }
  if (moduleId === 'resources') return <Navigate replace to={'/app/resources' + (params.size ? '?' + params : '')} />;
  if (moduleId === 'operations') return <Navigate replace to={'/app/operations' + (params.size ? '?' + params : '')} />;
  const requested = params.get('section');
  const section = requested && module.sections.includes(requested) ? requested : module.sections[0];
  function sectionPath(item: string) {
    const next = new URLSearchParams(params);
    next.set('section', item);
    next.delete('issue');
    if (moduleId === 'people') return item === 'Incidents' ? `/app/module/people?${next}` : `/app/people${item === 'Check-ins' ? '/check-ins' : item === 'Personnel & Teams' ? '/personnel' : ''}?${next}`;
    return `${modulePath(module!.id, session!.role)}?${next}`;
  }
  return <div className="module-foundation">
    {module.sections.length > 0 && <nav className="context-navigation" aria-label={`${module.label} sections`}><h2>{module.label}</h2>{module.sections.map(item => <Link key={item} className={item === section ? 'is-active' : ''} aria-current={item === section ? 'page' : undefined} to={item === 'Identifier Lookup' ? '/app/lookup' : sectionPath(item)}>{item}</Link>)}</nav>}
    <section className="module-placeholder"><p className="op-breadcrumb">Workspace / {module.label}</p><h1>{section ?? module.label}</h1><div className="module-placeholder__content"><Construction size={32} aria-hidden="true" /><h2>The foundation is ready.</h2><p>This module is scheduled for a later implementation. Its navigation and shared interaction patterns are in place.</p><Link className="op-button" to={modulePath('overview', session.role)}><ArrowLeft size={16} aria-hidden="true" />Return to overview</Link></div></section>
  </div>;
}
