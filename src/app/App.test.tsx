import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from './App';

beforeAll(() => {
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: false, media: query, addEventListener() {}, removeEventListener() {} }));
});
afterAll(() => vi.unstubAllGlobals());

async function enterCommander() {
  const user = userEvent.setup();
  window.history.replaceState({}, '', '/login');
  render(<App />);
  await user.click(screen.getByRole('button', { name: 'Continue' }));
  await screen.findByRole('table', { name: 'Operational attention queue' });
  return user;
}
function navigate(url: string) {
  act(() => { window.history.pushState({}, '', url); window.dispatchEvent(new PopStateEvent('popstate')); });
}
describe('POLARIS foundation journeys', () => {
  beforeEach(() => { sessionStorage.clear(); window.history.replaceState({}, '', '/'); });
  it('enters through the reference-style landing and inspects cargo evidence', async () => {
    const user = userEvent.setup(); render(<App />);
    await user.click(screen.getByRole('link', { name: 'Get Started' }));
    expect(screen.getAllByRole('radio')).toHaveLength(6);
    await user.click(screen.getByRole('button', { name: 'Continue' }));
    await screen.findByRole('table', { name: 'Operational attention queue' });
    await user.click(screen.getByRole('button', { name: 'Inspect cargo: CG-047' }));
    const detail = screen.getByRole('complementary', { name: 'Selected issue detail' });
    expect(within(detail).getByText(/Instrument delivery is blocking calibration/)).toBeTruthy();
    await user.click(within(detail).getByRole('link', { name: 'Open cargo fixture' }));
    expect(await screen.findByRole('heading', { name: 'Ice-core sensor package' })).toBeTruthy();
  });
  it('filters and clears the attention queue without fabricating an empty mission', async () => {
    const user = await enterCommander();
    await user.selectOptions(screen.getByLabelText('Filter by priority'), 'critical');
    const table = screen.getByRole('table', { name: 'Operational attention queue' });
    expect(within(table).getAllByRole('row')).toHaveLength(3);
    await user.type(screen.getByLabelText('Filter attention queue'), 'nothing matches');
    expect(screen.getByText('No issues match these filters')).toBeTruthy();
    expect(screen.getByText('Snowcat-02 immobilized in the field')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(screen.getByRole('table', { name: 'Operational attention queue' })).toBeTruthy();
  });
  it('keeps critical incidents visible outside a location filter and restores selection focus', async () => {
    const user = await enterCommander();
    await user.selectOptions(screen.getByLabelText('Location scope'), 'maitri');
    const table = screen.getByRole('table', { name: 'Operational attention queue' });
    expect(within(table).queryByText('Snowcat-02 immobilized in the field')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Open response' }));
    expect(screen.getByText('Viewing this record outside your current filter.')).toBeTruthy();
    expect((screen.getByLabelText('Location scope') as HTMLSelectElement).value).toBe('maitri');
    await user.click(screen.getByRole('button', { name: 'Close issue detail' }));
    expect(screen.queryByRole('complementary', { name: 'Selected issue detail' })).toBeNull();
    await vi.waitFor(() => expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Open response' })));
  });
  it('supports keyboard tabs, collapsed navigation and permission-aware workspace search', async () => {
    const user = await enterCommander();
    await user.click(screen.getByRole('button', { name: 'Collapse sidebar' }));
    expect(screen.getByRole('link', { name: 'Overview' })).toBeTruthy();
    await user.click(screen.getByRole('tab', { name: 'Overview' }));
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: /Attention queue/ }).getAttribute('aria-selected')).toBe('true');
    expect(within(screen.getByRole('table', { name: 'Operational attention queue' })).getAllByRole('row')).toHaveLength(11);
    await user.keyboard('{Control>}k{/Control}');
    const dialog = screen.getByRole('dialog', { name: 'Search workspace' });
    expect(document.activeElement).toBe(within(dialog).getByLabelText('Search destinations and records'));
    await user.type(within(dialog).getByLabelText('Search destinations and records'), 'CG-047');
    await user.click(within(dialog).getByRole('button', { name: /CG-047/ }));
    expect(screen.getByRole('complementary', { name: 'Selected issue detail' })).toBeTruthy();
  });
  it('retains prior evidence on read error and exposes offline and partial coverage', async () => {
    await enterCommander();
    navigate('/app/command?scenario=error');
    await screen.findByText(/could not be refreshed/);
    expect(screen.getByRole('table', { name: 'Operational attention queue' })).toBeTruthy();
    navigate('/app/command?scenario=offline');
    await screen.findByText(/Showing the last received fixture/);
    expect(screen.getByRole('button', { name: 'Refresh command snapshot' }).hasAttribute('disabled')).toBe(true);
    navigate('/app/command?scenario=partial');
    await screen.findByText(/2 of 3 locations available/);
    await screen.findByText('2 LOCATIONS');
    expect(within(screen.getByRole('table', { name: 'Location readiness' })).queryByText('Himadri')).toBeNull();
  });
  it('renders loading, denied and empty states without false healthy counts', async () => {
    await enterCommander();
    navigate('/app/command?scenario=loading');
    expect(screen.getByText('Loading command snapshot')).toBeTruthy();
    expect(screen.queryByRole('table')).toBeNull();
    navigate('/app/command?scenario=denied');
    expect(screen.getByRole('heading', { name: 'Access unavailable' })).toBeTruthy();
    expect(screen.queryByText('Snowcat-02 immobilized in the field')).toBeNull();
    navigate('/app/command?scenario=empty');
    await screen.findByText('No operational records');
    expect(screen.queryByText('Personnel accountability')).toBeNull();
  });
  it('keeps command and administration access outside the logistics role', async () => {
    const user = userEvent.setup(); window.history.replaceState({}, '', '/login'); render(<App />);
    await user.click(screen.getByRole('radio', { name: /Logistics Officer/ }));
    await user.click(screen.getByRole('button', { name: 'Continue' }));
    expect(await screen.findByRole('heading', { name: 'Expedition workspace' })).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Administration' })).toBeNull();
    navigate('/app/command');
    expect(await screen.findByText('This view is outside your demo role')).toBeTruthy();
  });
  it('returns to sunset on exit and removes the demo session', async () => {
    const user = await enterCommander();
    await user.click(screen.getByRole('button', { name: 'Open profile and session' }));
    await user.click(screen.getByRole('button', { name: 'Exit demo' }));
    expect(await screen.findByRole('heading', { name: /Every mission begins/ })).toBeTruthy();
    expect(sessionStorage.getItem('polaris-demo-session')).toBeNull();
    expect(window.location.search).toBe('?sun=set');
  });
});
