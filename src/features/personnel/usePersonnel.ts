import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { useOperations } from '../../app/operations';
import { useSession } from '../../app/session';
import { ServiceError } from '../../data/contracts';
import { demoPersonnelRepository, personnelChanged } from '../../data/personnel';
import type { PersonnelQuery } from '../../domain/personnel';

export function usePersonnelQuery() {
  const [params, setParams] = useSearchParams();
  const { scope } = useOperations();
  const query: PersonnelQuery = { ...scope, q: params.get('q') ?? '', team: params.get('team') ?? '', role: params.get('role') ?? '', state: params.get('state') ?? '', status: params.get('status') ?? '', sync: params.get('sync') ?? '', freshness: params.get('freshness') ?? '', person: params.get('person') ?? '', from: params.get('from') ?? '', until: params.get('until') ?? '', method: params.get('method') ?? '', sort: params.get('sort') ?? 'attention', descending: params.get('direction') === 'desc', page: Number(params.get('page')) || 1 };
  function changeMany(patch: Record<string, string>) {
    setParams(() => { const next = new URLSearchParams(window.location.search); Object.entries(patch).forEach(([key, value]) => { if (value) next.set(key, value); else next.delete(key); }); if (Object.keys(patch).some(key => key !== 'page' && key !== 'inspect')) next.delete('page'); return next; }, { replace: Object.keys(patch).length === 1 && 'q' in patch });
  }
  function change(key: string, value: string) { changeMany({ [key]: value }); }
  const filterKeys = ['q', 'team', 'role', 'state', 'status', 'sync', 'freshness', 'person', 'from', 'until', 'method'];
  function clear() { setParams(() => { const next = new URLSearchParams(window.location.search); filterKeys.forEach(key => next.delete(key)); next.delete('page'); return next; }); }
  return { params, query, change, changeMany, clear, active: filterKeys.filter(key => !!params.get(key)) };
}
type ReadKind = 'list' | 'checkIns' | 'history' | 'teams' | 'activity' | 'get';
type ListKind = Exclude<ReadKind, 'get'>;
type ReadResult<K extends ReadKind> = Awaited<ReturnType<(typeof demoPersonnelRepository)[K]>>;
export function usePersonnelRead<K extends ReadKind>(kind: K, query: PersonnelQuery, id = '') {
  const { session } = useSession();
  const { scenario } = useOperations();
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const changed = () => setRevision(value => value + 1);
    window.addEventListener(personnelChanged, changed); window.addEventListener('storage', changed); window.addEventListener('polaris-expeditions-changed', changed);
    return () => { window.removeEventListener(personnelChanged, changed); window.removeEventListener('storage', changed); window.removeEventListener('polaris-expeditions-changed', changed); };
  }, []);
  const serialized = kind === 'get' ? id : JSON.stringify(query);
  const key = kind + ':' + serialized + ':' + session?.id + ':' + session?.role + ':' + session?.expeditionId;
  const request = key + ':' + scenario + ':' + revision;
  const [result, setResult] = useState<{ key: string; request: string; data?: ReadResult<K>; error?: ServiceError }>();
  useEffect(() => {
    if (!session || kind === 'get' && !id) return;
    const controller = new AbortController();
    const parsedQuery = kind === 'get' ? query : JSON.parse(serialized) as PersonnelQuery;
    const read = kind === 'get' ? demoPersonnelRepository.get(session, id, scenario, controller.signal) : demoPersonnelRepository[kind as ListKind](session, parsedQuery, scenario, controller.signal);
    read.then(data => setResult({ key, request, data: data as ReadResult<K> })).catch((error: Error) => {
      if (error.name !== 'AbortError') setResult(previous => ({ key, request, data: error instanceof ServiceError && ['forbidden', 'not_found', 'storage'].includes(error.code) ? undefined : previous?.key === key ? previous.data : undefined, error: error instanceof ServiceError ? error : new ServiceError('unexpected', 'Personnel data could not be loaded. Retry the read; local records are unchanged.') }));
    });
    return () => controller.abort();
    // The serialized query is the dependency; object identity must not refetch each render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind, id, serialized, session, scenario, key, request]);
  return { data: result?.key === key && scenario !== 'denied' ? result.data : undefined, error: result?.key === key ? result.error : undefined, loading: result?.request !== request, refresh: () => setRevision(value => value + 1) };
}
