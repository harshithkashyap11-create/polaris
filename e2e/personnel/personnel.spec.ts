import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mkdir } from 'node:fs/promises';

const storeKey = 'polaris-personnel-demo-v1';
test.beforeAll(async () => { await mkdir('.impeccable/review/personnel', { recursive: true }); });
async function enter(page: Page, path = '/app/people/personnel', role = 'admin') {
  await page.goto('/login');
  await page.evaluate(role => { sessionStorage.setItem('polaris-demo-session', JSON.stringify({ id: 'demo-' + role, name: 'Demo operator', role, expeditionId: 'EXP-2026-27' })); }, role);
  await page.goto(path);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
}
async function openPerson(page: Page, name: string) {
  await page.getByRole('button', { name, exact: true }).click();
  const drawer = page.getByRole('dialog', { name, exact: true });
  await expect(drawer).toBeVisible();
  await expect(drawer.getByText('Current accountability', { exact: true })).toBeVisible();
  return drawer;
}
async function recordLeena(page: Page, note = 'Operational observation from browser test') {
  await page.getByRole('row').filter({ hasText: 'Leena Das' }).getByRole('button', { name: 'Record check-in', exact: true }).click();
  const form = page.getByRole('dialog', { name: 'Record check-in', exact: true });
  await form.getByLabel('Note (optional)').fill(note);
  await form.getByRole('button', { name: 'Review check-in', exact: true }).click();
  await expect(form.getByText('Confirm identity and observation')).toBeVisible();
  await expect(form.getByRole('heading', { name: 'Confirm identity and observation' })).toBeFocused();
  await form.getByRole('button', { name: 'Save check-in locally', exact: true }).click();
  return form;
}

