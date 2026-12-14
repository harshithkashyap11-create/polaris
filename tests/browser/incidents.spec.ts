import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mkdir } from 'node:fs/promises';

test.beforeAll(async () => { await mkdir('.impeccable/review/incidents', { recursive: true }); });
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('polaris-demo-session', JSON.stringify({ id: 'demo-commander', name: 'Aarav Mehta', role: 'commander', expeditionId: 'EXP-2026-27' })));
});

test('queue priority, filters, detail context, back state and alert acknowledgement', async ({ page }) => {
  await page.goto('/app/people/incidents');
  const queue = page.getByRole('table', { name: 'Incident response queue' });
  await expect(queue).toBeVisible();
  await expect(queue.locator('tbody tr').first()).toContainText('INC-027');
  await page.getByRole('combobox', { name: 'Filter severity' }).selectOption('critical');
  await expect(queue.locator('tbody tr')).toHaveCount(2);
  await page.getByRole('button', { name: 'Unacknowledged', exact: true }).click();
  await expect(queue.locator('tbody tr')).toHaveCount(1);
  await queue.getByRole('link', { name: /Team Delta check-in overdue/ }).click();
  await expect(page.getByRole('heading', { name: 'Team Delta check-in overdue; contact unverified' })).toBeVisible();
  await expect(page.getByText('Maitri field survey route')).toBeVisible();
  await expect(page.getByText('Expected check-in', { exact: true })).toBeVisible();
  await expect(page.getByText('Last check-in', { exact: true })).toBeVisible();
  await expect(page.getByText('Stale retained context').first()).toBeVisible();
  await expect(page.getByText('not live tracking', { exact: false })).toBeVisible();
  await page.getByRole('link', { name: 'Back to incident queue' }).click();
  await expect(page).toHaveURL(/view=unacknowledged/);
  await expect(page).toHaveURL(/severity=critical/);
  await page.getByRole('button', { name: 'Active', exact: true }).click();
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await page.getByRole('textbox', { name: 'Search incidents' }).fill('Snowcat-02');
  await page.getByRole('combobox', { name: 'Sort incidents' }).selectOption('updated');
  await expect(queue.locator('tbody tr')).toHaveCount(1);
  await expect(queue).toContainText('INC-026');
  await page.getByRole('link', { name: 'Alerts', exact: true }).last().click();
  const alerts = page.getByRole('table', { name: 'Operational alerts' });
  await expect(alerts).toBeVisible();
  await alerts.getByRole('row').filter({ hasText: 'ALT-014' }).getByRole('button', { name: 'Acknowledge alert' }).click();
  await expect(alerts.getByRole('row').filter({ hasText: 'ALT-014' })).toContainText('Acknowledged');
  await page.goto('/app/people/incidents/INC-027');
  await expect(page.getByText('Not acknowledged. Acknowledgement records notice')).toBeVisible();
});

test('Command Center reflects resolution, offline actions stay pending, and keyboard dialog restores focus', async ({ page }) => {
  await page.goto('/app/people/incidents/INC-026?scenario=offline');
  await page.getByRole('button', { name: 'Add response action' }).focus();
  await page.keyboard.press('Enter');
  let dialog = page.getByRole('dialog', { name: 'Add response action' });
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Add response action' })).toBeFocused();
  await page.keyboard.press('Enter');
  dialog = page.getByRole('dialog', { name: 'Add response action' });
  await dialog.getByRole('textbox', { name: 'Action or observation' }).fill('Offline response note retained on device.');
  await dialog.getByRole('button', { name: 'Save local event' }).click();
  await expect(page.getByText('Offline response note retained on device.')).toBeVisible();
  await expect(page.getByText('Saved locally · pending sync').first()).toBeVisible();
  await page.getByRole('button', { name: 'Record resolution' }).click();
  dialog = page.getByRole('dialog', { name: 'Record resolution' });
  await dialog.getByRole('textbox', { name: 'Outcome / resolution note' }).fill('Fixture outcome recorded; response review complete.');
  await dialog.getByRole('button', { name: 'Save local event' }).click();
  await page.goto('/app/command');
  await expect(page.getByRole('table', { name: 'Operational attention queue' })).toBeVisible();
  await expect(page.getByRole('table', { name: 'Operational attention queue' })).not.toContainText('INC-026');
  await expect(page.getByRole('button', { name: /1 critical incident · all permitted locations/ })).toBeVisible();
  await page.goto('/app/alerts');
  await expect(page.getByRole('row').filter({ hasText: 'ALT-026' })).toContainText('Source cleared');
});

