import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router';
import { useSession } from './session';
import type { ExpeditionSummary } from '../domain/expeditions';
import { demoCommandRepository } from '../data/command';
import { incidentChangeEvent } from '../data/incidents';
import { demoScenarios, type CommandSnapshot, type DemoScenario, type Scope } from '../domain/operations';

type OperationalContext = {
  expeditionIndex?: ExpeditionSummary[]; snapshot?: CommandSnapshot; loading: boolean; error?: string; offline: boolean;
  scope: Scope; scenario: DemoScenario; setScope: (patch: Partial<Scope>) => void;
  setScenario: (scenario: DemoScenario) => void; refresh: () => void;
};
const Context = createContext<OperationalContext | null>(null);

export function OperationsProvider({ children }: { children: ReactNode }) {
  const [params, setParams] = useSearchParams();
  const { session } = useSession();
  const [expeditionIndex, setExpeditionIndex] = useState<ExpeditionSummary[]>();
  const [indexRevision, setIndexRevision] = useState(0);
  const value = params.get('scenario') ?? 'normal';
  const scenario = demoScenarios.some(item => item.value === value) ? value as DemoScenario : 'normal';
  const scope = { expedition: params.get('expedition') ?? 'all', location: params.get('location') ?? 'all' };
  const [result, setResult] = useState<{ snapshot?: CommandSnapshot; error?: string; scenario: DemoScenario; revision: number }>();
  const [revision, setRevision] = useState(0);
  const [connected, setConnected] = useState(() => navigator.onLine);
  useEffect(() => {
    const online = () => setConnected(true);
    const offline = () => setConnected(false);
    window.addEventListener('online', online); window.addEventListener('offline', offline);
    return () => { window.removeEventListener('online', online); window.removeEventListener('offline', offline); };
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    if (scenario === 'loading') return () => controller.abort();
    demoCommandRepository.read(scenario, controller.signal).then(snapshot => {
      setResult({ snapshot, scenario, revision });
    }).catch((error: Error) => {
      if (error.name !== 'AbortError') setResult(previous => ({ snapshot: scenario === 'denied' ? undefined : previous?.snapshot, error: error.message, scenario, revision }));
    });
    return () => controller.abort();
  }, [scenario, revision]);
  useEffect(() => {
    if (!session) return;
    const controller = new AbortController();
    import('../data/expeditions').then(module => module.demoExpeditionRepository.list(session, scenario, controller.signal)).then(setExpeditionIndex).catch(() => { /* Command data remains independent of expedition-index failures. */ });
    return () => controller.abort();
  }, [session, scenario, indexRevision]);
  useEffect(() => {
    const changed = () => setIndexRevision(value => value + 1);
    window.addEventListener('polaris-expeditions-changed', changed); window.addEventListener('storage', changed);
    return () => { window.removeEventListener('polaris-expeditions-changed', changed); window.removeEventListener('storage', changed); };
  }, []);
  useEffect(() => {
    const changed = () => setRevision(value => value + 1);
    window.addEventListener(incidentChangeEvent, changed);
    return () => window.removeEventListener(incidentChangeEvent, changed);
  }, []);
  function setScope(patch: Partial<Scope>) {
    setParams(() => {
      // Browser history updates before a deferred router render. Preserve a
      // filter edit made immediately before this scope change.
      const next = new URLSearchParams(window.location.search);
      Object.entries(patch).forEach(([key, value]) => { if (value === 'all') next.delete(key); else next.set(key, value); });
      if (patch.expedition) next.delete('location');
      next.delete('issue'); return next;
    });
  }
  function setScenario(next: DemoScenario) {
    setParams(previous => { const updated = new URLSearchParams(previous); updated.set('scenario', next); return updated; });
  }
  return <Context.Provider value={{ expeditionIndex: scenario === 'denied' ? undefined : expeditionIndex, snapshot: scenario === 'denied' ? undefined : result?.snapshot, loading: scenario === 'loading' || result?.scenario !== scenario || result?.revision !== revision, error: result?.error, scope, scenario, setScope, setScenario, offline: !connected || scenario === 'offline', refresh: () => setRevision(value => value + 1) }}>{children}</Context.Provider>;
}
export function useOperations() {
  const context = useContext(Context);
  if (!context) throw new Error('OperationsProvider is required');
  return context;
}
