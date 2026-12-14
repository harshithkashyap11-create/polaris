import { useLocation } from 'react-router';

// This illustrative journey is independent of operational clocks and weather.
export function PolarScene() {
  const { pathname, search } = useLocation();
  const sunset = pathname === '/' && new URLSearchParams(search).get('sun') === 'set';
  const module = pathname.split('/')[3];
  const modulePhases: Record<string, string> = { expeditions: 'afternoon', locations: 'afternoon', logistics: 'late-afternoon', resources: 'late-afternoon', people: 'evening', operations: 'evening', sync: 'twilight', alerts: 'twilight', reports: 'sunset', administration: 'twilight' };
  const phase = pathname.startsWith('/app/people') || pathname.startsWith('/app/operations') ? 'evening' : pathname.startsWith('/app/expeditions') ? 'afternoon' : sunset ? 'sunset' : pathname === '/' ? 'sunrise' : pathname === '/login' ? 'morning' : pathname.includes('lookup') ? 'afternoon' : module ? modulePhases[module] ?? 'evening' : 'midday';
  return <div className={`polar-scene polar-scene--${phase} ${pathname.startsWith('/app') ? 'polar-scene--workspace' : ''}`} aria-hidden="true">
    <div className="polar-scene__landscape" /><div className="polar-scene__sky" /><div className="polar-scene__sun" /><div className="polar-scene__shade" />
  </div>;
}
