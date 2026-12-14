import { ArrowRight, Box, Info, Search } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { z } from 'zod';
import { mockCargoRepository, demoLookupIds } from '../../data/mock';
import type { LookupScenario } from '../../data/contracts';
import type { LookupRecord } from '../../domain/models';
import { Button, EmptyState, ErrorState, PageHeading, Skeleton, StatusBadge, TextField } from '../../shared/ui';

const identifierSchema = z.string().trim().min(1, 'Enter a cargo, container or asset identifier.');

export function LookupPage() {
  const [identifier, setIdentifier] = useState('');
  const [scenario, setScenario] = useState<LookupScenario>('normal');
  const [validationError, setValidationError] = useState('');
  const [result, setResult] = useState<LookupRecord | null | undefined>(undefined);
  const [requestError, setRequestError] = useState('');
  const [loading, setLoading] = useState(false);

  async function searchFor(value: string, selectedScenario = scenario) {
    const parsed = identifierSchema.safeParse(value);
    setValidationError('');
    setRequestError('');
    setResult(undefined);
    if (!parsed.success) {
      setValidationError(parsed.error.issues[0]?.message ?? 'Enter an identifier.');
      return;
    }

    setLoading(true);
    try {
      setResult(await mockCargoRepository.lookup(parsed.data, selectedScenario));
    } catch (error) {
      setRequestError(error instanceof Error ? error.message : 'Lookup failed. Try again.');
    } finally {
      setLoading(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void searchFor(identifier);
  }

  return (
    <div className="content-stack">
      <PageHeading
        eyebrow="LOGISTICS / LOCAL IDENTIFIERS"
        title="Identifier lookup"
        description="Enter a cargo, container or asset code. Camera scanning arrives in V2."
      />
      <div className="lookup-layout">
        <section className="lookup-panel" aria-labelledby="lookup-heading">
          <div className="lookup-panel__heading"><span className="lookup-panel__icon"><Search aria-hidden="true" size={23} /></span><div><h2 id="lookup-heading">Find an expedition record</h2><p>Exact codes resolve against this fictional frontend dataset.</p></div></div>
          <form onSubmit={submit} noValidate>
            <TextField
              label="Cargo, container or asset identifier"
              hint="Try CG-047, CT-03 or AS-014"
              error={validationError}
              value={identifier}
              onChange={(value) => { setIdentifier(value); if (validationError) setValidationError(''); }}
              placeholder="e.g. CG-047"
              autoComplete="off"
              required
            />
            <Button type="submit" disabled={loading}>
              {loading ? 'Looking up…' : 'Find record'} <ArrowRight aria-hidden="true" size={18} />
            </Button>
          </form>
          <div className="example-codes" aria-label="Example identifiers">
            <span>EXAMPLE CODES</span>
            {demoLookupIds.map((code) => <button key={code} type="button" onClick={() => { setIdentifier(code); void searchFor(code); }}>{code}</button>)}
          </div>
          <div className="preview-control">
            <label htmlFor="scenario-select">Preview lookup state</label>
            <select id="scenario-select" value={scenario} onChange={(event) => setScenario(event.target.value as LookupScenario)}>
              <option value="normal">Normal result</option>
              <option value="empty">Empty dataset</option>
              <option value="slow">Slow response</option>
              <option value="error">Service error</option>
            </select>
            <small>These scenarios only affect this frontend demo.</small>
          </div>
        </section>

        <section className="lookup-results" aria-labelledby="lookup-result-heading" aria-live="polite">
          <div className="section-heading"><h2 id="lookup-result-heading">Lookup result</h2><span>FICTIONAL DATA</span></div>
          {loading ? (
            <div className="lookup-results__loading"><Skeleton label="Looking up identifier" /><Skeleton label="Loading record details" /></div>
          ) : requestError ? (
            <ErrorState title="Lookup unavailable" description={requestError} onRetry={() => { void searchFor(identifier); }} />
          ) : result === null ? (
            <EmptyState
              title={scenario === 'empty' ? 'The preview dataset is empty' : 'No matching record'}
              description={scenario === 'empty' ? 'Switch back to Normal result to explore a record.' : 'Check the exact code. This preview contains CG-047, CT-03 and AS-014.'}
            />
          ) : result ? (
            <article className="lookup-result-card">
              <div className="lookup-result-card__top"><span className="lookup-result-card__icon"><Box aria-hidden="true" size={24} /></span><StatusBadge tone={result.kind === 'cargo' ? 'warning' : 'neutral'}>{result.kind.toUpperCase()}</StatusBadge></div>
              <p className="eyebrow">IDENTIFIER / {result.id}</p>
              <h3>{result.name}</h3>
              <dl><div><dt>Current status</dt><dd>{result.status}</dd></div><div><dt>Location</dt><dd>{result.location}</dd></div><div><dt>Handling</dt><dd>{result.handling}</dd></div></dl>
              <Link to={`/app/lookup/${result.id}`} className="record-link">Open record detail <ArrowRight aria-hidden="true" size={18} /></Link>
            </article>
          ) : (
            <div className="lookup-results__prompt"><Search aria-hidden="true" size={30} /><h3>Ready to identify</h3><p>Enter an identifier to see its current fixture record and mission context.</p></div>
          )}
          <p className="lookup-results__disclaimer"><Info aria-hidden="true" size={16} /> This is a local in-memory preview. Persistent offline storage is planned for Phase 05.</p>
        </section>
      </div>
    </div>
  );
}
