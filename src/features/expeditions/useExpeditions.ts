import { useEffect, useState } from 'react';
import { useOperations } from '../../app/operations';
import { useSession } from '../../app/session';
import { demoExpeditionRepository } from '../../data/expeditions';
import { ServiceError } from '../../data/contracts';
import type { ExpeditionDetail, ExpeditionSummary, PlanningOptions } from '../../domain/expeditions';

// Keyed reads never retain another expedition's evidence or a prior role's payload.
export function useExpeditionRead<T extends ExpeditionDetail | ExpeditionSummary[] | PlanningOptions>(kind: 'list' | 'detail' | 'options', id = '') {
  const { session } = useSession();
  const { scenario } = useOperations();
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const changed = () => setRevision(value => value + 1);
    window.addEventListener('polaris-expeditions-changed', changed); window.addEventListener('storage', changed);
    return () => { window.removeEventListener('polaris-expeditions-changed', changed); window.removeEventListener('storage', changed); };
  }, []);
  const key = kind + ':' + id + ':' + session?.id + ':' + session?.role;
  const request = key + ':' + scenario + ':' + revision;
  const [result, setResult] = useState<{ key: string; request: string; data?: T; error?: ServiceError }>();
  useEffect(() => {
    if (!session) return;
    const controller = new AbortController();
    const read = kind === 'list' ? demoExpeditionRepository.list(session, scenario, controller.signal) : kind === 'detail' ? demoExpeditionRepository.get(session, id, scenario, controller.signal) : demoExpeditionRepository.options(session, scenario, controller.signal);
    read.then(data => setResult({ key, request, data: data as T })).catch((error: Error) => {
      if (error.name !== 'AbortError') setResult(previous => ({ key, request, data: error instanceof ServiceError && ['forbidden', 'not_found'].includes(error.code) ? undefined : previous?.key === key ? previous.data : undefined, error: error instanceof ServiceError ? error : new ServiceError('unexpected', 'Expedition data could not be loaded. Retry the read; existing plans are unchanged.') }));
    });
    return () => controller.abort();
  }, [kind, id, session, scenario, key, request]);
  const valid = result?.key === key && scenario !== 'denied';
  return { data: valid ? result?.data : undefined, error: result?.key === key ? result.error : undefined, loading: result?.request !== request, refresh: () => setRevision(value => value + 1) };
}

export function planningDraftKey(user: string, id = 'new') { return 'polaris-expedition-plan-' + user + '-' + id; }