test('mobile queue keeps identity, status, location, owner and next action visible', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/app/people/incidents');
  const list = page.locator('.incident-mobile-list');
  await expect(list).toBeVisible();
  const first = list.locator('li').first();
  await expect(first).toContainText('Critical');
  await expect(first).toContainText('Reported');
  await expect(first).toContainText('Incident location: Unknown');
  await expect(first).toContainText('Lead: Unassigned');
  await expect(first).toContainText('Review the last reported check-in');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: '.impeccable/review/incidents/queue-390.png', fullPage: true });
});

test('detail, report form and alerts pass serious accessibility checks', async ({ page }) => {
  for (const [path, heading, capture] of [
    ['/app/people/incidents/INC-027', 'Team Delta check-in overdue; contact unverified', 'missing-team-1440'],
    ['/app/people/incidents/new', 'Quick incident report', 'report-1440'],
    ['/app/alerts', 'Operational alerts', 'alerts-1440'],
  ]) {
    await page.goto(path);
    await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible();
    await page.screenshot({ path: `.impeccable/review/incidents/${capture}.png`, fullPage: true });
    const result = await new AxeBuilder({ page }).analyze();
    expect(result.violations.filter(item => item.impact === 'critical' || item.impact === 'serious')).toEqual([]);
  }
});

test('acknowledge, assign, append, later check-in, monitor, resolve, close and reopen preserve history', async ({ page }) => {
  await page.goto('/app/people/incidents/INC-027');
  await page.getByRole('button', { name: 'Acknowledge incident' }).click();
  await expect(page.locator('.incident-feedback')).toContainText('Acknowledged on this device.');
  await expect(page.getByRole('heading', { name: 'Chronological response timeline' })).toBeVisible();
  await page.getByRole('button', { name: 'Assign lead' }).click();
  let dialog = page.getByRole('dialog', { name: 'Assign response lead' });
  await dialog.getByRole('textbox', { name: 'Response lead' }).fill('Aarav Mehta');
  await dialog.getByRole('button', { name: 'Save local event' }).click();
  await expect(page.getByText('Aarav Mehta assigned as response lead.')).toBeVisible();
  await page.getByRole('button', { name: 'Add response action' }).click();
  dialog = page.getByRole('dialog', { name: 'Add response action' });
  await dialog.getByRole('textbox', { name: 'Action or observation' }).fill('Contact attempt recorded through approved channel.');
  await dialog.getByRole('textbox', { name: 'Next action, if changed' }).fill('Await next check-in');
  await dialog.getByRole('button', { name: 'Save local event' }).click();
  await expect(page.getByText('Contact attempt recorded through approved channel.')).toBeVisible();
  await expect(page.getByText('Await next check-in')).toBeVisible();
  await page.getByRole('button', { name: 'Record later check-in' }).click();
  dialog = page.getByRole('dialog', { name: 'Record later check-in context' });
  await dialog.getByRole('textbox', { name: 'Later check-in observation' }).fill('Team reported a new check-in observation.');
  await dialog.getByRole('button', { name: 'Save local event' }).click();
  await expect(page.getByText('Incident remains responding.')).toBeVisible();
  await page.getByRole('button', { name: 'Start monitoring' }).click();
  dialog = page.getByRole('dialog', { name: 'Start monitoring' });
  await dialog.getByRole('textbox', { name: 'Monitoring reason and outstanding follow-up' }).fill('Contact recorded; follow-up observation still required.');
  await dialog.getByRole('button', { name: 'Save local event' }).click();
  await expect(page.getByText('Monitoring', { exact: true }).first()).toBeVisible();
  await page.getByRole('button', { name: 'Record resolution' }).click();
  dialog = page.getByRole('dialog', { name: 'Record resolution' });
  await dialog.getByRole('button', { name: 'Save local event' }).click();
  await expect(dialog.getByRole('alert')).toContainText('Resolution outcome is required');
  await dialog.getByRole('textbox', { name: 'Outcome / resolution note' }).fill('Fixture outcome: team status confirmed through recorded contact.');
  await dialog.getByRole('button', { name: 'Save local event' }).click();
  await expect(page.getByText('Fixture outcome: team status confirmed')).toBeVisible();
  await page.getByRole('button', { name: 'Close after review' }).click();
  dialog = page.getByRole('dialog', { name: 'Close after review' });
  await dialog.getByRole('textbox', { name: 'Closure review' }).fill('Review completed.');
  await dialog.getByRole('button', { name: 'Save local event' }).click();
  await page.getByRole('button', { name: 'Reopen' }).click();
  dialog = page.getByRole('dialog', { name: 'Reopen incident' });
  await dialog.getByRole('button', { name: 'Save local event' }).click();
  await expect(dialog.getByRole('alert')).toContainText('Reopen reason is required');
  await dialog.getByRole('textbox', { name: 'Reason for reopening' }).fill('New observation needs review.');
  await dialog.getByRole('button', { name: 'Save local event' }).click();
  await expect(page.getByText('New observation needs review.')).toBeVisible();
  await expect(page.getByText('Fixture outcome: team status confirmed')).toBeVisible();
  await expect(page.getByText('Review completed.')).toBeVisible();
});

