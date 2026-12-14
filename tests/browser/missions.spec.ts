import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mkdir } from 'node:fs/promises';

const artifactDir = '.impeccable/review/missions';
test.beforeAll(async () => { await mkdir(artifactDir, { recursive: true }); });
test.beforeEach(async ({ page }) => {
  await page.goto('/login');
  await page.evaluate(() => { sessionStorage.setItem('polaris-demo-session', JSON.stringify({ id: 'demo-admin', name: 'Demo operator', role: 'admin', expeditionId: 'EXP-2026-27' })); });
  await page.setViewportSize({ width: 1440, height: 900 });
});
async function openBoard(page: Page, suffix = '') {
  await page.goto('/app/operations' + suffix);
  await expect(page.getByRole('heading', { name: 'Mission Operations', exact: true })).toBeVisible();
  await expect(page.getByRole('table', { name: 'Mission operations workboard', exact: true })).toBeVisible();
}
async function operation(page: Page, name: string) {
  await page.getByRole('button', { name, exact: true }).click();
  const detail = page.getByRole('dialog', { name, exact: true });
  await expect(detail).toBeVisible(); return detail;
}
async function dependency(page: Page, id: string) {
  await page.goto('/app/operations?section=Dependencies&dependency=' + id);
  const detail = page.getByRole('dialog'); await expect(detail).toBeVisible();
  await expect(detail).toContainText(id); return detail;
}
async function create(page: Page, from = 'DEMO-P-005', to = 'OP-407') {
  await page.getByRole('button', { name: 'Create dependency', exact: true }).click();
  const form = page.getByRole('dialog', { name: 'Create dependency', exact: true });
  await form.getByRole('combobox', { name: 'Blocked operation', exact: true }).selectOption(to);
  await form.getByLabel('Search prerequisite entities').fill(from);
  await form.getByRole('combobox', { name: 'Prerequisite entity', exact: true }).selectOption(from);
  await form.getByLabel('Explicit condition').fill('Researcher availability must be confirmed before the bench check.');
  await form.getByLabel('Responsible owner', { exact: true }).fill('Mira Anand');
  return form;
}

