import { expect, test } from '@playwright/test';
import { signIn } from './support';

// RP006 Front Office Dashboard on the requests read from SAP (OData V2 ZFS_ST_SRV, read only). The SAP stub (fx-sap-stub.ts)
// holds eight requests: three open forwards, three open hedge requests (Request Created, Request Confirmed, Sent to 360T),
// one rejected request and one terminated forward.
test.beforeEach(async ({ page }) => {
  await signIn(page);
  await expect(page.getByRole('heading', { level: 1, name: 'Welcome, Front Office User' })).toBeVisible({ timeout: 30_000 });
  await page.locator('a.tile', { hasText: 'Front Office Dashboard' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Front Office Dashboard' })).toBeVisible();
});

test('shows the requests and the forward book from live SAP data', async ({ page }) => {
  await expect(page.locator('.fx-id')).toHaveText('RP006');
  await expect(page.getByText('Live SAP data (read only).', { exact: false }).first()).toBeVisible();
  const kpi = (name: RegExp) => page.locator('.fx-kpi', { hasText: name }).locator('b');
  await expect(kpi(/^Open hedge requests/)).toHaveText('3');
  await expect(kpi(/^Waiting for approval/)).toHaveText('1');
  await expect(kpi(/^Rejected/)).toHaveText('1');
  await expect(kpi(/^Open forwards/)).toHaveText('3');
  await expect(kpi(/^Value date within 30 days/)).toHaveText('1');
  await expect(kpi(/^To correct/)).toHaveText('0');
});

test('breaks the open requests down by stage and business unit, and the forwards by value date', async ({ page }) => {
  const pipeline = page.getByLabel('Request pipeline');
  await expect(pipeline.locator('.fx-bar-row')).toHaveCount(3);
  await expect(pipeline.locator('.fx-bar-row', { hasText: 'Request Created' }).locator('.fx-bar-count')).toHaveText('1');
  await expect(pipeline.locator('.fx-bar-row', { hasText: 'Sent to 360T' })).toContainText('USD 3,00,000.00');
  await expect(page.getByLabel('Open requests by business unit').locator('.fx-bar-row', { hasText: 'STE-CA' })).toContainText('EUR 2,50,000.00');
  const ladder = page.getByLabel('Open forwards by value date');
  await expect(ladder.locator('.fx-bar-row', { hasText: 'Past value date' })).toContainText('USD 5,00,000.00');
  await expect(ladder.locator('.fx-bar-row', { hasText: 'Over 180 days' })).toContainText('JPY 9,00,00,000.00');
});

test('lists the latest requests, newest first, and opens the reports', async ({ page }) => {
  const rows = page.getByLabel('Latest hedge requests').locator('tbody tr');
  await expect(rows).toHaveCount(5);
  await expect(rows.nth(0)).toContainText('1000000008');
  await expect(rows.nth(0)).toContainText('Rejected');
  await expect(rows.nth(1)).toContainText('1000000007');
  await page.getByRole('button', { name: 'Open Hedge Requests' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Open Hedge Requests' })).toBeVisible();
});

test('the business unit narrows the whole dashboard', async ({ page }) => {
  await page.locator('label.field').filter({ has: page.getByText('Business Unit', { exact: true }) }).locator('select').selectOption('STE-CA');
  await expect(page.locator('.fx-kpi', { hasText: /^Open hedge requests/ }).locator('b')).toHaveText('1');
  await expect(page.locator('.fx-kpi', { hasText: /^Open forwards/ }).locator('b')).toHaveText('1');
  await expect(page.locator('.fx-kpi', { hasText: /^Rejected/ }).locator('b')).toHaveText('0');
  await expect(page.getByLabel('Request pipeline').locator('.fx-bar-row')).toHaveCount(1);
});
