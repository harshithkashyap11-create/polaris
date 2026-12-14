import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { useOperations } from '../../app/operations';
import { useSession } from '../../app/session';
import { ServiceError } from '../../data/contracts';
import { demoMissionRepository, missionsChanged } from '../../data/missions';
import type { MissionQuery, MissionSnapshot } from '../../domain/missions';

export const missionFilterKeys = ['q', 'mission', 'execution', 'readiness', 'priority', 'owner', 'team', 'milestone', 'freshness', 'sync', 'verification'];
export function useMissionQuery() {
  const [params, setParams] = useSearchParams();
  const { scope } = useOperations();
  const query: MissionQuery = { ...scope, q: params.get('q') ?? '', view: params.get('view') ?? 'all', mission: params.get('mission') ?? '', execution: params.get('execution') ?? '', readiness: params.get('readiness') ?? '', priority: params.get('priority') ?? '', owner: params.get('owner') ?? '', team: params.get('team') ?? '', milestone: params.get('milestone') ?? '', freshness: params.get('freshness') ?? '', sync: params.get('sync') ?? '', verification: params.get('verification') ?? '', sort: params.get('sort') ?? 'priority' };
  function changeMany(patch: Record<string, string>) {
    setParams(() => { const next = new URLSearchParams(window.location.search); Object.entries(patch).forEach(([key, value]) => value ? next.set(key, value) : next.delete(key)); return next; }, { replace: Object.keys(patch).length === 1 && 'q' in patch });
  }
  function change(key: string, value: string) { changeMany({ [key]: value }); }
  function clear() { setParams(() => { const next = new URLSearchParams(window.location.search); missionFilterKeys.forEach(key => next.delete(key)); next.delete('view'); return next; }); }
  return { params, query, change, changeMany, clear, active: missionFilterKeys.filter(key => !!params.get(key)) };
}

export function useMissionSnapshot() {
  const { session } = useSession(); const { scenario } = useOperations();
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<{ request: string; identity: string; data?: MissionSnapshot; error?: ServiceError }>();
  const identity = `${session?.id}:${session?.role}:${session?.expeditionId}`;
  const request = `${identity}:${scenario}:${revision}`;
  useEffect(() => {
    if (!session) return;
    const controller = new AbortController();
    demoMissionRepository.read(session, scenario, controller.signal).then(data => setResult({ request, identity, data })).catch((cause: unknown) => {
      if (cause instanceof Error && cause.name === 'AbortError') return;
      const error = cause instanceof ServiceError ? cause : new ServiceError('unexpected', cause instanceof Error ? cause.message : 'Mission evidence could not be loaded.');
      setResult(previous => ({ request, identity, error, data: ['forbidden', 'storage'].includes(error.code) ? undefined : previous?.identity === identity ? previous.data : undefined }));
    });
    return () => controller.abort();
  }, [session, scenario, request, identity]);
  useEffect(() => {
    const changed = () => setRevision(value => value + 1);
    window.addEventListener(missionsChanged, changed); window.addEventListener('storage', changed);
    return () => { window.removeEventListener(missionsChanged, changed); window.removeEventListener('storage', changed); };
  }, []);
  return { data: result?.identity === identity && scenario !== 'denied' && scenario !== 'loading' ? result.data : undefined, error: result?.request === request ? result.error : undefined, loading: result?.request !== request, refresh: () => setRevision(value => value + 1) };
}
