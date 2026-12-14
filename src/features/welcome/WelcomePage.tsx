import { ArrowRight } from 'lucide-react';
import { Link, useSearchParams } from 'react-router';
import { PublicHeader } from '../../shared/Brand';

export function WelcomePage() {
  const [params] = useSearchParams();
  const sunset = params.get('sun') === 'set';
  return <div className="public-page landing-page"><PublicHeader /><main className="landing-content">
    <span className="polar-rule" aria-hidden="true" /><h1>{sunset ? <>Every mission begins<br /><span>with a new horizon.</span></> : <>Plan the Expedition.<br /><span>Track the Mission.</span></>}</h1>
    <p>Offline-first. Mission aware. Built for the Polar Frontier.</p>
    <Link to="/login" className="polar-cta">{sunset ? 'Begin a new mission' : 'Get Started'}<ArrowRight size={19} aria-hidden="true" /></Link>
  </main><footer className="public-footer"><span>POLAR EXPEDITION LOGISTICS & ASSETS MANAGEMENT</span><span>Fictional demonstration · No live operational connection</span></footer></div>;
}