test('A · workboard views, search, filters, stable sort and selection preserve URL state', async ({ page }) => {
  await openBoard(page);
  await page.getByRole('group', { name: 'Operation views' }).getByRole('button', { name: 'Blocked', exact: true }).click();
  await page.getByLabel('Search operations', { exact: true }).fill('Sampling');
  await page.getByLabel('Filter readiness', { exact: true }).selectOption('blocked');
  await page.getByLabel('Sort operations', { exact: true }).selectOption('due');
  const detail = await operation(page, 'Sampling preparation');
  await expect(detail).toContainText('Mira Anand'); await page.keyboard.press('Escape');
  await expect(detail).toHaveCount(0); await expect(page).toHaveURL(/q=Sampling/);
  await expect(page.getByLabel('Sort operations')).toHaveValue('due');
  await page.getByRole('button', { name: 'Clear readiness filter' }).click();
  await page.getByRole('button', { name: 'Clear filters', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Power system bench check', exact: true })).toBeVisible();
  await page.getByRole('combobox', { name: 'Expedition scope', exact: true }).selectOption('EXP-ARC-26');
  await expect(page.getByRole('button', { name: 'Himadri observation handoff', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Sampling preparation', exact: true })).toHaveCount(0);
});
test('B · Ready operation exposes separate execution, satisfied evidence and freshness', async ({ page }) => {
  await openBoard(page); const detail = await operation(page, 'Power system bench check');
  await expect(detail).toContainText('Not started'); await expect(detail).toContainText('Ready'); await expect(detail).toContainText('Satisfied');
  await expect(detail).toContainText('No required blocker recorded'); await expect(detail).toContainText('Current fixture evidence');
});
test('C · Blocked operation exposes condition, owner, resolution and milestone', async ({ page }) => {
  await openBoard(page); const detail = await operation(page, 'Sampling preparation');
  await expect(detail).toContainText('Required sensor must be installed'); await expect(detail).toContainText('Priya Sen');
  await expect(detail).toContainText('01 Oct 2026, 13:00 UTC'); await expect(detail).toContainText('Sampling calibration milestone');
});
test('D/J · delayed cargo complete chain, shared summary and related record links', async ({ page }) => {
  const detail = await dependency(page, 'DEP-01');
  const chain = detail.getByRole('list', { name: 'Complete impact path' }).last();
  for (const label of ['Ice-core sensor package', 'Portable ice-core drill configuration', 'Sampling preparation', 'Field sampling', 'Sampling calibration milestone', 'Traceable climate record objective', 'Team Alpha sampling deployment']) await expect(chain).toContainText(label);
  const summary = detail.getByRole('region', { name: 'Shared consequence summary' });
  await expect(summary.locator('.mission-consequences > li > strong').filter({ hasText: 'Sampling calibration milestone' })).toHaveCount(1);
  await expect(summary).toContainText('2 contributing paths');
  await expect(chain.getByRole('link', { name: /Ice-core sensor package/ })).toHaveAttribute('href', '/app/lookup/CG-047');
  await expect(chain.getByRole('link', { name: /Portable ice-core drill configuration/ })).toHaveAttribute('href', /item=AS-014/);
  await summary.locator('summary').filter({ hasText: 'Sampling calibration milestone' }).click();
  await expect(summary.getByRole('list', { name: 'Complete impact path' })).toHaveCount(2);
  await detail.locator('.op-dialog__header').scrollIntoViewIfNeeded();
  await page.screenshot({ path: artifactDir + '/cargo-impact-1440.png' });
});
test('E · create and edit dependency through impact review; preserve local history', async ({ page }) => {
  await openBoard(page); const form = await create(page);
  await form.getByLabel('Expected resolution (UTC, optional)').fill('2026-10-01T09:00');
  await form.getByRole('button', { name: 'Review impact', exact: true }).click();
  await expect(form.getByRole('heading', { name: 'Review dependency impact' })).toBeFocused();
  await expect(form).toContainText('No cycle in the current snapshot');
  await form.getByRole('button', { name: 'Save mock dependency' }).click();
  const detail = page.getByRole('dialog'); await expect(detail).toContainText('Researcher availability must be confirmed');
  await expect(detail).toContainText('Saved locally · pending sync'); await expect(detail).toContainText('Unknown');
  await detail.getByRole('button', { name: 'Edit dependency' }).click();
  const edit = page.getByRole('dialog', { name: 'Edit dependency' });
  await edit.getByLabel('Explicit condition').fill('Researcher availability and roster allocation must be verified.');
  await edit.getByRole('button', { name: 'Review impact' }).click(); await edit.getByRole('button', { name: 'Save mock dependency' }).click();
  await expect(page.getByRole('dialog')).toContainText('availability and roster allocation');
  await page.getByRole('dialog').locator('summary').filter({ hasText: 'Dependency history' }).click();
  await expect(page.getByRole('dialog')).toContainText('Dependency edited');
});
test('F · cycle rejection explains the exact loop and preserves form and graph', async ({ page }) => {
  await openBoard(page); const form = await create(page, 'OP-403', 'OP-402');
  const before = await page.evaluate(() => localStorage.getItem('polaris-missions-demo-v1'));
  await form.getByRole('button', { name: 'Review impact' }).click();
  await expect(form.getByRole('alert')).toContainText('Field sampling → Sampling preparation → Field sampling');
  await expect(form.getByLabel('Explicit condition')).toHaveValue('Researcher availability must be confirmed before the bench check.');
  expect(await page.evaluate(() => localStorage.getItem('polaris-missions-demo-v1'))).toBe(before);
  await form.getByRole('button', { name: 'Change prerequisite' }).click(); await expect(form.getByLabel('Prerequisite entity')).toBeFocused();
});
test('G · Unknown external evidence stays Unknown and cannot imply Ready', async ({ page }) => {
  await openBoard(page); const detail = await operation(page, 'Authorize field departure');
  await expect(detail).toContainText('Unknown'); await expect(detail).toContainText('no observation supplied');
  await detail.getByRole('button', { name: 'Field weather observation', exact: true }).click();
  const prerequisite = page.getByRole('dialog'); await expect(prerequisite).toContainText('No weather observation');
  await expect(prerequisite).toContainText('Observation time unknown');
});
test('H/I · controlled waiver and enforced non-waivable rule', async ({ page }) => {
  const nonWaivable = await dependency(page, 'DEP-02');
  await expect(nonWaivable).toContainText('Non-waivable prerequisite'); await expect(nonWaivable.getByRole('button', { name: 'Waive dependency', exact: true })).toHaveCount(0);
  const detail = await dependency(page, 'DEP-16'); await detail.getByRole('button', { name: 'Waive dependency' }).click();
  const form = page.getByRole('dialog', { name: 'Waive dependency' });
  await form.getByLabel('Waiver reason').fill('Secondary preparation assistance deferred for this demo review.');
  await form.getByLabel('Waiver scope').fill('OP-409 only'); await form.getByLabel('Waiver expiry (UTC, optional)').fill('2026-10-01T09:00');
  await form.getByRole('button', { name: 'Review change' }).click(); await expect(form).toContainText('Waived');
  await form.getByRole('button', { name: 'Save change locally' }).click(); await form.getByRole('button', { name: 'Close review' }).click();
  await expect(page.getByRole('dialog')).toContainText('Active waiver'); await expect(page.getByRole('dialog')).toContainText('OP-409 only');
  const state = await page.evaluate(() => JSON.parse(localStorage.getItem('polaris-missions-demo-v1')!).edges.find((edge: { id: string }) => edge.id === 'DEP-16').state);
  expect(state).toBe('waived');
});
test('K · planned vs impacted dates and missing scheduling inputs', async ({ page }) => {
  await page.goto('/app/operations?section=Timeline');
  const timeline = page.locator('.mission-timeline'); await expect(timeline).toBeVisible();
  const known = timeline.locator('> li').filter({ hasText: 'Sampling calibration milestone' });
  await expect(known).toContainText('01 Oct 2026, 09:00 UTC'); await expect(known).toContainText('02 Oct 2026, 07:00 UTC');
  await expect(known).toContainText('22 hours after baseline');
  const unknown = timeline.locator('> li').filter({ hasText: 'Radar survey milestone' }); await expect(unknown).toContainText('Resolution date unknown');
  await page.screenshot({ path: artifactDir + '/timeline-1440.png' });
  await page.getByRole('combobox', { name: 'Expedition scope', exact: true }).selectOption('EXP-2026-27'); await page.getByRole('combobox', { name: 'Location scope', exact: true }).selectOption('bharati');
  await expect(known).toBeVisible(); await expect(page.getByText('Workspace unavailable', { exact: true })).toHaveCount(0);
});
test('L · completed operation with later degradation retains completion and history', async ({ page }) => {
  await openBoard(page); const detail = await operation(page, 'Communications setup');
  await expect(detail).toContainText('Completed'); await expect(detail).toContainText('Blocked'); await expect(detail).toContainText('28 Sept 2026, 15:00 UTC');
  await expect(detail).toContainText('does not reverse the recorded work');
  await detail.locator('summary').filter({ hasText: 'Decisions & operation history' }).click();
  await expect(detail).toContainText('Communications setup completed');
});
test('M · stale satisfied evidence remains unconfirmed, prior blocker remains visible', async ({ page }) => {
  const stale = await dependency(page, 'DEP-21'); await expect(stale).toContainText('Last recorded state: Satisfied'); await expect(stale).toContainText('Current assessment: Unknown');
  const serious = await dependency(page, 'DEP-17'); await expect(serious).toContainText('Not satisfied'); await expect(serious).toContainText('stale evidence');
});
test('N · offline update persists pending state, preserves execution and appears in PolarSync', async ({ page }) => {
  await page.goto('/app/operations?scenario=offline&dependency=DEP-02');
  const detail = page.getByRole('dialog'); await expect(detail).toBeVisible();
  await detail.getByRole('button', { name: 'Update evidence' }).click();
  const form = page.getByRole('dialog', { name: 'Record prerequisite evidence' });
  await form.getByLabel('Verification state').selectOption('satisfied'); await form.getByLabel('Evidence / reason').fill('Installed sensor verified in the local demo observation.');
  await form.getByRole('button', { name: 'Review change' }).click(); await form.getByRole('button', { name: 'Save change locally' }).click();
  await expect(form).toContainText('Saved locally · Pending sync'); await form.getByRole('button', { name: 'Close review' }).click();
  await page.goto('/app/operations?inspect=OP-402'); await expect(page.getByRole('dialog')).toContainText('Ready'); await expect(page.getByRole('dialog')).toContainText('Not started');
  await page.goto('/app/sync?section=Pending+operations&module=Mission+Operations');
  await expect(page.getByRole('table', { name: 'Pending operations' })).toContainText('Sampling preparation');
  await page.reload(); await expect(page.getByRole('table', { name: 'Pending operations' })).toContainText('Sampling preparation');
});
test('Conflict, waiver expiry and No longer applicable remain separate', async ({ page }) => {
  const conflict = await dependency(page, 'DEP-20'); await expect(conflict).toContainText('Conflict requires review'); await expect(conflict).toContainText('Local observation'); await expect(conflict).toContainText('Unknown');
  const expired = await dependency(page, 'DEP-22'); await expect(expired).toContainText('Expired waiver'); await expect(expired).toContainText('Current assessment: Not satisfied');
  const retired = await dependency(page, 'DEP-15'); await expect(retired).toContainText('No longer applicable');
});
test('Draft restore, simulated save failure and storage failure preserve input', async ({ page }) => {
  await openBoard(page); let form = await create(page);
  await form.getByRole('button', { name: 'Save draft on device' }).click(); await expect(form).toContainText('Dependency draft saved on this device');
  await page.reload(); await page.getByRole('button', { name: 'Create dependency', exact: true }).click();
  form = page.getByRole('dialog', { name: 'Create dependency' }); await form.getByRole('button', { name: 'Restore saved draft' }).click();
  await expect(form.getByLabel('Responsible owner')).toHaveValue('Mira Anand');
  await form.getByRole('button', { name: 'Review impact' }).click();
  await page.evaluate(() => { const original = Storage.prototype.setItem; Storage.prototype.setItem = function (key, value) { if (key === 'polaris-missions-demo-v1') throw new Error('quota test'); return original.call(this, key, value); }; });
  await form.getByRole('button', { name: 'Save mock dependency' }).click(); await expect(form.getByRole('alert')).toContainText('Not saved');
  await expect(form).toContainText('Researcher availability must be confirmed');
});
test('Loading, empty, read-error, denied, partial and invalid-record recovery', async ({ page }) => {
  await page.goto('/app/operations?scenario=loading'); await expect(page.getByText('Loading mission workspace', { exact: true })).toBeVisible();
  await page.goto('/app/operations?scenario=empty'); await expect(page.getByText('No operations in this scope', { exact: true })).toBeVisible();
  await page.goto('/app/operations?scenario=error'); await expect(page.getByText('Mission evidence unavailable', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Try again', exact: true }).click(); await expect(page.getByRole('table', { name: 'Mission operations workboard' })).toBeVisible();
  await page.goto('/app/operations?scenario=denied'); await expect(page.getByText('Mission evidence unavailable', { exact: true })).toBeVisible(); await expect(page.getByRole('table')).toHaveCount(0);
  await page.goto('/app/operations?scenario=partial'); await expect(page.getByRole('table', { name: 'Mission operations workboard' })).toBeVisible(); await expect(page.getByText('One prerequisite cannot be evaluated.', { exact: false })).toBeVisible();
  await page.goto('/app/operations?inspect=missing'); await expect(page.getByRole('dialog')).toContainText('Mission record not found');
});
test('Permission-sensitive actions remain unavailable to a field role', async ({ page }) => {
  await page.evaluate(() => sessionStorage.setItem('polaris-demo-session', JSON.stringify({ id: 'demo-field', name: 'Demo operator', role: 'field', expeditionId: 'EXP-2026-27' })));
  await openBoard(page); await expect(page.getByRole('button', { name: 'Create dependency', exact: true })).toHaveCount(0);
  const detail = await operation(page, 'Sampling preparation'); await expect(detail.getByRole('button', { name: 'Add dependency' })).toHaveCount(0); await expect(detail.getByRole('button', { name: 'Mark progress' })).toHaveCount(0);
  await page.goto('/app/operations/OP-ARC'); await expect(page.getByRole('dialog')).toContainText('Mission record not found');
});
test('O · responsive workboard, drawer and textual chain at all required sizes', async ({ page }) => {
  for (const viewport of [{ width: 1366, height: 768 }, { width: 1440, height: 900 }, { width: 1920, height: 1080 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport); await openBoard(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width);
    await page.screenshot({ path: artifactDir + `/workboard-${viewport.width}.png`, fullPage: true });
    const detail = await operation(page, 'Sampling preparation'); await expect(detail).toContainText('Priya Sen');
    const box = await detail.boundingBox(); expect(box!.width).toBeLessThanOrEqual(viewport.width + 0.01);
    await page.screenshot({ path: artifactDir + `/operation-${viewport.width}.png` });
    await page.keyboard.press('Escape'); await dependency(page, 'DEP-01');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width);
    await page.screenshot({ path: artifactDir + `/impact-${viewport.width}.png` });
  }
});
test('P · keyboard search, filters, operation, dialog, dependency form and focus', async ({ page }) => {
  await openBoard(page); const search = page.getByLabel('Search operations'); await search.focus(); await page.keyboard.type('Power');
  await page.keyboard.press('Tab'); await expect(page.getByLabel('Filter readiness')).toBeFocused();
  const record = page.getByRole('button', { name: 'Power system bench check', exact: true }); await record.focus(); await page.keyboard.press('Enter');
  const detail = page.getByRole('dialog', { name: 'Power system bench check' }); await expect(detail).toBeVisible(); await page.keyboard.press('Escape'); await expect(detail).toHaveCount(0);
  await expect(page.locator('#main-content')).toBeFocused();
  await page.getByRole('button', { name: 'Create dependency', exact: true }).focus(); await page.keyboard.press('Enter');
  const form = page.getByRole('dialog', { name: 'Create dependency' }); await expect(form).toBeVisible();
  await expect(form.getByLabel('Search prerequisite entities')).toBeFocused();
  await page.keyboard.press('Escape'); await expect(form).toHaveCount(0);
});
test('Cross-module Cargo, Asset, Personnel and Team links open current canonical records', async ({ page }) => {
  const detail = await dependency(page, 'DEP-01'); await detail.getByRole('link', { name: 'Open cargo record', exact: true }).click(); await expect(page.getByRole('heading', { name: 'Ice-core sensor package', exact: true })).toBeVisible();
  const asset = await dependency(page, 'DEP-02'); await asset.getByRole('link', { name: 'Open asset condition record', exact: true }).click(); await expect(page.getByRole('dialog')).toContainText('Portable ice-core drill');
  const person = await dependency(page, 'DEP-16'); await person.getByRole('link', { name: 'Open personnel record', exact: true }).click(); await expect(page.getByRole('heading', { name: 'Mira Anand', exact: true })).toBeVisible();
  await page.goto('/app/people/teams?team=alpha'); await expect(page.getByRole('table', { name: 'Personnel teams' })).toContainText('Team Alpha');
});
test('Mission workboard, detail, form and timeline pass automated WCAG A/AA checks', async ({ page }) => {
  await openBoard(page);
  const audit = async (selector: string) => { const result = await new AxeBuilder({ page }).include(selector).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze(); expect(result.violations.map(item => `${item.id}: ${item.nodes.map(node => node.target.join(' ')).join(', ')}`)).toEqual([]); };
  await audit('.mission-workspace'); await operation(page, 'Sampling preparation'); await audit('.mission-overlay'); await page.keyboard.press('Escape');
  await create(page); await audit('.mission-overlay'); await page.keyboard.press('Escape');
  await page.goto('/app/operations?section=Timeline'); await expect(page.locator('.mission-timeline')).toBeVisible(); await audit('.mission-workspace');
});
test('Existing shell, Command, Expeditions, Cargo, Resources, People, Check-ins, Runway handoff and Sync regression', async ({ page }) => {
  const routes: [string, string][] = [['/app/command', 'Command center'], ['/app/expeditions', 'Expeditions'], ['/app/lookup/CG-047', 'Ice-core sensor package'], ['/app/resources?section=Assets', 'Resources'], ['/app/people/personnel', 'Personnel'], ['/app/people/check-ins', 'Check-ins'], ['/app/resources?section=Survival+Runway', 'Resources'], ['/app/sync', 'PolarSync']];
  for (const [path, heading] of routes) { await page.goto(path); await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible(); }
  await page.goto('/app/module/operations?section=Dependencies'); await expect(page).toHaveURL(/\/app\/operations\?/); await expect(page.getByRole('table', { name: 'Mission dependency register' })).toBeVisible();
});