test('quick report preserves Unknown and failed local delivery', async ({ page }) => {
  await page.goto('/app/people/incidents/new?scenario=failed');
  await expect(page.getByRole('combobox', { name: 'Incident location' })).toHaveValue('');
  await page.getByRole('textbox', { name: 'Summary' }).fill('Unverified field equipment report');
  await page.getByRole('textbox', { name: 'Immediate note' }).fill('Position was not supplied.');
  await page.getByRole('button', { name: /Save local incident report/ }).click();
  await expect(page).toHaveURL(/INC-033/);
  await expect(page.getByText('Incident saved locally.')).toBeVisible();
  await expect(page.getByText('Unknown', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('Saved locally · delivery failed').first()).toBeVisible();
  await page.getByRole('button', { name: 'Retry locally' }).click();
  await expect(page.getByText('Saved locally · pending sync').first()).toBeVisible();
});

test('duplicate report links to master incident, global critical entry works, and layouts fit', async ({ page }) => {
  await page.goto('/app/people/incidents/new?team=delta');
  await page.getByRole('textbox', { name: 'Immediate note' }).fill('A second report refers to the same check-in episode.');
  await page.getByRole('button', { name: /Save local incident report/ }).click();
  await expect(page).toHaveURL(/INC-027/);
  await expect(page.getByText('Related report linked to retained incident.')).toBeVisible();
  await expect(page.getByText('A second report refers to the same check-in episode.')).toBeVisible();
  await page.getByRole('button', { name: /critical incident · all permitted locations/ }).click();
  const emergency = page.getByRole('dialog', { name: 'Critical incidents' });
  await expect(emergency).toContainText('INC-027');
  await emergency.getByRole('button', { name: /Snowcat-02 immobilized/ }).click();
  await expect(page).toHaveURL(/INC-026/);
  for (const [width, height] of [[1366, 768], [1440, 900], [1920, 1080], [390, 844]]) {
    await page.setViewportSize({ width, height });
    await expect(page.getByRole('heading', { name: 'Chronological response timeline' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    if (width === 1440 || width === 390) { await page.waitForTimeout(250); await page.screenshot({ path: `.impeccable/review/incidents/detail-${width}.png`, fullPage: true }); }
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/app/people/incidents');
  await expect(page.getByRole('table', { name: 'Incident response queue' })).toBeVisible();
  await page.screenshot({ path: '.impeccable/review/incidents/queue-1440.png', fullPage: true });
  const accessibility = await new AxeBuilder({ page }).analyze();
  expect(accessibility.violations.filter(item => item.impact === 'critical' || item.impact === 'serious')).toEqual([]);
});