test('A · browse, search, scope, role, check-in filters, sort, drawer, clear and pagination', async ({ page }) => {
  await enter(page);
  await expect(page.getByRole('table', { name: 'Personnel registry', exact: true })).toBeVisible();
  await page.getByLabel('Search personnel', { exact: true }).fill('Rutherford');
  await expect(page.getByRole('button', { name: 'Amelia Catherine Rutherford-Williams', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Jonas Berg', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Clear filters', exact: true }).click();
  await page.getByRole('combobox', { name: 'Expedition scope', exact: true }).selectOption('EXP-2026-27');
  await page.getByLabel('Filter roles', { exact: true }).selectOption('instruments');
  await page.getByLabel('Filter check-in states', { exact: true }).selectOption('overdue');
  await expect(page.getByRole('button', { name: 'Jonas Berg', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Person / operational role', exact: true }).click();
  await expect(page).toHaveURL(/sort=name/);
  await expect(page.getByRole('columnheader', { name: 'Person / operational role' })).toHaveAttribute('aria-sort', 'ascending');
  const drawer = await openPerson(page, 'Jonas Berg');
  await expect(drawer).toContainText('40 min overdue at snapshot');
  await page.keyboard.press('Escape'); await expect(drawer).toHaveCount(0);
  await page.getByRole('button', { name: 'Clear filters', exact: true }).click();
  await page.getByRole('combobox', { name: 'Expedition scope', exact: true }).selectOption('all');
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(page.getByText('Page 2 of 3', { exact: true })).toBeVisible();
});
test('B · detail separates assignment, team, role, observation, history and expedition', async ({ page }) => {
  await enter(page, '/app/people/personnel?q=Jonas');
  const drawer = await openPerson(page, 'Jonas Berg');
  await expect(drawer).toContainText('Atmospheric Instruments & Telemetry Specialist');
  await expect(drawer).toContainText('Assigned station / base');
  await expect(drawer).toContainText('Last check-in location');
  await drawer.locator('summary').filter({ hasText: 'Check-in history' }).click();
  await expect(drawer.getByRole('table', { name: 'Recent person check-ins' })).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: '.impeccable/review/personnel/detail-1440.png' });
  await drawer.locator('summary').filter({ hasText: 'Assignment history' }).click();
  await expect(drawer).toContainText('Current assignment');
  await drawer.getByRole('link', { name: 'Antarctic Expedition 2026–27', exact: true }).click();
  await expect(page).toHaveURL(/\/app\/expeditions\/EXP-2026-27/);
  await expect(page.getByRole('heading', { name: 'Antarctic Expedition 2026–27', exact: true })).toBeVisible();
});
test('C · review assignment, update team and role, preserve history and audit', async ({ page }) => {
  await enter(page, '/app/people/personnel?q=Leena');
  const drawer = await openPerson(page, 'Leena Das');
  await drawer.getByRole('button', { name: 'Change assignment', exact: true }).click();
  const form = page.getByRole('dialog', { name: 'Change assignment', exact: true });
  await form.getByLabel('Team', { exact: true }).selectOption('maitri-support');
  await form.getByLabel('Operational role', { exact: true }).selectOption('communications');
  await form.getByLabel('Reason for change', { exact: true }).fill('Station communications handoff');
  await form.getByRole('button', { name: 'Review assignment', exact: true }).click();
  await expect(form).toContainText('Current assignment'); await expect(form).toContainText('New assignment');
  await expect(form.getByRole('heading', { name: 'Review assignment change' })).toBeFocused();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: '.impeccable/review/personnel/assignment-review-1440.png' });
  await form.getByRole('button', { name: 'Confirm assignment', exact: true }).click();
  await expect(form).toHaveCount(0); await expect(drawer).toContainText('Maitri station team');
  await expect(drawer).toContainText('Communications Officer'); await expect(drawer).toContainText('No reporting schedule is supplied');
  await drawer.locator('summary').filter({ hasText: 'Assignment history' }).click();
  await expect(drawer).toContainText('Station communications handoff');
  await drawer.locator('summary').filter({ hasText: 'Recent activity' }).click();
  await expect(drawer).toContainText('Assignment changed locally');
});
test('D + H · record check-in, timestamp, pending delivery, history and duplicate suppression', async ({ page }) => {
  await enter(page, '/app/people/check-ins/expected');
  const form = await recordLeena(page);
  await expect(form.getByText('Recorded locally', { exact: true })).toBeVisible();
  await expect(form.getByText('Not delivered', { exact: true })).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: '.impeccable/review/personnel/check-in-result-1440.png' });
  await form.getByRole('button', { name: 'Close recording' }).click();
  const row = page.getByRole('row').filter({ hasText: 'Leena Das' });
  await expect(row).toContainText('Expected'); await expect(row).toContainText('Recorded locally · pending sync');
  await row.getByRole('button', { name: 'Review check-in', exact: true }).click();
  const duplicate = page.getByRole('dialog', { name: 'Record check-in', exact: true });
  await duplicate.getByRole('button', { name: 'Review check-in', exact: true }).click();
  await duplicate.getByRole('button', { name: 'Save check-in locally', exact: true }).click();
  await expect(duplicate).toContainText('Already checked in for this window');
  expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)!).reports.filter((r: { personId: string }) => r.personId === 'DEMO-P-003').length, storeKey)).toBe(1);
  await duplicate.getByRole('button', { name: 'Close recording' }).click();
  await page.getByRole('link', { name: 'History', exact: true }).click();
  await page.getByLabel('Search history', { exact: true }).fill('Leena');
  await expect(page.getByRole('table', { name: 'Check-in history', exact: true })).toContainText('Pending sync');
});
test('E + F · overdue and missed remain distinct accountability exceptions', async ({ page }) => {
  await enter(page, '/app/people/check-ins/overdue');
  const table = page.getByRole('table', { name: 'Check-in accountability', exact: true });
  await expect(table).toContainText('40 min overdue at snapshot'); await expect(table).toContainText('Team Delta'); await expect(table).toContainText('06:00 UTC');
  const drawer = await openPerson(page, 'Jonas Berg'); await expect(drawer).toContainText('Demo Maitri coordinator');
  await page.keyboard.press('Escape');
  await page.getByRole('link', { name: 'Missed', exact: true }).click();
  await expect(page.getByText(/It is not an emergency or a missing-person declaration/)).toBeVisible();
  await expect(table).toContainText('70 min past expected · window closed'); await expect(table).not.toContainText('Emergency');
});
test('G · real offline capture survives reload with the same operation and no fabricated receipt', async ({ page, context }) => {
  await enter(page, '/app/people/check-ins/expected');
  await expect(page.getByRole('table', { name: 'Check-in accountability' })).toBeVisible();
  // Preload the shared form bundle by opening and closing the expected-person form.
  await page.getByRole('row').filter({ hasText: 'Leena Das' }).getByRole('button', { name: 'Record check-in', exact: true }).click();
  await page.getByRole('dialog', { name: 'Record check-in' }).getByRole('button', { name: 'Cancel', exact: true }).click();
  await context.setOffline(true);
  await expect(page.getByText(/Offline · Retained fictional roster/)).toBeVisible();
  const form = await recordLeena(page, 'Offline field observation');
  await expect(form).toContainText('Recorded locally'); await expect(form).toContainText('Not delivered');
  const before = await page.evaluate(key => JSON.parse(localStorage.getItem(key)!).reports.find((r: { personId: string }) => r.personId === 'DEMO-P-003'), storeKey);
  await context.setOffline(false); await page.reload();
  await expect(page.getByRole('row').filter({ hasText: 'Leena Das' })).toContainText('Pending sync');
  const after = await page.evaluate(key => JSON.parse(localStorage.getItem(key)!).reports.find((r: { personId: string }) => r.personId === 'DEMO-P-003'), storeKey);
  expect(after.operationId).toBe(before.operationId); expect(after.receivedAt).toBeNull();
  await page.getByRole('link', { name: 'Pending sync', exact: true }).click();
  await expect(page.getByRole('table', { name: 'Check-in accountability' })).toContainText('Leena Das');
});
test('save failure preserves observation input; unreadable storage never becomes empty or success', async ({ page }) => {
  await enter(page, '/app/people/check-ins/expected');
  await page.getByRole('row').filter({ hasText: 'Leena Das' }).getByRole('button', { name: 'Record check-in', exact: true }).click();
  const form = page.getByRole('dialog', { name: 'Record check-in', exact: true });
  await form.getByLabel('Note (optional)').fill('Preserve this observation');
  await form.getByRole('button', { name: 'Review check-in', exact: true }).click();
  await page.evaluate(key => { const original = Storage.prototype.setItem; Storage.prototype.setItem = function(k, value) { if (k === key) throw new DOMException('Quota exceeded', 'QuotaExceededError'); original.call(this, k, value); }; }, storeKey);
  await form.getByRole('button', { name: 'Save check-in locally', exact: true }).click();
  await expect(form.getByRole('alert')).toContainText('Not saved');
  await form.getByRole('button', { name: 'Back to observation' }).click(); await expect(form.getByLabel('Note (optional)')).toHaveValue('Preserve this observation');
  await page.reload(); await page.evaluate(key => localStorage.setItem(key, '{bad'), storeKey); await page.reload();
  await expect(page.getByRole('heading', { name: 'Could not load check-in board' })).toBeVisible();
  await expect(page.getByText(/Stored reports have not been overwritten/)).toBeVisible();
});
test('permissions limit self reports, assignments and cross-expedition records', async ({ page }) => {
  await enter(page, '/app/people/check-ins/overdue', 'field');
  await expect(page.getByRole('table', { name: 'Check-in accountability' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Record check-in', exact: true })).toHaveCount(1);
  const drawer = await openPerson(page, 'Jonas Berg');
  await expect(drawer.getByRole('button', { name: 'Change assignment', exact: true })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await page.goto('/app/people/personnel/DEMO-P-018');
  await expect(page.getByRole('heading', { name: 'Personnel record unavailable' })).toBeVisible();
  await enter(page, '/app/people/personnel?q=Leena', 'medical');
  const medicalDrawer = await openPerson(page, 'Leena Das');
  await expect(medicalDrawer.getByRole('button', { name: 'Record check-in', exact: true })).toBeVisible();
  await expect(medicalDrawer.getByRole('button', { name: 'Change assignment', exact: true })).toHaveCount(0);
  await expect(medicalDrawer).not.toContainText('Emergency contact');
});
test('loading, empty, read error, denied, stale and partial states', async ({ page }) => {
  await enter(page, '/app/people/personnel?scenario=loading');
  await expect(page.getByRole('heading', { name: 'Loading personnel registry', exact: true })).toBeVisible();
  await page.goto('/app/people/personnel?scenario=empty'); await expect(page.getByRole('heading', { name: 'No personnel in this scope' })).toBeVisible();
  await page.goto('/app/people/personnel?scenario=error'); await expect(page.getByRole('heading', { name: 'Could not load personnel registry' })).toBeVisible();
  await page.getByRole('button', { name: 'Try again', exact: true }).click(); await expect(page.getByRole('table', { name: 'Personnel registry' })).toBeVisible();
  await page.goto('/app/people/personnel?scenario=denied'); await expect(page.getByRole('heading', { name: 'Personnel access unavailable' })).toBeVisible(); await expect(page.getByRole('table')).toHaveCount(0);
  await page.goto('/app/people/personnel?scenario=stale'); await expect(page.getByText(/Personnel and accountability data are stale/)).toBeVisible();
  await page.goto('/app/people/check-ins?scenario=partial'); await expect(page.getByText(/Maitri accountability coverage is unverified/)).toBeVisible();
});
test('J · keyboard search, filter, person drawer, form, focus containment and Escape', async ({ page }) => {
  await enter(page);
  const search = page.getByLabel('Search personnel', { exact: true }); await search.focus(); await page.keyboard.type('Leena');
  await expect(page.getByRole('button', { name: 'Leena Das', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Leena Das', exact: true }).focus(); await page.keyboard.press('Enter');
  const drawer = page.getByRole('dialog', { name: 'Leena Das', exact: true }); await expect(drawer).toBeVisible();
  await drawer.getByRole('button', { name: 'Record check-in', exact: true }).focus(); await page.keyboard.press('Enter');
  const form = page.getByRole('dialog', { name: 'Record check-in', exact: true }); await expect(form).toBeVisible();
  for (let i = 0; i < 10; i++) { await page.keyboard.press('Tab'); expect(await form.evaluate(element => element.contains(document.activeElement))).toBe(true); }
  await form.getByLabel('Observation location', { exact: true }).focus(); await page.keyboard.press('Home'); await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Escape'); await expect(form).toHaveCount(0); await expect(drawer).toBeVisible();
  await page.keyboard.press('Escape'); await expect(drawer).toHaveCount(0);
});
test('baseline accessibility for registry, drawer, check-in form, teams and board', async ({ page }) => {
  await enter(page);
  await expect(page.getByRole('table', { name: 'Personnel registry' })).toBeVisible();
  expect((await new AxeBuilder({ page }).include('.people-workspace').withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations).toEqual([]);
  await page.getByLabel('Search personnel', { exact: true }).fill('Leena'); const drawer = await openPerson(page, 'Leena Das');
  expect((await new AxeBuilder({ page }).include('[role="dialog"]').withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations).toEqual([]);
  await drawer.getByRole('button', { name: 'Record check-in', exact: true }).click();
  expect((await new AxeBuilder({ page }).include('[role="dialog"]').withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations).toEqual([]);
  await page.goto('/app/people/teams'); await expect(page.getByRole('table', { name: 'Personnel teams' })).toBeVisible();
  expect((await new AxeBuilder({ page }).include('.people-workspace').withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations).toEqual([]);
  await page.goto('/app/people/check-ins'); await expect(page.getByRole('table', { name: 'Check-in accountability' })).toBeVisible();
  expect((await new AxeBuilder({ page }).include('.people-workspace').withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations).toEqual([]);
});
for (const [width, height] of [[1366, 768], [1440, 900], [1920, 1080], [390, 844]]) {
  test(`I · ${width}×${height} registry, board, drawer and overflow`, async ({ page }) => {
    await page.setViewportSize({ width, height }); await enter(page);
    await expect(page.getByRole('table', { name: 'Personnel registry' })).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    if (width === 390) {
      const sort = page.getByRole('button', { name: 'Person / operational role', exact: true });
      await sort.focus();
      const box = await sort.boundingBox();
      expect(box!.height).toBeGreaterThanOrEqual(44); expect(box!.y).toBeGreaterThanOrEqual(0);
      await page.keyboard.press('Enter'); await expect(page).toHaveURL(/sort=name/);
    }
    const drawer = await openPerson(page, 'Amelia Catherine Rutherford-Williams');
    expect((await drawer.boundingBox())!.width).toBeLessThanOrEqual(width);
    await page.keyboard.press('Escape');
    await page.goto('/app/people/check-ins/overdue'); await expect(page.getByRole('table', { name: 'Check-in accountability' })).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    if (width === 390) expect(await page.locator('.people-check-in-table').evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
    if (width === 390) {
      const sort = page.getByRole('button', { name: 'Check-in state', exact: true });
      await sort.focus();
      expect((await sort.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      await page.keyboard.press('Enter'); await expect(page).toHaveURL(/sort=attention/);
      await expect(page.getByRole('table', { name: 'Check-in accountability' })).toBeVisible();
    }
    await mkdir('.impeccable/review/personnel', { recursive: true });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: `.impeccable/review/personnel/check-ins-${width}.png`, fullPage: true });
    await page.goto('/app/people/personnel'); await expect(page.getByRole('table', { name: 'Personnel registry' })).toBeVisible();
    await page.screenshot({ path: `.impeccable/review/personnel/registry-${width}.png`, fullPage: true });
  });
}
test('team roster, activity and existing operational routes remain reachable', async ({ page }) => {
  await enter(page, '/app/people/teams');
  await page.getByRole('button', { name: 'Team Delta', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Team Delta · members', exact: true })).toBeVisible();
  await expect(page.getByRole('table', { name: 'Personnel registry', exact: true })).toContainText('Jonas Berg');
  await page.getByRole('link', { name: 'Activity', exact: true }).click(); await expect(page.getByRole('table', { name: 'Personnel activity' })).toBeVisible();
  await page.goto('/app/command'); await expect(page.getByRole('heading', { name: 'Command center', exact: true })).toBeVisible();
  await page.goto('/app/expeditions'); await expect(page.getByRole('table', { name: 'Expedition registry' })).toBeVisible();
  await page.goto('/app/lookup/CG-047'); await expect(page.getByRole('heading', { name: 'Ice-core sensor package', exact: true })).toBeVisible();
  await page.goto('/app/lookup/AS-014'); await expect(page.getByRole('heading', { name: 'Portable ice-core drill', exact: true })).toBeVisible();
  await page.goto('/app/resources'); await expect(page.getByRole('heading', { level: 1 })).toBeVisible(); await expect(page.getByText('We could not find that page')).toHaveCount(0);
  await page.goto('/app/module/people?section=Check-ins&expedition=EXP-2026-27'); await expect(page).toHaveURL(/\/app\/people\/check-ins\?expedition=EXP-2026-27/);
});
test('overview, full personnel record, filtered history and board grouping', async ({ page }) => {
  await enter(page, '/app/people');
  await expect(page.getByRole('heading', { name: 'People & Safety', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Accountability attention', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Team accountability', exact: true })).toBeVisible();
  await page.goto('/app/people/personnel?q=Jonas');
  const drawer = await openPerson(page, 'Jonas Berg');
  await drawer.getByRole('link', { name: 'Open full personnel details', exact: true }).click();
  await expect(page).toHaveURL(/\/personnel\/DEMO-P-006/);
  await expect(page.getByRole('heading', { name: 'Jonas Berg', exact: true })).toBeVisible();
  const checkInDetails = page.locator('details.people-detail-section').filter({ hasText: 'Check-in history' });
  if (!(await checkInDetails.getAttribute('open'))) await checkInDetails.locator('summary').click();
  await expect(checkInDetails.getByRole('link', { name: 'Open filtered check-in history', exact: true })).toBeVisible();
  await checkInDetails.getByRole('link', { name: 'Open filtered check-in history', exact: true }).click();
  const history = page.getByRole('table', { name: 'Check-in history', exact: true });
  await expect(history).toContainText('Jonas Berg'); await expect(history).not.toContainText('Leena Das');
  await page.getByLabel('History from date').fill('2026-09-29');
  await expect(history).toContainText('05:30 UTC');
  await page.locator('.people-active-filters').getByRole('button', { name: 'Clear filters', exact: true }).click();
  await expect(history).toBeVisible();
  await page.goto('/app/people/check-ins');
  const board = page.getByRole('table', { name: 'Check-in accountability', exact: true });
  await expect(board.locator('th[scope="rowgroup"]').first()).toContainText('/ Team');
  await page.getByLabel('Group check-in reports').selectOption('location');
  await expect(board.locator('th[scope="rowgroup"]').first()).not.toContainText('/ Team');
  await page.getByLabel('Group check-in reports').selectOption('individual');
  await expect(board.locator('th[scope="rowgroup"]')).toHaveCount(0);
  await page.getByRole('link', { name: 'Completed', exact: true }).click();
  await expect(board).toContainText('Completed'); await expect(board).not.toContainText('Overdue');
});
