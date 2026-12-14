import { ArrowRight, ChevronRight, RefreshCw, Search, X } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useOperations } from '../../app/operations';
import { useSession } from '../../app/session';
import { demoResourceRepository } from '../../data/resources';
import { assetTone, conditionTone, formatQuantity, formatResourceTime, locationName, resourceCapabilities, resourceLabel, resourceLocations, stockTone, type AssetItem, type Receipt, type ResourceEvent, type ResourceSnapshot, type StockItem } from '../../domain/resources';
import { DataState, DataTable, Notice, Overlay, Panel, Status, type TableColumn } from '../../shared/operational-ui';

const sections = ['Overview', 'Inventory', 'Assets', 'Receiving', 'Movements', 'Survival Runway'] as const;
type Section = typeof sections[number];
type Action = 'adjust' | 'transfer-stock' | 'assign' | 'release' | 'transfer-asset' | 'inspect' | null;
const filterKeys = ['q', 'station', 'category', 'state', 'sync', 'view'];

function useResourceData() {
  const { session } = useSession();
  const { scenario } = useOperations();
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<{ data?: ResourceSnapshot; error?: string; readKey: string }>();
  const readKey = `${session?.id ?? ''}:${scenario}:${revision}`;
  useEffect(() => {
    if (!session) return;
    const controller = new AbortController();
    demoResourceRepository.list(session, scenario, controller.signal).then(data => setResult({ data, readKey })).catch((error: Error) => {
      if (error.name !== 'AbortError') setResult(previous => ({ data: scenario === 'denied' ? undefined : previous?.data, error: error.message, readKey }));
    });
    return () => controller.abort();
  }, [session, scenario, revision, readKey]);
  useEffect(() => {
    const changed = () => setRevision(value => value + 1);
    window.addEventListener('polaris-resources-changed', changed); window.addEventListener('storage', changed);
    return () => { window.removeEventListener('polaris-resources-changed', changed); window.removeEventListener('storage', changed); };
  }, []);
  return { data: result?.data, error: result?.readKey === readKey ? result.error : undefined, loading: result?.readKey !== readKey || scenario === 'loading', refresh: () => setRevision(value => value + 1) };
}

