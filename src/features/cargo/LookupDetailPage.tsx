import { ArrowLeft, ArrowRight, Box, MapPin, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { mockCargoRepository } from '../../data/mock';
import type { LookupRecord } from '../../domain/models';
import { EmptyState, ErrorState, PageHeading, Skeleton, StatusBadge } from '../../shared/ui';

export function LookupDetailPage() {
  const { identifier = '' } = useParams();
  const [lookup, setLookup] = useState<{ identifier: string; record: LookupRecord | null; error: string } | null>(null);

  useEffect(() => {
    let active = true;
    mockCargoRepository.lookup(identifier)
      .then((found) => { if (active) setLookup({ identifier, record: found, error: '' }); })
      .catch((cause: unknown) => { if (active) setLookup({ identifier, record: null, error: cause instanceof Error ? cause.message : 'Could not load record.' }); });
    return () => { active = false; };
  }, [identifier]);

  return (
    <div className="content-stack">
      <Link to="/app/lookup" className="back-link"><ArrowLeft aria-hidden="true" size={17} /> Back to lookup</Link>
      {lookup?.identifier === identifier && lookup.error ? <ErrorState title="Record unavailable" description={lookup.error} /> : lookup?.identifier !== identifier ? <Skeleton label="Loading record detail" /> : lookup.record === null ? (
        <EmptyState title="Identifier not found" description="This identifier is not present in the fictional preview dataset. Return to lookup to try another code." />
      ) : (
        <>
          <PageHeading eyebrow={`${lookup.record.kind.toUpperCase()} / ${lookup.record.id}`} title={lookup.record.name} description="Local fixture record · not connected to a live expedition database" />
          <div className="record-detail-grid">
            <section className="detail-panel" aria-labelledby="record-status-heading">
              <div className="detail-panel__top"><h2 id="record-status-heading">Operational record</h2><Box aria-hidden="true" size={20} /></div>
              <dl className="record-facts">
                <div><dt>Identifier</dt><dd>{lookup.record.id}</dd></div>
                <div><dt>Status</dt><dd><StatusBadge tone={lookup.record.status === 'In Transit' || lookup.record.status.includes('awaiting receipt') || lookup.record.status.startsWith('Partially received') ? 'warning' : 'safe'}>{lookup.record.status}</StatusBadge></dd></div>
                <div><dt>Handling class</dt><dd>{lookup.record.handling}</dd></div>
                <div><dt>Last known location</dt><dd><MapPin aria-hidden="true" size={16} /> {lookup.record.location}</dd></div>
                {lookup.record.kind === 'cargo' && <><div><dt>Container</dt><dd>{lookup.record.containerId}</dd></div><div><dt>Linked mission</dt><dd>{lookup.record.mission}</dd></div></>}
                {lookup.record.kind === 'container' && <><div><dt>Cargo items</dt><dd>{lookup.record.cargoCount}</dd></div><div><dt>Destination</dt><dd>{lookup.record.destination}</dd></div></>}
                {lookup.record.kind === 'asset' && <><div><dt>Assigned team</dt><dd>{lookup.record.assignedTeam}</dd></div><div><dt>Next maintenance (UTC)</dt><dd>{new Date(lookup.record.nextMaintenanceUtc).toLocaleString('en-GB', { timeZone: 'UTC' })} UTC</dd></div></>}
              </dl>
            </section>
            <section className="detail-panel" aria-labelledby="record-impact-heading">
              <div className="detail-panel__top"><h2 id="record-impact-heading">Mission context</h2><ShieldCheck aria-hidden="true" size={20} /></div>
              {lookup.record.kind === 'cargo' ? <><p>Illustrative dependency path for the upcoming mission impact workflow:</p><div className="dependency-path">{lookup.record.dependency.split(' → ').map((step) => <span key={step}>{step}<ArrowRight aria-hidden="true" size={15} /></span>)}</div></> : <p>This record will connect to expedition movement and dependency workflows in later phases.</p>}
              {lookup.record.kind === 'cargo' && (lookup.record.status.includes('awaiting receipt') || lookup.record.status.startsWith('Partially received')) && <Link className="op-button" to={`/app/resources?section=Receiving&cargo=${lookup.record.id}`}>Review in Resources receiving <ArrowRight aria-hidden="true" size={15} /></Link>}
              <p className="detail-panel__footnote">All values are simulated; updates and audit history arrive in later phases.</p>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
