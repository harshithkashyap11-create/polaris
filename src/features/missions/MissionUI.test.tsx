import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { missionFixtures } from '../../data/mission-fixtures';
import { calculateImpact } from '../../domain/dependencies';
import { DependencyChain, ImpactPanel } from './DependencyChain';
import { OperationStates, VerificationStatus } from './MissionUI';
import { MissionTimeline } from './MissionTables';

describe('Mission operational state presentation', () => {
  it('renders all five verification states as separate labels with non-success waiver semantics', () => {
    const { container } = render(<><VerificationStatus state="not_satisfied" /><VerificationStatus state="satisfied" /><VerificationStatus state="unknown" /><VerificationStatus state="waived" /><VerificationStatus state="not_applicable" /></>);
    for (const label of ['Not satisfied', 'Satisfied', 'Unknown', 'Waived', 'No longer applicable']) expect(screen.getByText(label)).toBeTruthy();
    expect(screen.getByText('Waived').className).toContain('pending');
    expect(container.querySelectorAll('svg[aria-hidden="true"]')).toHaveLength(5);
  });
  it('renders Completed execution beside a later Blocked readiness', () => {
    render(<OperationStates operation={missionFixtures.operations.find(item => item.id === 'OP-410')!} snapshot={missionFixtures} />);
    expect(screen.getByText('Execution')).toBeTruthy(); expect(screen.getByText('Completed')).toBeTruthy();
    expect(screen.getByText('Readiness')).toBeTruthy(); expect(screen.getByText('Blocked')).toBeTruthy();
  });
  it('renders the complete chain with source rules and owning-module links', () => {
    const path = calculateImpact(missionFixtures, 'CG-047').affected.find(item => item.node.id === 'ACT-ALPHA')!.paths[0]!;
    render(<MemoryRouter><DependencyChain path={path} snapshot={missionFixtures} /></MemoryRouter>);
    expect(screen.getByRole('list', { name: 'Complete impact path' }).children).toHaveLength(7);
    expect(screen.getByRole('link', { name: /Ice-core sensor package/ }).getAttribute('href')).toBe('/app/lookup/CG-047');
    expect(screen.getByRole('link', { name: /Portable ice-core drill configuration/ }).getAttribute('href')).toContain('item=AS-014');
    expect(screen.getByText(/DEP-02 · Not satisfied/)).toBeTruthy();
  });
  it('keeps baseline and impacted dates distinct in the temporal list', () => {
    render(<MemoryRouter><MissionTimeline snapshot={missionFixtures} milestoneIds={['ML-SAMPLING']} milestoneId="" inspect={() => {}} /></MemoryRouter>);
    expect(screen.getByText('Planned baseline')).toBeTruthy(); expect(screen.getByText('Impacted estimate')).toBeTruthy();
    expect(screen.getByText('01 Oct 2026, 09:00 UTC')).toBeTruthy(); expect(screen.getByText('02 Oct 2026, 07:00 UTC')).toBeTruthy();
    expect(screen.getByText('22 hours after baseline')).toBeTruthy();
  });
  it('localizes impact calculation failure without removing prerequisite evidence', () => {
    const snapshot = structuredClone(missionFixtures); snapshot.edges[0]!.to = 'missing';
    render(<MemoryRouter><ImpactPanel snapshot={snapshot} sourceId="CG-047" /></MemoryRouter>);
    expect(screen.getByRole('alert')).toBeTruthy(); expect(screen.getByText('Impact calculation unavailable')).toBeTruthy();
  });
});
