import { useEffect, useRef } from 'react';
import { ArrowUpRight, Clock3, X } from 'lucide-react';
import { Link } from 'react-router';
import { useOperations } from '../../app/operations';
import { inScope, utcTime, type AttentionItem } from '../../domain/operations';
import { Status, Notice } from '../../shared/operational-ui';

export function IssueDetail({ item, close }: { item: AttentionItem; close: () => void }) {
  const heading = useRef<HTMLHeadingElement>(null);
  const { snapshot, scope, offline } = useOperations();
  useEffect(() => { heading.current?.focus({ preventScroll: true }); }, [item.id]);
  const location = snapshot?.locations.find(location => location.id === item.locationId)?.name;
  return <aside className="issue-detail" aria-label="Selected issue detail"><header><span className="mono">{item.id}</span><button className="op-icon-button" type="button" onClick={close} aria-label="Close issue detail"><X size={18} aria-hidden="true" /></button></header><div className="issue-detail__body"><Status status={item.severity} /><h2 ref={heading} tabIndex={-1}>{item.title}</h2><p className="detail-context">{location} · {item.expeditionId}</p>
    {!inScope(item, scope) && <Notice status="informational">Viewing this record outside your current filter.</Notice>}
    {offline && <Notice status="offline">Last received fixture. Headquarters awareness is unverified.</Notice>}
    <dl className="op-facts"><div><dt>Source state</dt><dd><Status status={item.status} /></dd></div><div><dt>Response owner</dt><dd>{item.owner}</dd></div><div><dt>Observed</dt><dd>{utcTime(item.observedAt)} UTC · 29 Sep</dd></div><div><dt>Received</dt><dd>{utcTime(item.receivedAt)} UTC · 29 Sep</dd></div></dl>
    <section><h3>Operational consequence</h3><p>{item.consequence}</p></section><section><h3>Recorded evidence</h3><p>{item.evidence}</p></section><section className="detail-next-step"><h3>Next action</h3><p>{item.nextStep}</p></section><section><h3>Related records</h3><ul className="related-records">{item.related.map(record => <li key={record}>{record}</li>)}</ul></section>
    {item.kind === 'cargo' && <Link className="op-button" to="/app/lookup/CG-047">Open cargo fixture<ArrowUpRight size={15} aria-hidden="true" /></Link>}
    {item.kind === 'operation' && <Link className="op-button" to={'/app/operations?inspect=' + item.id}>Open operation & dependencies<ArrowUpRight size={15} aria-hidden="true" /></Link>}
    {item.kind === 'incident' && <Link className="op-button" to={`/app/people/incidents/${item.id}`}>Open incident response<ArrowUpRight size={15} aria-hidden="true" /></Link>}
    <p className="detail-disclaimer"><Clock3 size={13} aria-hidden="true" />Snapshot evidence. Check the source record for current local response history and delivery state.</p>
  </div></aside>;
}
