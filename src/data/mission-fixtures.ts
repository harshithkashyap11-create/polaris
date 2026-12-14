import type { DependencyEdge, DependencyNode, Mission, MissionOperation, MissionSnapshot, Schedule } from '../domain/missions';

export const missionSnapshotAt = '2026-09-29T06:40:00Z';
const expeditionId = 'EXP-2026-27';
const schedule = (start: string, finish: string, hours: number | null): Schedule => ({ plannedStart: start, plannedFinish: finish, durationHours: hours, calendar: hours === null ? 'unknown' : 'continuous_utc' });
const missions: Mission[] = [
  { id: 'MSN-402', name: 'Ice-core retrieval', objective: 'Recover a traceable climate record from the ice-core sampling programme.', expeditionId, locationId: 'bharati', owner: 'Mira Anand', teamId: 'alpha', milestoneIds: ['ML-SAMPLING'] },
  { id: 'MSN-403', name: 'Radar transect', objective: 'Complete an ice-thickness survey with inspected radar equipment.', expeditionId, locationId: 'bharati', owner: 'Oskar Lind', teamId: 'alpha', milestoneIds: ['ML-RADAR'] },
  { id: 'MSN-404', name: 'Field deployment', objective: 'Prepare Team Alpha for an authorized field departure.', expeditionId, locationId: 'bharati', owner: 'Aarav Mehta', teamId: 'alpha', milestoneIds: ['ML-FIELD'] },
  { id: 'MSN-405', name: 'Station continuity', objective: 'Maintain power, communications and custody evidence at both stations.', expeditionId, locationId: 'maitri', owner: 'Priya Sen', teamId: 'maitri-support', milestoneIds: ['ML-STATION'] },
  { id: 'MSN-406', name: 'Instrument observations', objective: 'Record an attributable station instrument comparison.', expeditionId, locationId: 'maitri', owner: 'Jonas Berg', teamId: 'delta', milestoneIds: [] },
  { id: 'MSN-ARC', name: 'Arctic observation handoff', objective: 'Prepare the next Himadri station observation handoff.', expeditionId: 'EXP-ARC-26', locationId: 'himadri', owner: 'Marit Olsen', teamId: 'arctic-research', milestoneIds: [] },
];
function operation(id: string, name: string, missionId: string, patch: Partial<MissionOperation> = {}): MissionOperation {
  const mission = missions.find(item => item.id === missionId)!;
  return { id, name, missionId, expeditionId: mission.expeditionId, locationId: mission.locationId, owner: mission.owner, ownerId: 'DEMO-P-005', teamId: mission.teamId, execution: 'not_started', priority: 'normal', plannedStart: '2026-09-30T09:00:00Z', plannedDue: '2026-10-01T09:00:00Z', actualStart: null, completedAt: null, progressEvidence: 'Execution has not started. Prerequisite review is required.', linkedNodeIds: [], milestoneIds: mission.milestoneIds, updatedAt: missionSnapshotAt, freshness: 'current', sync: 'fixture', version: 1, ...patch };
}
const operations: MissionOperation[] = [
  operation('OP-402', 'Sampling preparation', 'MSN-402', { priority: 'critical', plannedStart: '2026-09-30T13:00:00Z', plannedDue: '2026-09-30T19:00:00Z', linkedNodeIds: ['CG-047', 'AS-014', 'DEMO-P-005', 'alpha'] }),
  operation('OP-403', 'Field sampling', 'MSN-402', { priority: 'high', plannedStart: '2026-09-30T19:00:00Z', plannedDue: '2026-10-01T07:00:00Z', linkedNodeIds: ['AS-014', 'alpha'] }),
  operation('OP-401', 'Verify sensor cargo custody', 'MSN-402', { owner: 'Priya Sen', ownerId: 'DEMO-P-002', plannedStart: '2026-09-30T09:00:00Z', plannedDue: '2026-09-30T11:00:00Z', linkedNodeIds: ['CG-047'] }),
  operation('OP-404', 'Radar transect survey', 'MSN-403', { priority: 'high', linkedNodeIds: ['AS-024'] }),
  operation('OP-405', 'Authorize field departure', 'MSN-404', { owner: 'Aarav Mehta', ownerId: 'DEMO-P-001', priority: 'critical', plannedDue: '2026-09-29T12:00:00Z', linkedNodeIds: ['EXT-WEATHER', 'alpha'] }),
  operation('OP-406', 'Station instrument comparison', 'MSN-406', { ownerId: 'DEMO-P-006', linkedNodeIds: ['EXT-PROTOCOL'] }),
  operation('OP-407', 'Power system bench check', 'MSN-405', { locationId: 'bharati', owner: 'Oskar Lind', ownerId: 'DEMO-P-004', linkedNodeIds: ['AS-021'], plannedDue: '2026-09-29T14:00:00Z' }),
  operation('OP-408', 'Archive legacy sensor record', 'MSN-402', { linkedNodeIds: ['EXT-LEGACY'], priority: 'normal' }),
  operation('OP-409', 'Prepare sample storage', 'MSN-402', { execution: 'in_progress', actualStart: '2026-09-29T05:30:00Z', progressEvidence: 'Mira Anand recorded storage labels and a supervised temperature check.', linkedNodeIds: ['DEMO-P-005'], plannedDue: '2026-09-29T10:00:00Z' }),
  operation('OP-410', 'Communications setup', 'MSN-405', { execution: 'completed', owner: 'Rohan Iyer', ownerId: 'DEMO-P-014', completedAt: '2026-09-28T15:00:00Z', actualStart: '2026-09-28T13:00:00Z', progressEvidence: 'Rohan Iyer recorded a successful HF radio test on 28 Sep. Later inspection expiry does not reverse completion.', plannedStart: '2026-09-28T13:00:00Z', plannedDue: '2026-09-28T15:00:00Z', linkedNodeIds: ['AS-023'] }),
  operation('OP-411', 'Review field transport', 'MSN-404', { linkedNodeIds: ['AS-002'], priority: 'high' }),
  operation('OP-412', 'Satellite terminal handoff', 'MSN-405', { locationId: 'bharati', ownerId: 'DEMO-P-002', owner: 'Priya Sen', linkedNodeIds: ['CG-053', 'AS-030'], sync: 'pending' }),
  operation('OP-413', 'Radio availability review', 'MSN-405', { linkedNodeIds: ['AS-023'], sync: 'conflict' }),
  operation('OP-414', 'Shelter allocation review', 'MSN-404', { locationId: 'maitri', freshness: 'stale', linkedNodeIds: ['AS-025'] }),
  operation('OP-415', 'Expired protocol review', 'MSN-406', { ownerId: 'DEMO-P-006', linkedNodeIds: ['EXT-PROTOCOL'] }),
  operation('OP-ARC', 'Himadri observation handoff', 'MSN-ARC', { ownerId: 'DEMO-P-018', execution: 'planned', plannedStart: '2026-10-07T09:00:00Z', plannedDue: '2026-10-08T09:00:00Z' }),
];
function node(id: string, label: string, kind: DependencyNode['kind'], patch: Partial<DependencyNode> = {}): DependencyNode {
  return { id, label, kind, expeditionId, locationId: 'bharati', owner: 'Priya Sen', state: 'Recorded condition', updatedAt: missionSnapshotAt, freshness: 'current', source: 'Fictional mission prerequisite register', ...patch };
}
const nodes: DependencyNode[] = [
  node('CG-047', 'Ice-core sensor package', 'cargo', { state: 'Delayed arrival', href: '/app/lookup/CG-047', schedule: schedule('2026-09-30T09:00:00Z', '2026-09-30T09:00:00Z', 0), source: 'Demo cargo movement observation · no live vessel feed' }),
  node('CG-053', 'Satellite terminal cargo', 'cargo', { state: 'Arrived · awaiting receipt', href: '/app/lookup/CG-053' }),
  node('AS-014', 'Portable ice-core drill configuration', 'asset', { state: 'Required sensor unavailable', href: '/app/resources?section=Assets&item=AS-014', schedule: schedule('2026-09-30T09:00:00Z', '2026-09-30T13:00:00Z', 4), source: 'Demo sensor installation requirement; drill remains assigned in Resources' }),
  node('AS-024', 'Ice thickness radar array', 'asset', { state: 'Maintenance · inspection required', href: '/app/resources?section=Assets&item=AS-024' }),
  node('AS-021', 'Portable power system', 'asset', { state: 'Available · serviceable', href: '/app/resources?section=Assets&item=AS-021' }),
  node('AS-023', 'HF radio transceiver', 'asset', { state: 'Needs inspection', locationId: 'maitri', href: '/app/resources?section=Assets&item=AS-023' }),
  node('AS-025', 'Emergency field shelter', 'asset', { state: 'Previously allocated · stale evidence', locationId: 'maitri', freshness: 'stale', updatedAt: '2026-09-27T10:00:00Z', href: '/app/resources?section=Assets&item=AS-025' }),
  node('AS-002', 'Snowcat-02', 'asset', { state: 'Unavailable · transmission fault', href: '/app/resources?section=Assets&item=AS-002' }),
  node('AS-030', 'Satellite terminal', 'asset', { state: 'Receipt and serial inspection pending', href: '/app/resources?section=Assets&item=AS-030' }),
  node('ST-107', 'Extended field rations', 'resource', { state: '126 usable packs · 24 reserved', href: '/app/resources?section=Inventory&item=ST-107' }),
  node('DEMO-P-005', 'Mira Anand', 'personnel', { owner: 'Mira Anand', state: 'Assigned researcher · availability verified', href: '/app/people/personnel/DEMO-P-005' }),
  node('alpha', 'Team Alpha', 'team', { owner: 'Mira Anand', state: 'Assigned to ice-core observations', href: '/app/people/teams?team=alpha' }),
  node('EXT-WEATHER', 'Field weather observation', 'external', { owner: 'Aarav Mehta', state: 'Unknown · no observation supplied', updatedAt: null, freshness: 'unknown', source: 'Demo station observation log; observation and validity not supplied' }),
  node('EXT-PROTOCOL', 'Secondary comparison protocol', 'external', { owner: 'Jonas Berg', state: 'Protocol pending', source: 'Demo research protocol register', validUntil: '2026-10-02T09:00:00Z' }),
  node('EXT-LEGACY', 'Legacy sensor requirement', 'external', { state: 'Retired from current objective', source: 'Demo plan decision · legacy instrument removed' }),
  ...operations.map(item => node(item.id, item.name, 'operation', { expeditionId: item.expeditionId, locationId: item.locationId, owner: item.owner, state: item.execution, freshness: item.freshness, updatedAt: item.updatedAt, href: '/app/operations?inspect=' + item.id, schedule: schedule(item.plannedStart, item.plannedDue, item.id === 'OP-402' ? 6 : item.id === 'OP-403' ? 12 : item.id === 'OP-401' ? 2 : null) })),
  node('ML-SAMPLING', 'Sampling calibration milestone', 'milestone', { owner: 'Aarav Mehta', state: 'Affected by sensor delay', schedule: schedule('2026-10-01T09:00:00Z', '2026-10-01T09:00:00Z', 0), href: '/app/operations?section=Timeline&milestone=ML-SAMPLING' }),
  node('ML-RADAR', 'Radar survey milestone', 'milestone', { owner: 'Oskar Lind', state: 'Affected · resolution unknown', schedule: schedule('2026-10-02T09:00:00Z', '2026-10-02T09:00:00Z', 0), href: '/app/operations?section=Timeline&milestone=ML-RADAR' }),
  node('ML-FIELD', 'Field departure decision', 'milestone', { owner: 'Aarav Mehta', state: 'Observation required', schedule: schedule('2026-09-29T12:00:00Z', '2026-09-29T12:00:00Z', 0), href: '/app/operations?section=Timeline&milestone=ML-FIELD' }),
  node('ML-STATION', 'Station continuity review', 'milestone', { owner: 'Priya Sen', locationId: 'maitri', state: 'Planned review', schedule: schedule('2026-10-03T09:00:00Z', '2026-10-03T09:00:00Z', 0), href: '/app/operations?section=Timeline&milestone=ML-STATION' }),
  node('OBJ-CLIMATE', 'Traceable climate record objective', 'objective', { owner: 'Mira Anand', state: 'Sampling evidence required', schedule: schedule('2026-10-01T09:00:00Z', '2026-10-01T09:00:00Z', 0) }),
  node('ACT-ALPHA', 'Team Alpha sampling deployment', 'team_activity', { owner: 'Mira Anand', state: 'Deployment affected', schedule: schedule('2026-10-01T09:00:00Z', '2026-10-01T09:00:00Z', 0), href: '/app/people/teams?team=alpha' }),
];
function edge(id: string, from: string, to: string, condition: string, patch: Partial<DependencyEdge> = {}): DependencyEdge {
  return { id, from, to, condition, owner: 'Priya Sen', teamId: 'bharati-support', severity: 'warning', state: 'satisfied', evidence: 'Fictional recorded requirement; no real operational confirmation.', observedAt: missionSnapshotAt, source: 'Demo prerequisite register', freshness: 'current', expectedResolution: null, waivable: true, nonWaivableReason: null, waiver: null, sync: 'fixture', conflict: null, lagHours: 0, version: 1, ...patch };
}
const edges: DependencyEdge[] = [
  edge('DEP-01', 'CG-047', 'AS-014', 'Cargo must arrive before the sensor can be fitted to the assigned drill.', { state: 'not_satisfied', expectedResolution: '2026-10-01T09:00:00Z', severity: 'critical', waivable: false, nonWaivableReason: 'The required instrument cannot be replaced by an administrative waiver.', evidence: 'Demo delayed cargo window revised from 30 Sep to 01 Oct, 09:00 UTC. Four hours for installation; six for calibration; twelve for sampling.', source: 'Fictional cargo window · CG-047', observedAt: '2026-09-29T06:08:00Z' }),
  edge('DEP-02', 'AS-014', 'OP-402', 'Required sensor must be installed and verified before calibration.', { state: 'not_satisfied', expectedResolution: '2026-10-01T13:00:00Z', severity: 'critical', waivable: false, nonWaivableReason: 'Calibration requires the physical sensor.', evidence: 'Assigned drill is serviceable, but its required sensor configuration is unavailable until cargo arrival and installation.' }),
  edge('DEP-03', 'OP-402', 'OP-403', 'Sampling preparation must be completed with calibration evidence.', { owner: 'Mira Anand', teamId: 'alpha', expectedResolution: '2026-10-01T19:00:00Z' }),
  edge('DEP-04', 'OP-402', 'ML-SAMPLING', 'Calibration completion contributes to the sampling milestone.', { owner: 'Aarav Mehta', expectedResolution: '2026-10-01T19:00:00Z' }),
  edge('DEP-05', 'OP-403', 'ML-SAMPLING', 'Field sampling completion is required for milestone review.', { owner: 'Mira Anand', expectedResolution: '2026-10-02T07:00:00Z' }),
  edge('DEP-06', 'ML-SAMPLING', 'OBJ-CLIMATE', 'Reviewed sampling milestone supplies the climate record objective.'),
  edge('DEP-07', 'OBJ-CLIMATE', 'ACT-ALPHA', 'Team sampling deployment depends on objective evidence.'),
  edge('DEP-08', 'CG-047', 'OP-401', 'Sensor cargo must arrive before custody can be verified.', { state: 'not_satisfied', expectedResolution: '2026-10-01T09:00:00Z', evidence: 'Arrival window revised in demo source; custody remains unverified.' }),
  edge('DEP-09', 'AS-024', 'OP-404', 'Radar maintenance and inspection must be complete.', { state: 'not_satisfied', waivable: false, nonWaivableReason: 'Inspected equipment is a required physical prerequisite.', evidence: 'Maintenance in progress. Duration and resolution have not been supplied.' }),
  edge('DEP-10', 'OP-404', 'ML-RADAR', 'Radar transect must be completed before survey milestone review.'),
  edge('DEP-11', 'EXT-WEATHER', 'OP-405', 'Commander must record a valid field observation and departure decision.', { state: 'unknown', owner: 'Aarav Mehta', observedAt: null, freshness: 'unknown', waivable: false, nonWaivableReason: 'No observation or decision can be fabricated.', evidence: 'No weather observation, observation time or validity has been supplied. No forecast is inferred.' }),
  edge('DEP-12', 'OP-405', 'ML-FIELD', 'An explicit departure decision is required.'),
  edge('DEP-13', 'EXT-PROTOCOL', 'OP-406', 'Secondary comparison protocol must be recorded or explicitly waived.', { state: 'waived', owner: 'Jonas Berg', teamId: 'delta', evidence: 'Secondary comparison deferred in this fictional research scope.', waiver: { actor: 'Aarav Mehta', reason: 'Primary station comparison is sufficient for the demo review; secondary reference will follow.', scope: 'OP-406 · station comparison only', at: '2026-09-29T06:00:00Z', expiresAt: '2026-10-01T18:00:00Z', previousState: 'not_satisfied' } }),
  edge('DEP-14', 'AS-021', 'OP-407', 'Power system must be available and serviceable.', { evidence: 'Demo bench inspection verified serviceable condition at 06:38 UTC.', observedAt: '2026-09-29T06:38:00Z' }),
  edge('DEP-15', 'EXT-LEGACY', 'OP-408', 'Legacy sensor reference was required in the superseded plan.', { state: 'not_applicable', evidence: 'Requirement removed by a recorded plan decision. It is neither satisfied nor waived.' }),
  edge('DEP-16', 'DEMO-P-005', 'OP-409', 'Assigned researcher must confirm availability.', { owner: 'Mira Anand', teamId: 'alpha', evidence: 'Mira Anand confirmed availability in the fictional roster. No restricted personnel data is included.' }),
  edge('DEP-17', 'AS-023', 'OP-410', 'HF radio must hold a current inspection.', { state: 'not_satisfied', owner: 'Rohan Iyer', evidence: 'Inspection became due after recorded completion on 28 Sep. Execution history remains Completed.', freshness: 'stale', observedAt: '2026-09-28T16:00:00Z' }),
  edge('DEP-18', 'AS-002', 'OP-411', 'Snowcat transmission must be repaired and inspected.', { state: 'not_satisfied', waivable: false, nonWaivableReason: 'Unavailable transport cannot be made available through waiver.', evidence: 'Recorded transmission fault. No repair window is supplied.' }),
  edge('DEP-19', 'CG-053', 'OP-412', 'Cargo receipt evidence must be reviewed before terminal handoff.', { state: 'unknown', sync: 'pending', evidence: 'Local review note is pending. Receipt and serial inspection in Resources remain separate.', owner: 'Priya Sen' }),
  edge('DEP-20', 'AS-023', 'OP-413', 'Radio availability must be verified against both observations.', { state: 'unknown', sync: 'conflict', conflict: { local: 'satisfied', remote: 'not_satisfied' }, evidence: 'Simulated local availability conflicts with the retained inspection requirement. Conflict requires review.' }),
  edge('DEP-21', 'AS-025', 'OP-414', 'Shelter allocation must be current.', { state: 'satisfied', freshness: 'stale', observedAt: '2026-09-27T10:00:00Z', evidence: 'Last recorded allocation was satisfied. Stale evidence does not establish current readiness.' }),
  edge('DEP-22', 'EXT-PROTOCOL', 'OP-415', 'Comparison protocol must be recorded after waiver expiry.', { state: 'waived', waiver: { actor: 'Aarav Mehta', reason: 'Temporary comparison exception.', scope: 'OP-415 only', at: '2026-09-28T06:00:00Z', expiresAt: '2026-09-29T06:00:00Z', previousState: 'not_satisfied' }, evidence: 'Waiver expired at 06:00 UTC. Original unmet condition applies again.' }),
];
export const missionFixtures: MissionSnapshot = {
  capturedAt: missionSnapshotAt, missions, operations, nodes, edges,
  events: [
    { id: 'EV-M1', entityId: 'DEP-01', expeditionId, at: '2026-09-29T06:08:00Z', actor: 'Demo cargo source', title: 'Sensor arrival window revised', detail: 'Planned 30 Sep window retained. Expected arrival 01 Oct, 09:00 UTC; drill configuration, calibration, sampling and Team Alpha are affected.', local: false },
    { id: 'EV-M2', entityId: 'OP-410', expeditionId, at: '2026-09-28T15:00:00Z', actor: 'Rohan Iyer', title: 'Communications setup completed', detail: 'HF radio test evidence recorded. Later inspection expiry leaves completion intact.', local: false },
    { id: 'EV-M3', entityId: 'DEP-13', expeditionId, at: '2026-09-29T06:00:00Z', actor: 'Aarav Mehta', title: 'Secondary comparison waived', detail: 'Research-only exception recorded with reason, scope and expiry. The prerequisite remains Waived.', local: false },
    { id: 'EV-M4', entityId: 'DEP-20', expeditionId, at: '2026-09-29T06:20:00Z', actor: 'Demo concurrent edit', title: 'Radio availability conflict simulated', detail: 'Local Satisfied and retained Not satisfied observations require review. Readiness remains Unknown.', local: false },
  ],
};
