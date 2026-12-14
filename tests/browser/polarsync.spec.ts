import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => { if (!sessionStorage.getItem('polaris-demo-session')) sessionStorage.setItem('polaris-demo-session', JSON.stringify({ id: 'demo-admin', name: 'Demo operator', role: 'admin', expeditionId: 'EXP-2026-27' })); });
});

test('health, queue, failure preview and history remain explicit demo evidence', async ({ page }) => {
  await page.goto('/app/sync');
  await expect(page.getByRole('heading', { name: 'PolarSync' })).toBeVisible();
  await expect(page.getByText('Illustrative sync records · no exchange service connected').first()).toBeVisible();
  await expect(page.getByRole('table', { name: 'Waiting for exchange' })).toBeVisible();
  await page.getByRole('link', { name: /Pending operations/ }).click();
  await page.getByRole('combobox', { name: 'Filter module' }).selectOption('Check-ins');
  await expect(page.getByRole('table', { name: 'Pending operations' })).toContainText('Team Alpha');
  await page.getByRole('button', { name: 'Team Alpha · field check-in' }).click();
  await expect(page.getByRole('dialog')).toContainText('Check-in completed locally · sync pending');
  await page.getByRole('button', { name: /Close SYNC-205/ }).click();
  await page.getByRole('link', { name: /Failed operations/ }).click();
  await page.getByRole('button', { name: /Ice-core sensor package/ }).click();
  await expect(page.getByRole('dialog')).toContainText('receiving manifest');
  await page.getByRole('button', { name: 'Preview retry' }).click();
  await expect(page.getByRole('group', { name: 'Confirm retry preview' })).toContainText('cannot send');
  await page.getByRole('button', { name: 'Run preview' }).click();
  await expect(page.getByRole('dialog')).toContainText('remains failed');
  await page.getByRole('button', { name: /Close SYNC-204/ }).click();
  await page.getByRole('link', { name: 'Sync history' }).click();
  await expect(page.getByRole('table', { name: 'Sample exchange history' })).toContainText('Snapshot exchange');
  await page.getByRole('combobox', { name: 'Select PolarSync sample condition' }).selectOption('healthy');
  await page.getByRole('link', { name: 'Overview' }).last().click();
  await expect(page.getByText('Sample healthy').first()).toBeVisible();
  await page.getByRole('combobox', { name: 'Select PolarSync sample condition' }).selectOption('field');
  await page.getByRole('link', { name: /Pending operations/ }).click();
  await expect(page.getByRole('table', { name: 'Pending operations' })).toContainText('Team Delta · assignment change');
  await expect(page.getByRole('table', { name: 'Pending operations' })).toContainText('field communications note');
  await page.getByRole('combobox', { name: 'Select PolarSync sample condition' }).selectOption('backlog');
  await expect(page.getByText('Page 1 of 2')).toBeVisible();
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page.getByText('Page 2 of 2')).toBeVisible();
  await expect(page.getByRole('table', { name: 'Pending operations' })).toContainText('entry 12');
  await page.getByRole('combobox', { name: 'Select PolarSync sample condition' }).selectOption('recovered');
  await page.getByRole('link', { name: 'Sync history' }).click();
  await expect(page.getByRole('table', { name: 'Sample exchange history' })).toContainText('Sample recovery');
});

test('offline, conflict, stale data and connectivity are distinct', async ({ page }) => {
  await page.goto('/app/sync?scenario=offline');
  await expect(page.getByRole('region', { name: 'Synchronization summary' })).toContainText('Offline');
  await expect(page.getByRole('region', { name: 'Synchronization summary' })).toContainText('Remote state unknown');
  await page.getByRole('link', { name: /Conflicts/ }).click();
  await page.getByRole('button', { name: 'Generator spares · shelf B' }).click();
  await expect(page.getByRole('dialog')).toContainText('12 units available');
  await expect(page.getByRole('dialog')).toContainText('10 units available');
  await expect(page.getByRole('dialog')).toContainText('No conflict resolver is connected');
  await page.getByRole('button', { name: /Close SYNC-207/ }).click();
  await page.getByRole('link', { name: /Stale data/ }).click();
  await expect(page.getByRole('table', { name: 'Dataset freshness' })).toContainText('Personnel assignments');
  await expect(page.getByRole('table', { name: 'Dataset freshness' })).toContainText('Maitri Station');
  await page.getByRole('link', { name: 'Connectivity' }).click();
  await expect(page.getByRole('table', { name: 'Station and source reports' })).toContainText('Device identity and reachability are not provided');
  await page.goto('/app/sync?scenario=empty');
  await expect(page.getByRole('region', { name: 'Synchronization summary' })).toContainText('Unverified');
  await page.goto('/app/sync?scenario=denied');
  await expect(page.getByRole('heading', { name: 'Sync evidence unavailable' })).toBeVisible();
  await expect(page.getByText('Generator spares · shelf B')).toHaveCount(0);
});

test('retry preview is hidden from a field role', async ({ page }) => {
  await page.goto('/app/sync');
  await page.evaluate(() => sessionStorage.setItem('polaris-demo-session', JSON.stringify({ id: 'demo-field', name: 'Demo operator', role: 'field', expeditionId: 'EXP-2026-27' })));
  await page.reload();
  await page.getByRole('link', { name: /Failed operations/ }).click();
  await page.getByRole('button', { name: /Ice-core sensor package/ }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Preview retry' })).toHaveCount(0);
});

test('desktop sizes, keyboard sheet and existing workspaces remain usable', async ({ page }) => {
  for (const viewport of [{ width: 1366, height: 768 }, { width: 1440, height: 900 }, { width: 1920, height: 1080 }]) {
    await page.setViewportSize(viewport);
    await page.goto('/app/sync');
    await expect(page.getByRole('table', { name: 'Waiting for exchange' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width);
  }
  await page.getByRole('link', { name: /Failed operations/ }).focus();
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: /Ice-core sensor package/ }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.goto('/app/command');
  await expect(page.getByRole('heading', { name: 'Command Center' })).toBeVisible();
  await page.goto('/app/expeditions');
  await expect(page.getByRole('heading', { name: 'Expeditions' })).toBeVisible();
  await page.goto('/app/resources');
  await expect(page.getByRole('heading', { name: 'Resources' })).toBeVisible();
  await page.goto('/app/lookup/CG-047');
  await expect(page.getByRole('heading', { name: 'Ice-core sensor package' })).toBeVisible();
  await page.goto('/app/people/check-ins');
  await expect(page.getByRole('heading', { name: 'Check-ins', exact: true })).toBeVisible();
});

test('PolarSync workspace has no automated WCAG A or AA violations', async ({ page }) => {
  await page.goto('/app/sync');
  await page.getByRole('table', { name: 'Waiting for exchange' }).waitFor();
  const results = await new AxeBuilder({ page }).include('.sync-workspace').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  expect(results.violations.map(item => `${item.id}: ${item.nodes.map(node => node.target.join(' ')).join(', ')}`)).toEqual([]);
});
