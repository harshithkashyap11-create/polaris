import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem('polaris-demo-session', JSON.stringify({
      id: 'demo-admin',
      name: 'Demo operator',
      role: 'admin',
      expeditionId: 'EXP-2026-27',
    }));
  });
});

test('inventory and assets can be found, inspected, and filtered', async ({ page }) => {
  await page.goto('/app/resources?section=Inventory');
  const inventory = page.getByRole('table', { name: 'Inventory records' });
  await expect(inventory).toBeVisible();

  await page.getByRole('searchbox', { name: 'Search inventory' }).fill('Medical gloves');
  await page.getByRole('combobox', { name: 'Station', exact: true }).selectOption('bharati');
  await page.getByRole('combobox', { name: 'Stock state' }).selectOption('warning');
  await expect(inventory.locator('tbody tr')).toHaveCount(1);
  await page.getByRole('button', { name: /Available/ }).first().click();
  await page.getByRole('button', { name: 'Medical gloves · insulated' }).click();
  await expect(page.getByRole('dialog')).toContainText('84 boxes');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(inventory.locator('tbody tr')).toHaveCount(8);

  await page.getByRole('button', { name: 'Critical stock' }).click();
  await expect(inventory).toContainText('Field food packs');
  await page.goto('/app/resources?section=Assets');
  await page.getByRole('searchbox', { name: 'Search assets' }).fill('Portable power');
  await page.getByRole('combobox', { name: 'Availability' }).selectOption('available');
  await page.getByRole('button', { name: 'Portable power system' }).click();
  await expect(page.getByRole('dialog')).toContainText('Serviceable');
  await page.keyboard.press('Escape');
});

test('cargo receipt, stock adjustment, and transfer leave traceable history', async ({ page }) => {
  await page.goto('/app/resources?section=Receiving');
  await page.getByRole('button', { name: 'Review receipt' }).first().click();
  await expect(page.getByRole('dialog')).toContainText('CG-052');
  await page.getByRole('spinbutton', { name: 'Quantity received (boxes)' }).fill('20');
  await page.getByRole('textbox', { name: 'Verification / discrepancy note' }).fill('Four boxes missing on initial count');
  await page.getByRole('button', { name: 'Confirm receipt' }).click();
  await expect(page.getByText('4 boxes', { exact: false }).first()).toBeVisible();

  await page.goto('/app/resources?section=Inventory');
  await page.getByRole('searchbox', { name: 'Search inventory' }).fill('Medical gloves');
  await page.getByRole('button', { name: 'Medical gloves · insulated' }).click();
  await expect(page.getByRole('dialog')).toContainText('104 boxes');
  await page.getByRole('button', { name: 'Adjust stock' }).click();
  await page.getByRole('spinbutton', { name: 'Quantity (boxes)' }).fill('10');
  await expect(page.getByRole('dialog')).toContainText('After: 94 boxes');
  await page.getByRole('textbox', { name: 'Reason / evidence' }).fill('Issued to medical team');
  await page.getByRole('button', { name: 'Record change' }).click();
  await expect(page.getByRole('dialog')).toContainText('Stock issued / corrected');

  await page.getByRole('button', { name: 'Transfer stock' }).click();
  await page.getByRole('spinbutton', { name: 'Quantity (boxes)' }).fill('5');
  await page.getByRole('combobox', { name: 'Destination station' }).selectOption('maitri');
  await page.getByRole('textbox', { name: 'Reason / evidence' }).fill('Move to station medical store');
  await page.getByRole('button', { name: 'Record change' }).click();
  await expect(page.getByRole('dialog')).toContainText('89 boxes');
  await page.keyboard.press('Escape');

  await page.goto('/app/resources?section=Movements');
  await expect(page.getByRole('table', { name: 'Resource movements' })).toContainText('Stock transferred');
  await page.goto('/app/lookup/CG-052');
  await expect(page.getByRole('link', { name: /Review in Resources receiving/ })).toBeVisible();
});

test('offline records remain read-only at supported desktop widths', async ({ page }) => {
  for (const [width, height] of [[1366, 768], [1440, 900], [1920, 1080]]) {
    await page.setViewportSize({ width, height });
    await page.goto('/app/resources?section=Inventory&scenario=offline');
    await expect(page.getByRole('table', { name: 'Inventory records' })).toBeVisible();
    await expect(page.getByText(/Offline snapshot: read-only retained demo data/)).toBeVisible();
    await page.getByRole('searchbox', { name: 'Search inventory' }).fill('Medical gloves');
    await page.getByRole('button', { name: 'Medical gloves · insulated' }).click();
    await expect(page.getByRole('button', { name: 'Adjust stock' })).toBeDisabled();
    await page.keyboard.press('Escape');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
  }
});