function RecordLink({ id, children, onOpen }: { id: string; children: ReactNode; onOpen: (id: string) => void }) {
  return <button className="record-link resource-record-link" type="button" onClick={() => onOpen(id)}>{children}</button>;
}
function FactList({ children }: { children: ReactNode }) { return <dl className="resource-facts">{children}</dl>; }
function Fact({ label, children }: { label: string; children: ReactNode }) { return <div><dt>{label}</dt><dd>{children}</dd></div>; }
function EventList({ events, empty = 'No movement recorded for this resource.', compact = false }: { events: ResourceEvent[]; empty?: string; compact?: boolean }) {
  if (!events.length) return compact ? <p className="resource-events-empty">{empty}</p> : <DataState state="empty" title="No recorded movements" description={empty} />;
  return <ol className="resource-events">{events.map(item => <li key={item.id}><div><strong>{item.action}</strong><Status status={item.sync === 'normal' ? 'complete' : item.sync} label={item.sync === 'pending' ? 'Local demo · pending' : undefined} subtle /></div><p>{item.detail}</p><small>{formatResourceTime(item.at)} · {item.actor}{item.reference ? ` · ${item.reference}` : ''}</small>{(item.from || item.to) && <small>{item.from ?? '—'} → {item.to ?? '—'}</small>}</li>)}</ol>;
}
function Filters({ kind, params, change, clear, stock, assets }: { kind: 'stock' | 'asset'; params: URLSearchParams; change: (key: string, value: string) => void; clear: () => void; stock: StockItem[]; assets: AssetItem[] }) {
  const category = [...new Set((kind === 'stock' ? stock.map(item => item.category) : assets.map(item => item.type)))].sort();
  const active = filterKeys.filter(key => params.get(key) && key !== 'view');
  return <><div className="resource-filters"><label className="resource-search"><Search size={15} aria-hidden="true" /><span className="sr-only">Search {kind === 'stock' ? 'inventory' : 'assets'}</span><input type="search" value={params.get('q') ?? ''} onChange={event => change('q', event.target.value)} placeholder={kind === 'stock' ? 'Search item, SKU, station…' : 'Search asset, serial, assignee…'} /></label>
    <label><span className="sr-only">Station</span><select aria-label="Station" value={params.get('station') ?? ''} onChange={event => change('station', event.target.value)}><option value="">All stations</option>{resourceLocations.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
    <label><span className="sr-only">{kind === 'stock' ? 'Category' : 'Asset type'}</span><select aria-label={kind === 'stock' ? 'Category' : 'Asset type'} value={params.get('category') ?? ''} onChange={event => change('category', event.target.value)}><option value="">{kind === 'stock' ? 'All categories' : 'All types'}</option>{category.map(item => <option key={item} value={item}>{item}</option>)}</select></label>
    <label><span className="sr-only">{kind === 'stock' ? 'Stock state' : 'Availability'}</span><select aria-label={kind === 'stock' ? 'Stock state' : 'Availability'} value={params.get('state') ?? ''} onChange={event => change('state', event.target.value)}><option value="">{kind === 'stock' ? 'All stock states' : 'All availability'}</option>{(kind === 'stock' ? ['healthy', 'warning', 'critical', 'unknown'] : ['available', 'assigned', 'maintenance', 'unavailable']).map(item => <option key={item} value={item}>{item === 'warning' ? 'Low' : item.charAt(0).toUpperCase() + item.slice(1)}</option>)}</select></label>
    <label><span className="sr-only">Sync state</span><select aria-label="Sync state" value={params.get('sync') ?? ''} onChange={event => change('sync', event.target.value)}><option value="">All sync states</option>{['normal', 'stale', 'pending', 'offline'].map(item => <option key={item} value={item}>{item === 'normal' ? 'Current' : item.charAt(0).toUpperCase() + item.slice(1)}</option>)}</select></label>
  </div>{active.length > 0 && <div className="resource-active-filters"><span>{active.length} active filter{active.length > 1 ? 's' : ''}</span>{active.map(key => <button type="button" key={key} onClick={() => change(key, '')}>{params.get(key)}<X size={12} aria-hidden="true" /><span className="sr-only">Remove {key} filter</span></button>)}<button className="text-link" type="button" onClick={clear}>Clear filters</button></div>}</>;
}

function ResourceDetail({ stock, asset, events, onClose, onChanged, canWrite, scenario, offline }: { stock?: StockItem; asset?: AssetItem; events: ResourceEvent[]; onClose: () => void; onChanged: () => void; canWrite: boolean; scenario: ReturnType<typeof useOperations>['scenario']; offline: boolean }) {
  const { session } = useSession();
  const [action, setAction] = useState<Action>(null);
  const [count, setCount] = useState('1');
  const [direction, setDirection] = useState('-');
  const [destination, setDestination] = useState('');
  const [assignee, setAssignee] = useState('');
  const [inspectionCondition, setInspectionCondition] = useState<AssetItem['condition']>('serviceable');
  const [explanation, setExplanation] = useState('');
  const [error, setError] = useState('');
  const errorRef = useRef<HTMLParagraphElement>(null);
  const [busy, setBusy] = useState(false);
  const record = stock ?? asset;
  const targetEvents = events.filter(item => item.entityId === record?.id).slice(0, 8);
  const amount = Number(count);
  const delta = direction === '-' ? -amount : amount;
  const after = stock?.available === null || !Number.isInteger(amount) || amount <= 0 ? null : (stock?.available ?? 0) + delta;
  const writable = canWrite && !offline && scenario === 'normal' && record?.sync !== 'stale' && record?.sync !== 'offline';
  async function submit(event: FormEvent) {
    event.preventDefault(); if (!session || !record || !action) return;
    setBusy(true); setError('');
    try {
      if (action === 'adjust' && stock) await demoResourceRepository.adjust(session, scenario, stock.id, stock.version, delta, explanation);
      if (action === 'transfer-stock' && stock) await demoResourceRepository.transferStock(session, scenario, stock.id, stock.version, amount, destination, explanation);
      if (action === 'assign' && asset) await demoResourceRepository.assign(session, scenario, asset.id, asset.version, assignee, explanation);
      if (action === 'release' && asset) await demoResourceRepository.release(session, scenario, asset.id, asset.version, explanation);
      if (action === 'transfer-asset' && asset) await demoResourceRepository.transferAsset(session, scenario, asset.id, asset.version, destination, explanation);
      if (action === 'inspect' && asset) await demoResourceRepository.inspect(session, scenario, asset.id, asset.version, inspectionCondition, explanation);
      setAction(null); setExplanation(''); onChanged();
    } catch (failure) { setError(failure instanceof Error ? failure.message : 'The change was not saved. Review the record and retry.'); window.setTimeout(() => errorRef.current?.focus(), 0); }
    finally { setBusy(false); }
  }
  return <Overlay open={!!record} onOpenChange={open => { if (!open) onClose(); }} title={record ? `${record.id} · ${record.name}` : 'Resource detail'} description={record ? stock ? 'Stock held at a location. Quantities and movement evidence remain separate from cargo transport.' : 'Individually tracked equipment. Condition, availability and assignment are separate states.' : ''} sheet>
    {record && <div className="resource-detail">
      {stock ? <><div className="resource-detail-status"><Status status={stockTone(stock.stockState)} label={stock.stockState === 'warning' ? 'Low stock' : stock.stockState === 'unknown' ? stock.available === null ? 'Unknown quantity' : 'State unassessed' : resourceLabel(stock.stockState)} /><Status status={stock.sync} label={stock.sync === 'pending' ? 'Local demo · pending' : stock.sync === 'normal' ? 'Current' : undefined} subtle /></div><FactList><Fact label="Available">{formatQuantity(stock.available, stock.unit)}</Fact><Fact label="Reserved">{formatQuantity(stock.reserved, stock.unit)}</Fact><Fact label="Quarantined">{formatQuantity(stock.quarantined, stock.unit)}</Fact><Fact label="Recorded total">{stock.available === null ? 'Unknown' : formatQuantity(stock.available + stock.reserved + stock.quarantined, stock.unit)}</Fact><Fact label="Station / store">{locationName(stock.locationId)} · {stock.zone}</Fact><Fact label="Policy minimum">{formatQuantity(stock.minimum, stock.unit)}</Fact><Fact label="Batch / expiry">{stock.batch ?? 'Not recorded'} · {stock.expiry ?? 'No expiry recorded'}</Fact><Fact label="Next resupply">{stock.nextResupply ?? 'Not recorded'}</Fact><Fact label="Last observed">{formatResourceTime(stock.updatedAt)}</Fact><Fact label="Expedition"><Link to={`/app/expeditions/${stock.expeditionId}`}>{stock.expeditionId}</Link></Fact></FactList></> : asset && <><div className="resource-detail-status"><Status status={assetTone(asset.availability)} label={resourceLabel(asset.availability)} /><Status status={conditionTone(asset.condition)} label={resourceLabel(asset.condition)} /><Status status={asset.sync} label={asset.sync === 'pending' ? 'Local demo · pending' : asset.sync === 'normal' ? 'Current' : undefined} subtle /></div><FactList><Fact label="Type / serial">{asset.type} · <span className="mono">{asset.serial}</span></Fact><Fact label="Station / location">{locationName(asset.locationId)} · {asset.zone}</Fact><Fact label="Availability">{resourceLabel(asset.availability)}</Fact><Fact label="Condition">{resourceLabel(asset.condition)}</Fact><Fact label="Maintenance">{resourceLabel(asset.maintenance)}</Fact><Fact label="Assigned to">{asset.assignedTo ?? 'Unassigned'}</Fact><Fact label="Custodian">{asset.custodian ?? 'Not recorded'}</Fact><Fact label="Next inspection">{asset.nextInspection ?? 'Not recorded'}</Fact><Fact label="Last observed">{formatResourceTime(asset.updatedAt)}</Fact><Fact label="Expedition"><Link to={`/app/expeditions/${asset.expeditionId}`}>{asset.expeditionId}</Link></Fact></FactList></>}
      {record.sync === 'stale' && <Notice status="stale">This observation is stale. Refresh it before changing quantities, assignment or location.</Notice>}
      {record.sync === 'pending' && <Notice status="pending">This demo change is stored on this device. No server acceptance or sync is claimed.</Notice>}
      {canWrite && <div className="resource-detail-actions">{stock && <><button className="op-button" type="button" disabled={!writable || stock.available === null} onClick={() => setAction('adjust')}>Adjust stock</button><button className="op-button" type="button" disabled={!writable || stock.available === null || stock.available === 0} onClick={() => setAction('transfer-stock')}>Transfer stock</button></>}{asset && <><button className="op-button" type="button" disabled={!writable || asset.availability !== 'available' || asset.condition !== 'serviceable' || asset.maintenance !== 'current'} onClick={() => setAction('assign')}>Assign</button><button className="op-button" type="button" disabled={!writable || asset.availability !== 'assigned'} onClick={() => setAction('release')}>Release</button><button className="op-button" type="button" disabled={!writable || asset.availability !== 'available' || asset.condition !== 'serviceable'} onClick={() => setAction('transfer-asset')}>Transfer</button><button className="op-button" type="button" disabled={!writable || asset.availability === 'assigned' || asset.zone.startsWith('Cargo custody')} onClick={() => setAction('inspect')}>Record inspection</button></>}</div>}
      {action && <form className="resource-action-form" onSubmit={submit}><h3>{({ adjust: 'Record stock adjustment', 'transfer-stock': 'Transfer stock', assign: 'Assign asset', release: 'Release asset', 'transfer-asset': 'Transfer asset', inspect: 'Record asset inspection' })[action]}</h3>
        {error && <p className="resource-form-error" role="alert" tabIndex={-1} ref={errorRef}>{error}</p>}
        {stock && (action === 'adjust' || action === 'transfer-stock') && <label>Quantity ({stock.unit})<input required type="number" min="1" step="1" value={count} onChange={event => setCount(event.target.value)} /></label>}
        {action === 'adjust' && <label>Direction<select value={direction} onChange={event => setDirection(event.target.value)}><option value="-">Remove from available</option><option value="+">Add to available</option></select></label>}
        {(action === 'transfer-stock' || action === 'transfer-asset') && <label>Destination station<select required value={destination} onChange={event => setDestination(event.target.value)}><option value="">Choose destination</option>{resourceLocations.filter(item => item.id !== record.locationId).map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>}
        {action === 'assign' && <label>Assign to<select required value={assignee} onChange={event => setAssignee(event.target.value)}><option value="">Choose assignment</option><option value={asset!.expeditionId}>{asset!.expeditionId}</option><option value="Team Alpha">Team Alpha</option><option value="Team Delta">Team Delta</option></select></label>}
        {action === 'inspect' && <label>Observed condition<select value={inspectionCondition} onChange={event => setInspectionCondition(event.target.value as AssetItem['condition'])}><option value="serviceable">Serviceable</option><option value="needs inspection">Needs inspection</option><option value="damaged">Damaged</option></select></label>}
        {action === 'adjust' && stock && <div className="resource-impact"><span>Current: {formatQuantity(stock.available, stock.unit)}</span><span>Change: {Number.isInteger(amount) && amount > 0 ? `${direction === '-' ? '−' : '+'}${formatQuantity(amount, stock.unit)}` : 'Enter a quantity'}</span><strong>After: {after !== null && after >= 0 ? formatQuantity(after, stock.unit) : 'Invalid quantity'}</strong></div>}
        <label>Reason / evidence<textarea required minLength={5} maxLength={400} value={explanation} onChange={event => setExplanation(event.target.value)} placeholder="Record why this change is needed" /></label>
        <p className="resource-form-note">Saved as a local demo event with a pending sync label. No remote exchange occurs.</p>
        <div className="resource-form-actions"><button className="op-button" type="button" onClick={() => { setAction(null); setError(''); }}>Cancel</button><button className="op-button exp-primary" type="submit" disabled={busy || action === 'adjust' && (after === null || after < 0)}>{busy ? 'Saving…' : 'Record change'}</button></div>
      </form>}
      <h3 className="resource-detail-subtitle">Movement & activity</h3><EventList events={targetEvents} compact />
    </div>}
  </Overlay>;
}

function Receiving({ receipts, initialCargoId, onChanged, canWrite, scenario, offline }: { receipts: Receipt[]; initialCargoId?: string; onChanged: () => void; canWrite: boolean; scenario: ReturnType<typeof useOperations>['scenario']; offline: boolean }) {
  const { session } = useSession();
  const initial = receipts.find(item => item.cargoId === initialCargoId && item.remaining > 0);
  const [selected, setSelected] = useState<string | null>(initial?.id ?? null);
  const [count, setCount] = useState(String(initial?.remaining ?? 1));
  const [destination, setDestination] = useState(initial?.locationId ?? '');
  const [note, setNote] = useState('Verified against cargo handoff');
  const [error, setError] = useState('');
  const errorRef = useRef<HTMLParagraphElement>(null);
  const [busy, setBusy] = useState(false);
  const open = receipts.filter(item => item.remaining > 0);
  const receipt = open.find(item => item.id === selected);
  async function submit(event: FormEvent) {
    event.preventDefault(); if (!session || !receipt) return;
    setError(''); setBusy(true);
    try { await demoResourceRepository.receive(session, scenario, receipt.id, Number(count), destination, note); setSelected(null); onChanged(); }
    catch (failure) { setError(failure instanceof Error ? failure.message : 'Receipt was not saved.'); window.setTimeout(() => errorRef.current?.focus(), 0); }
    finally { setBusy(false); }
  }
  return <div className="resource-stack"><Notice status="informational">Receiving credits stock or places an asset into station custody only after verification. Cargo transport remains in Logistics. These are fictional handoff tasks.</Notice><Panel title="Arrived cargo awaiting receipt" aside={<span className="resource-panel-count">{open.length} open</span>}>{open.length ? <DataTable label="Cargo receiving queue" records={open} columns={[
    { id: 'cargo', label: 'Cargo / contents', render: item => <><button className="record-link resource-record-link" type="button" onClick={() => { setSelected(item.id); setCount(String(item.remaining)); setDestination(item.locationId); setNote('Verified against cargo handoff'); }}>{item.cargoId} · {item.title}</button><small>{item.kind === 'asset' ? 'Serialized asset' : 'Consumable stock'} · {item.source}</small></> },
    { id: 'quantity', label: 'Remaining', render: item => formatQuantity(item.remaining, item.unit) },
    { id: 'destination', label: 'Destination', render: item => locationName(item.locationId) },
    { id: 'arrival', label: 'Arrived', render: item => formatResourceTime(item.arrivedAt) },
    { id: 'action', label: 'Action', render: item => <button className="op-button" type="button" disabled={!canWrite || offline || scenario !== 'normal'} onClick={() => { setSelected(item.id); setCount(String(item.remaining)); setDestination(item.locationId); setNote('Verified against cargo handoff'); }}>Review receipt</button> },
  ]} /> : <DataState state="empty" title="No receiving tasks" description="All recorded arrived cargo has been handled. In-transit cargo is not available to receive." />}</Panel>
    {receipt && <Overlay open onOpenChange={value => { if (!value) setSelected(null); }} title={`Receive ${receipt.cargoId}`} description="Verify the expected contents and station before recording a local demo receipt."><form className="resource-action-form" onSubmit={submit}>{error && <p className="resource-form-error" role="alert" tabIndex={-1} ref={errorRef}>{error}</p>}<FactList><Fact label="Expected contents">{receipt.title}</Fact><Fact label="Remaining">{formatQuantity(receipt.remaining, receipt.unit)}</Fact><Fact label="Origin">{receipt.source}</Fact><Fact label="Destination">{locationName(receipt.locationId)}</Fact><Fact label="Asset / stock identity">{receipt.targetId}</Fact></FactList>{receipt.issue && <Notice status="warning">{receipt.issue}</Notice>}
      <label>Quantity received ({receipt.unit})<input required type="number" min="1" max={receipt.remaining} step="1" value={count} onChange={event => setCount(event.target.value)} /></label>
      <label>Receiving station<select required value={destination} onChange={event => setDestination(event.target.value)}>{resourceLocations.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
      <label>Verification / discrepancy note<textarea required minLength={Number(count) < receipt.remaining ? 10 : 5} maxLength={400} value={note} onChange={event => setNote(event.target.value)} /></label>
      {Number(count) < receipt.remaining && <Notice status="warning">Partial receipt: {receipt.remaining - Number(count)} {receipt.unit} will remain in the receiving queue. Explain the difference above.</Notice>}
      {receipt.kind === 'asset' && <Notice status="informational">The asset enters station custody as maintenance / needs inspection, not immediately available.</Notice>}
      <div className="resource-form-actions"><button className="op-button" type="button" onClick={() => setSelected(null)}>Cancel</button><button className="op-button exp-primary" type="submit" disabled={busy}>{busy ? 'Recording…' : 'Confirm receipt'}</button></div>
    </form></Overlay>}
  </div>;
}

export function ResourcesPage() {
  const { session } = useSession();
  const { scope, scenario, offline, setScenario } = useOperations();
  const { data, error, loading, refresh } = useResourceData();
  const [params, setParams] = useSearchParams();
  const queryRef = useRef(params);
  useEffect(() => { queryRef.current = params; }, [params]);
  if (!session) return null;
  const section: Section = sections.includes(params.get('section') as Section) ? params.get('section') as Section : 'Overview';
  const capabilities = resourceCapabilities(session);
  const selectedId = params.get('item');
  function change(key: string, value: string) { const next = new URLSearchParams(queryRef.current); if (value) next.set(key, value); else next.delete(key); if (key !== 'page') next.delete('page'); if (key === 'section') { filterKeys.forEach(filter => next.delete(filter)); next.delete('item'); } queryRef.current = next; setParams(next, { replace: key === 'q' }); }
  function clear() { const next = new URLSearchParams(queryRef.current); filterKeys.forEach(key => next.delete(key)); next.delete('page'); queryRef.current = next; setParams(next); }
  function sortBy(key: string) { const next = new URLSearchParams(queryRef.current); next.set('sort', key); next.set('dir', params.get('sort') === key && params.get('dir') !== 'desc' ? 'desc' : 'asc'); queryRef.current = next; setParams(next); }
  const stock = data?.stock.filter(item => (scope.expedition === 'all' || item.expeditionId === scope.expedition) && (scope.location === 'all' || item.locationId === scope.location)) ?? [];
  const assets = data?.assets.filter(item => (scope.expedition === 'all' || item.expeditionId === scope.expedition) && (scope.location === 'all' || item.locationId === scope.location)) ?? [];
  const receipts = data?.receipts.filter(item => (scope.expedition === 'all' || item.expeditionId === scope.expedition) && (scope.location === 'all' || item.locationId === scope.location)) ?? [];
  const query = (params.get('q') ?? '').toLowerCase();
  const state = params.get('state') ?? '';
  const view = params.get('view') ?? 'all';
  const filteredStock = stock.filter(item => (!query || [item.id, item.sku, item.name, item.category, item.zone, locationName(item.locationId), item.expeditionId].join(' ').toLowerCase().includes(query)) && (!params.get('station') || item.locationId === params.get('station')) && (!params.get('category') || item.category === params.get('category')) && (!state || item.stockState === state) && (!params.get('sync') || item.sync === params.get('sync')) && (view === 'all' || view === 'critical' && item.stockState === 'critical' || view === 'low' && item.stockState === 'warning'));
  const filteredAssets = assets.filter(item => (!query || [item.id, item.name, item.type, item.serial, item.zone, locationName(item.locationId), item.assignedTo, item.expeditionId].join(' ').toLowerCase().includes(query)) && (!params.get('station') || item.locationId === params.get('station')) && (!params.get('category') || item.type === params.get('category')) && (!state || item.availability === state) && (!params.get('sync') || item.sync === params.get('sync')) && (view === 'all' || view === 'available' && item.availability === 'available' || view === 'assigned' && item.availability === 'assigned' || view === 'attention' && (item.maintenance !== 'current' || item.condition !== 'serviceable')));
  const sort = params.get('sort') ?? 'name'; const desc = params.get('dir') === 'desc';
  const sortedStock = [...filteredStock].sort((a, b) => { const c = sort === 'quantity' ? (a.available === null ? Infinity : a.available) - (b.available === null ? Infinity : b.available) : sort === 'location' ? locationName(a.locationId).localeCompare(locationName(b.locationId)) : sort === 'state' ? ['critical', 'warning', 'unknown', 'healthy'].indexOf(a.stockState) - ['critical', 'warning', 'unknown', 'healthy'].indexOf(b.stockState) : a.name.localeCompare(b.name); return (desc ? -c : c) || a.id.localeCompare(b.id); });
  const sortedAssets = [...filteredAssets].sort((a, b) => { const c = sort === 'location' ? locationName(a.locationId).localeCompare(locationName(b.locationId)) : sort === 'availability' ? a.availability.localeCompare(b.availability) : a.name.localeCompare(b.name); return (desc ? -c : c) || a.id.localeCompare(b.id); });
  const pageSize = 8; const total = section === 'Inventory' ? sortedStock.length : sortedAssets.length;
  const pages = Math.max(1, Math.ceil(total / pageSize)); const page = Math.min(pages, Math.max(1, Number(params.get('page')) || 1));
  const pageStock = sortedStock.slice((page - 1) * pageSize, page * pageSize);
  const pageAssets = sortedAssets.slice((page - 1) * pageSize, page * pageSize);
  const stockColumns: TableColumn<StockItem>[] = [
    { id: 'name', label: 'Resource / SKU', sort: { direction: sort === 'name' ? desc ? 'descending' : 'ascending' : 'none', toggle: () => sortBy('name') }, render: item => <><RecordLink id={item.id} onOpen={id => change('item', id)}>{item.name}</RecordLink><small>{item.id} · {item.sku}</small></> },
    { id: 'location', label: 'Station / store', sort: { direction: sort === 'location' ? desc ? 'descending' : 'ascending' : 'none', toggle: () => sortBy('location') }, render: item => <>{locationName(item.locationId)}<small>{item.zone}</small></> },
    { id: 'quantity', label: 'Available', sort: { direction: sort === 'quantity' ? desc ? 'descending' : 'ascending' : 'none', toggle: () => sortBy('quantity') }, render: item => <strong className="resource-number">{formatQuantity(item.available, item.unit)}</strong> },
    { id: 'state', label: 'Stock state', sort: { direction: sort === 'state' ? desc ? 'descending' : 'ascending' : 'none', toggle: () => sortBy('state') }, render: item => <Status status={stockTone(item.stockState)} label={item.stockState === 'warning' ? 'Low' : item.stockState === 'unknown' ? item.available === null ? 'Unknown quantity' : 'Unassessed' : resourceLabel(item.stockState)} subtle /> },
    { id: 'reserved', label: 'Reserved / total', className: 'resource-secondary', render: item => <>{formatQuantity(item.reserved, item.unit)}<small>{item.available === null ? 'Total unknown' : formatQuantity(item.available + item.reserved + item.quarantined, item.unit) + ' total'}</small></> },
    { id: 'expedition', label: 'Allocation', className: 'resource-secondary', render: item => <Link className="text-link" to={`/app/expeditions/${item.expeditionId}`}>{item.expeditionId}</Link> },
    { id: 'freshness', label: 'Observed / sync', className: 'resource-secondary', render: item => <>{formatResourceTime(item.updatedAt)}<small><Status status={item.sync} label={item.sync === 'normal' ? 'Current' : item.sync === 'pending' ? 'Local demo · pending' : undefined} subtle /></small></> },
  ];
  const assetColumns: TableColumn<AssetItem>[] = [
    { id: 'name', label: 'Asset / ID', sort: { direction: sort === 'name' ? desc ? 'descending' : 'ascending' : 'none', toggle: () => sortBy('name') }, render: item => <><RecordLink id={item.id} onOpen={id => change('item', id)}>{item.name}</RecordLink><small>{item.id} · {item.serial}</small></> },
    { id: 'location', label: 'Station / location', sort: { direction: sort === 'location' ? desc ? 'descending' : 'ascending' : 'none', toggle: () => sortBy('location') }, render: item => <>{locationName(item.locationId)}<small>{item.zone}</small></> },
    { id: 'availability', label: 'Availability', sort: { direction: sort === 'availability' ? desc ? 'descending' : 'ascending' : 'none', toggle: () => sortBy('availability') }, render: item => <Status status={assetTone(item.availability)} label={resourceLabel(item.availability)} subtle /> },
    { id: 'condition', label: 'Condition', render: item => <Status status={conditionTone(item.condition)} label={resourceLabel(item.condition)} subtle /> },
    { id: 'assignment', label: 'Assignment', className: 'resource-secondary', render: item => item.assignedTo ?? 'Unassigned' },
    { id: 'maintenance', label: 'Maintenance', className: 'resource-secondary', render: item => <>{item.maintenance}<small>{item.nextInspection ? `Inspect ${item.nextInspection}` : 'Inspection not recorded'}</small></> },
    { id: 'sync', label: 'Sync', className: 'resource-secondary', render: item => <Status status={item.sync} label={item.sync === 'normal' ? 'Current' : item.sync === 'pending' ? 'Local demo · pending' : undefined} subtle /> },
  ];
  const selectedStock = section === 'Inventory' ? stock.find(item => item.id === selectedId) : undefined;
  const selectedAsset = section === 'Assets' ? assets.find(item => item.id === selectedId) : undefined;
  const retry = () => { if (scenario === 'error' || scenario === 'denied') setScenario('normal'); else refresh(); };
  const critical = stock.filter(item => item.stockState === 'critical');
  const low = stock.filter(item => item.stockState === 'warning');
  const attentionAssets = assets.filter(item => item.availability === 'unavailable' || item.maintenance !== 'current');
  const activeReceipts = receipts.filter(item => item.remaining > 0);
  return <div className="module-foundation resources-workspace"><nav className="context-navigation" aria-label="Resources sections"><h2>Resources</h2>{sections.map(item => <Link key={item} to={`/app/resources?${new URLSearchParams({ section: item, ...(params.get('scenario') ? { scenario: params.get('scenario')! } : {}), ...(params.get('expedition') ? { expedition: params.get('expedition')! } : {}), ...(params.get('location') ? { location: params.get('location')! } : {}) })}`} aria-current={section === item ? 'page' : undefined} className={section === item ? 'is-active' : ''}>{item}</Link>)}</nav>
    <div className="resource-main"><div className="command-heading"><div><p className="op-breadcrumb">Operations<ChevronRight size={12} aria-hidden="true" />Resources<ChevronRight size={12} aria-hidden="true" />{section}</p><h1>{section === 'Overview' ? 'Inventory & Assets' : section}</h1><p>{section === 'Inventory' ? 'Consumable stock held at stations and stores.' : section === 'Assets' ? 'Individually tracked operational equipment.' : 'Resource custody, condition and movements across permitted stations.'}</p></div><div className="command-heading__actions">{section !== 'Receiving' && capabilities.receive && <button className="op-button" type="button" onClick={() => change('section', 'Receiving')}>Receive cargo</button>}<button className="op-icon-button" type="button" aria-label="Refresh resources" disabled={loading || offline} onClick={refresh}><RefreshCw size={16} aria-hidden="true" /></button></div></div>
      {offline && <Notice status="offline">Offline snapshot: read-only retained demo data. Changes are not queued or synchronized.</Notice>}
      {scenario === 'stale' && <Notice status="stale">Resource observations are retained but stale. Confirm current stock and custody before acting.</Notice>}
      {scenario === 'partial' && <Notice status="partial">This demo state represents partial coverage. Missing locations cannot be assumed healthy.</Notice>}
      {error && <Notice status={scenario === 'denied' ? 'blocked' : 'failed'}>{error} <button className="text-link" type="button" onClick={retry}>Retry normal state</button></Notice>}
      {loading && !data ? <DataState state="loading" title="Loading resource records" description="Stock, asset and receiving evidence is loading." /> : !data ? <DataState state={scenario === 'denied' ? 'denied' : 'error'} title="Resources unavailable" description={error ?? 'The resource snapshot is not available.'} onRetry={retry} /> : <>
        {section === 'Overview' && <div className="resource-stack"><div className="resource-strip" aria-label="Resource status summary"><button type="button" onClick={() => { change('section', 'Inventory'); change('view', 'critical'); }}><strong>{critical.length}</strong><span>Critical stock</span></button><button type="button" onClick={() => { change('section', 'Inventory'); change('view', 'low'); }}><strong>{low.length}</strong><span>Low stock</span></button><button type="button" onClick={() => { change('section', 'Assets'); change('view', 'available'); }}><strong>{assets.filter(item => item.availability === 'available').length}</strong><span>Available assets</span></button><button type="button" onClick={() => { change('section', 'Assets'); change('view', 'attention'); }}><strong>{attentionAssets.length}</strong><span>Assets needing attention</span></button><button type="button" onClick={() => change('section', 'Receiving')}><strong>{activeReceipts.length}</strong><span>Awaiting receipt</span></button></div>
          <div className="resource-overview-grid"><Panel title="Critical stock" aside={<button className="text-link" type="button" onClick={() => { change('section', 'Inventory'); change('view', 'critical'); }}>Open critical stock <ArrowRight size={13} aria-hidden="true" /></button>}>{critical.length ? <DataTable label="Critical stock summary" records={critical} columns={[{ id: 'item', label: 'Item', render: item => <><strong>{item.name}</strong><small>{locationName(item.locationId)} · {item.zone}</small></> }, { id: 'remaining', label: 'Available', render: item => <strong>{formatQuantity(item.available, item.unit)}</strong> }, { id: 'sync', label: 'Freshness', render: item => <Status status={item.sync} label={item.sync === 'normal' ? 'Current' : undefined} subtle /> }]} /> : <DataState state="empty" title="No critical stock" description="No currently recorded item is in a critical stock state." />}</Panel>
            <div className="resource-stack"><Panel title="Asset exceptions"><ul className="resource-brief-list">{attentionAssets.slice(0, 5).map(item => <li key={item.id}><strong>{item.name}</strong><span>{locationName(item.locationId)} · {resourceLabel(item.condition)}</span><Status status={assetTone(item.availability)} label={resourceLabel(item.availability)} subtle /></li>)}{!attentionAssets.length && <li>No assets currently need attention.</li>}</ul></Panel><Panel title="Receiving queue"><ul className="resource-brief-list">{activeReceipts.map(item => <li key={item.id}><strong>{item.cargoId} · {item.title}</strong><span>{formatQuantity(item.remaining, item.unit)} · {locationName(item.locationId)}</span></li>)}{!activeReceipts.length && <li>No arrived cargo is awaiting receipt.</li>}</ul></Panel></div></div><Panel title="Recent resource activity" aside={<button className="text-link" type="button" onClick={() => change('section', 'Movements')}>All movements <ArrowRight size={13} aria-hidden="true" /></button>}><EventList events={data.events.slice(0, 4)} /></Panel></div>}
        {(section === 'Inventory' || section === 'Assets') && <div className="resource-stack"><div className="exp-registry-views resource-views">{(section === 'Inventory' ? [['all', 'All stock'], ['critical', 'Critical stock'], ['low', 'Low stock']] : [['all', 'All assets'], ['available', 'Available'], ['assigned', 'Assigned'], ['attention', 'Needs attention']]).map(([id, label]) => <button key={id} type="button" className={view === id ? 'is-active' : ''} aria-pressed={view === id} onClick={() => change('view', id ?? 'all')}>{label}</button>)}</div><Panel title={section === 'Inventory' ? 'Station stock registry' : 'Asset registry'} aside={<span className="resource-panel-count">{total} records</span>}><Filters kind={section === 'Inventory' ? 'stock' : 'asset'} params={params} change={change} clear={clear} stock={stock} assets={assets} />{total ? <DataTable label={section === 'Inventory' ? 'Inventory records' : 'Asset records'} records={section === 'Inventory' ? pageStock : pageAssets} columns={section === 'Inventory' ? stockColumns as TableColumn<StockItem | AssetItem>[] : assetColumns as TableColumn<StockItem | AssetItem>[]} selectedId={selectedId ?? undefined} /> : <DataState state="empty" title={view === 'critical' ? 'No critical stock in this view' : view === 'low' ? 'No low stock in this view' : 'No matching records'} description="Try clearing filters or choosing another permitted station." onRetry={clear} />}<div className="resource-pagination"><span>Showing {total ? (page - 1) * pageSize + 1 : 0}–{Math.min(page * pageSize, total)} of {total}</span><div><button className="op-button" type="button" disabled={page <= 1} onClick={() => change('page', String(page - 1))}>Previous</button><span>Page {page} of {pages}</span><button className="op-button" type="button" disabled={page >= pages} onClick={() => change('page', String(page + 1))}>Next</button></div></div></Panel></div>}
        {section === 'Receiving' && <Receiving receipts={receipts} initialCargoId={params.get('cargo') ?? undefined} onChanged={refresh} canWrite={capabilities.receive} scenario={scenario} offline={offline} />}
        {section === 'Movements' && <Panel title="Stock and asset movement history" aside={<span className="resource-panel-count">{data.events.length} events</span>}>{data.events.length ? <DataTable label="Resource movements" records={data.events} columns={[{ id: 'at', label: 'Time / event', render: item => <>{formatResourceTime(item.at)}<small>{item.action}</small></> }, { id: 'entity', label: 'Resource', render: item => <>{item.entity}<small>{item.entityId} · {item.kind}</small></> }, { id: 'route', label: 'From → to', render: item => item.from || item.to ? `${item.from ?? '—'} → ${item.to ?? '—'}` : item.detail }, { id: 'actor', label: 'Actor / reference', render: item => <>{item.actor}<small>{item.reference ?? 'Local record'}</small></> }, { id: 'sync', label: 'Sync', render: item => <Status status={item.sync} label={item.sync === 'pending' ? 'Local demo · pending' : undefined} subtle /> }]} /> : <DataState state="empty" title="No movements recorded" description="Receipt, adjustment, assignment and transfer events will appear here." />}</Panel>}
        {section === 'Survival Runway' && <Panel title="Survival Runway handoff"><div className="resource-handoff"><p>Resource quantities and stock state are available in Inventory. Runway estimates and reserve-crossing logic belong to the separate Survival Runway domain.</p><button className="op-button" type="button" onClick={() => change('section', 'Inventory')}>Inspect inventory <ArrowRight size={14} aria-hidden="true" /></button></div></Panel>}
      </>}
      {(selectedStock || selectedAsset) && <ResourceDetail key={selectedId ?? ''} stock={selectedStock} asset={selectedAsset} events={data?.events ?? []} onClose={() => change('item', '')} onChanged={refresh} canWrite={capabilities.adjust} scenario={scenario} offline={offline} />}
    </div></div>;
}
