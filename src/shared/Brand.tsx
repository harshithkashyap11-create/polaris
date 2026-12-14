import { Landmark } from 'lucide-react';
import { Link } from 'react-router';

export function PolarisMark() {
  return <svg className="polaris-mark" viewBox="0 0 80 80" fill="none" aria-hidden="true">
    <circle cx="40" cy="40" r="27" stroke="currentColor" strokeWidth="2" />
    <circle cx="40" cy="40" r="32" stroke="currentColor" strokeWidth="1" strokeDasharray="38 12" />
    <path d="M40 3 46 33 77 40 46 46 40 77 34 46 3 40 34 34Z" fill="var(--brand-cyan)" />
    <path d="m40 12 0 28 6-7Zm0 28 28 0-22 6Zm0 0 0 28-6-22Zm0 0-28 0 22-6Z" fill="var(--text-inverse)" />
    <path d="m20 20 20 15 20-15-15 20 15 20-20-15-20 15 15-20Z" stroke="var(--text-inverse)" strokeWidth="1.4" />
  </svg>;
}
export function Brand({ compact = false }: { compact?: boolean }) {
  return <Link to="/" className={`polaris-brand ${compact ? 'polaris-brand--compact' : ''}`} aria-label="POLARIS home">
    <PolarisMark /><span><strong>POLARIS</strong>{!compact && <small>Polar Expedition Logistics and<br />Assets Management System</small>}</span>
  </Link>;
}
export function PublicHeader() {
  return <header className="public-header"><Brand /><div className="institution"><Landmark aria-hidden="true" /><span><strong>NCPOR <i aria-hidden="true">|</i> MoES</strong><small>Government of India · SIH context</small></span></div></header>;
}
