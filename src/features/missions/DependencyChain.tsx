import { ArrowDown, ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router';
import type { ImpactPath, ImpactResult, MissionSnapshot } from '../../domain/missions';
import { nodeKindLabels, verificationLabels } from '../../domain/missions';
import { calculateImpact, effectiveVerification } from '../../domain/dependencies';
import { operationalDate } from '../../domain/expeditions';
import { DataState, Notice } from '../../shared/operational-ui';

export function DependencyChain({ path, snapshot }: { path: ImpactPath; snapshot: MissionSnapshot }) {
  return <ol className="mission-chain" aria-label="Complete impact path">{path.nodeIds.map((id, index) => {
    const node = snapshot.nodes.find(item => item.id === id)!;
    const edge = snapshot.edges.find(item => item.id === path.edgeIds[index - 1]);
    return <li key={id}>{edge && <div className="mission-chain-rule"><ArrowDown size={15} aria-hidden="true" /><span>{edge.condition}<small>{edge.id} · {verificationLabels[effectiveVerification(edge, snapshot)]} · Owner: {edge.owner}</small></span></div>}<div className="mission-chain-node"><span>{nodeKindLabels[node.kind]} · {node.id}</span>{node.href ? <Link to={node.href}>{node.label}<ArrowUpRight size={13} aria-hidden="true" /></Link> : <strong>{node.label}</strong>}<small>{node.state} · {node.freshness === 'current' ? 'Current fixture evidence' : node.freshness + ' evidence'} · {node.updatedAt ? operationalDate(node.updatedAt, true) : 'Observation time unknown'}</small></div></li>;
  })}</ol>;
}
function inspectImpact(snapshot: MissionSnapshot, sourceId: string): { impact?: ImpactResult; error?: string } {
  try { return { impact: calculateImpact(snapshot, sourceId) }; }
  catch (cause) { return { error: cause instanceof Error ? cause.message : 'The graph could not be evaluated. Prerequisite evidence remains available.' }; }
}
export function ImpactPanel({ sourceId, snapshot }: { sourceId: string; snapshot: MissionSnapshot }) {
    const result = inspectImpact(snapshot, sourceId);
    if (!result.impact) return <DataState state="error" title="Impact calculation unavailable" description={result.error} />;
    const impact = result.impact;
    if (!impact.affected.length) return <DataState state="empty" title="No dependent work recorded" description="No downstream rule links this prerequisite to further work in the demo graph." />;
    const summaries = impact.affected.filter(item => ['milestone', 'objective', 'team_activity'].includes(item.node.kind));
    const terminal = impact.affected.filter(item => !snapshot.edges.some(edge => edge.from === item.node.id));
    const longest = terminal.flatMap(item => item.paths).sort((a, b) => b.nodeIds.length - a.nodeIds.length || a.edgeIds.join(':').localeCompare(b.edgeIds.join(':')))[0];
    return <div className="mission-impact"><p>{impact.source.label} affects <strong>{impact.affected.length} distinct downstream records</strong>. Shared records appear once; each contributing rule path is retained.</p>
      {summaries.length > 0 && <section aria-label="Shared consequence summary"><h3>Downstream consequences</h3><ul className="mission-consequences">{summaries.map(item => <li key={item.node.id}><strong>{item.node.label}</strong><small>{item.paths.length} contributing path{item.paths.length === 1 ? '' : 's'}</small><dl className="mission-date-pair"><div><dt>Planned baseline</dt><dd>{item.plannedDate ? operationalDate(item.plannedDate, true) : 'Not supplied'}</dd></div><div><dt>Impacted estimate</dt><dd>{item.impactedDate ? operationalDate(item.impactedDate, true) : 'Resolution date unknown'}</dd></div></dl><p>{item.reason}</p><details><summary>Inspect contributing paths for {item.node.label}</summary>{item.paths.map(path => <div key={path.edgeIds.join(':')}><DependencyChain path={path} snapshot={snapshot} /><p>{path.impactedDate ? 'Estimated finish: ' + operationalDate(path.impactedDate, true) : 'Resolution date unknown'} · {path.reason}</p></div>)}</details></li>)}</ul></section>}
      {longest && <section><h3>Complete impact path</h3><DependencyChain path={longest} snapshot={snapshot} /><p className="mission-muted">{longest.reason}</p></section>}
      <details><summary>All affected work ({impact.affected.length})</summary><ul className="mission-related-list">{impact.affected.map(item => <li key={item.node.id}>{item.node.href ? <Link to={item.node.href}>{item.node.label}</Link> : item.node.label}<small>{nodeKindLabels[item.node.kind]} · {item.paths.length} path(s) · {item.impactedDate ? operationalDate(item.impactedDate, true) : 'Resolution date unknown'}</small></li>)}</ul></details>
      <Notice status="informational">Source-specific impact estimate. The Timeline assesses all blockers together. No plan, assignment or external decision is changed.</Notice>
    </div>;
}
