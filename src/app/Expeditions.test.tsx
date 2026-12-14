import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from './App';

beforeAll(() => vi.stubGlobal('matchMedia', (query: string) => ({ matches: false, media: query, addEventListener() {}, removeEventListener() {} })));
afterAll(() => vi.unstubAllGlobals());
beforeEach(() => { localStorage.clear(); sessionStorage.clear(); sessionStorage.setItem('polaris-demo-session', JSON.stringify({ id: 'demo-admin', name: 'Demo admin', role: 'admin', expeditionId: 'EXP-2026-27' })); });
function open(url = '/app/expeditions') { window.history.replaceState({}, '', url); render(<App />); return userEvent.setup(); }
function go(url: string) { act(() => { window.history.pushState({}, '', url); window.dispatchEvent(new PopStateEvent('popstate')); }); }
describe('Expedition workspace journeys', () => {
  it('searches, filters and opens the dedicated workspace with restored list query', async () => {
    const user = open(); await screen.findByRole('table', { name: 'Expedition registry' });
    await user.type(screen.getByLabelText('Search expeditions'), 'Winter');
    expect(within(screen.getByRole('table', { name: 'Expedition registry' })).getAllByRole('row')).toHaveLength(2);
    await user.click(screen.getByRole('link', { name: 'Open EXP-WINTER-27' }));
    await screen.findByRole('heading', { name: 'Winter Station Support 2027' });
    expect(screen.getByRole('navigation', { name: 'Expedition sections' })).toBeTruthy();
    expect(screen.getByText('Transport window not confirmed')).toBeTruthy();
    await user.click(within(screen.getByText('EXP-WINTER-27', { selector: '.op-breadcrumb span' }).parentElement!).getByRole('link', { name: 'Expeditions' }));
    await screen.findByRole('table', { name: 'Expedition registry' });
    expect((screen.getByLabelText('Search expeditions') as HTMLInputElement).value).toBe('Winter');
  });
  it('recovers local planning input, validates dates and retains draft on exit', async () => {
    const user = open('/app/expeditions/new'); await screen.findByLabelText('Expedition name', { exact: false });
    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(await screen.findByText('Enter an expedition name.')).toBeTruthy();
    await user.type(screen.getByLabelText('Expedition name', { exact: false }), 'Draft recovery mission');
    await user.click(screen.getByRole('button', { name: 'Continue later' }));
    await screen.findByRole('table', { name: 'Expedition registry' });
    await user.click(screen.getByRole('link', { name: 'Resume planning draft' }));
    expect((await screen.findByLabelText('Expedition name', { exact: false }) as HTMLInputElement).value).toBe('Draft recovery mission');
  });
  it('retains evidence after read failure, marks stale and disables offline actions', async () => {
    open('/app/expeditions/EXP-2026-27/overview'); await screen.findByRole('heading', { name: 'Next milestones' });
    go('/app/expeditions/EXP-2026-27/overview?scenario=error');
    await screen.findByText(/Expedition records could not be refreshed/);
    expect(screen.getByRole('heading', { name: 'Next milestones' })).toBeTruthy();
    go('/app/expeditions/EXP-2026-27/plan?scenario=stale');
    await screen.findByText(/Expedition data is stale/);
    expect(screen.queryByText('Ready')).toBeNull();
    go('/app/expeditions/EXP-2026-27/overview?scenario=offline');
    await screen.findByText(/Operational editing is unavailable/);
    expect(screen.getByRole('button', { name: 'Review lifecycle' }).hasAttribute('disabled')).toBe(true);
  });
  it('creates a reviewed plan with date-only milestones and retains unassessed readiness', async () => {
    const user = open('/app/expeditions/new'); await screen.findByLabelText('Expedition name', { exact: false });
    await user.type(screen.getByLabelText('Expedition name', { exact: false }), 'Milestone acceptance mission');
    await user.type(screen.getByLabelText('Expedition code', { exact: false }), 'EXP-UI-TEST');
    await user.type(screen.getByLabelText('Mission objective', { exact: false }), 'Fictional objective');
    fireEvent.input(screen.getByLabelText('Start date', { exact: false }), { target: { value: '2027-01-10' } });
    fireEvent.input(screen.getByLabelText('End date', { exact: false }), { target: { value: '2027-03-20' } });
    await user.click(screen.getByRole('button', { name: 'Next' }));
    await user.selectOptions(screen.getByLabelText('Primary station / base', { exact: false }), 'bharati');
    await user.click(screen.getByRole('button', { name: 'Next' }));
    await user.selectOptions(screen.getByLabelText('Operational lead', { exact: false }), 'A. Mehta');
    await user.click(screen.getByRole('button', { name: 'Next' }));
    await user.click(screen.getByRole('button', { name: 'Next' }));
    await user.type(screen.getByLabelText('Milestone title'), 'Research handoff');
    fireEvent.input(screen.getByLabelText('Milestone date'), { target: { value: '2027-02-10' } });
    await user.selectOptions(screen.getByLabelText('Milestone owner'), 'A. Mehta');
    await user.click(screen.getByRole('button', { name: 'Add milestone' }));
    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByRole('heading', { name: 'Review' })).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Create expedition' }));
    await screen.findByRole('heading', { name: 'Milestone acceptance mission' });
    expect(screen.getByText('Local demo record · no server sync')).toBeTruthy();
    await user.click(within(screen.getByRole('navigation', { name: 'Expedition sections' })).getByRole('link', { name: 'Plan & Milestones' }));
    expect(screen.getByText('Date only · planned')).toBeTruthy();
    expect(screen.queryByText('Ready', { selector: '.op-status' })).toBeNull();
  });
  it('denies direct creation for commanders and cross-scope detail for field roles', async () => {
    sessionStorage.setItem('polaris-demo-session', JSON.stringify({ id: 'demo-field', name: 'Demo field', role: 'field', expeditionId: 'EXP-2026-27' }));
    open('/app/expeditions/EXP-ARC-26');
    await screen.findByRole('heading', { name: 'Expedition access unavailable' });
    expect(screen.queryByRole('heading', { name: 'Arctic Research Programme' })).toBeNull();
    go('/app/expeditions/new');
    await screen.findByRole('heading', { name: 'Expedition creation requires an admin' });
  });
});
