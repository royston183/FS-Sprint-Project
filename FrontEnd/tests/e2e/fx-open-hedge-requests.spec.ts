import { expect, test } from '@playwright/test';
import { signIn } from './support';

// RP002 Open Hedge Requests on the requests read from SAP (OData V2 ZFS_ST_SRV, read only). The SAP stub (fx-sap-stub.ts)
// holds eight requests: three without a deal in status 01, 02 and 05 are open; a rejected one (03) and the five with a
// deal are not.
test.beforeEach(async ({ page }) => {
  await signIn(page);
  await expect(page.getByRole('heading', { level: 1, name: 'Welcome, Front Office User' })).toBeVisible({ timeout: 30_000 });
  await page.locator('a.tile', { hasText: 'Open Hedge Requests' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Open Hedge Requests' })).toBeVisible();
});

test('lists only the requests that wait for a deal, nearest value date first, from live SAP data', async ({ page }) => {
  await expect(page.locator('.fx-id')).toHaveText('RP002');
  await expect(page.getByText('Live SAP data (read only).', { exact: false }).first()).toBeVisible();
  const rows = page.locator('.fx-table tbody tr');
  await expect(rows).toHaveCount(3);
  await expect(rows.nth(0)).toContainText('1000000007');
  await expect(rows.nth(1)).toContainText('1000000005');
  await expect(rows.nth(2)).toContainText('1000000006');
  await expect(page.locator('.fx-table')).not.toContainText('1000000008');
  await expect(page.locator('.fx-table')).not.toContainText('1000000001');
});

test('shows the counts per status and the open amount per currency', async ({ page }) => {
  await expect(page.locator('.fx-kpi', { hasText: 'Open requests' }).locator('b')).toHaveText('3');
  await expect(page.locator('.fx-kpi', { hasText: 'Request Created' }).locator('b')).toHaveText('1');
  await expect(page.locator('.fx-kpi', { hasText: 'Request Confirmed' }).locator('b')).toHaveText('1');
  await expect(page.locator('.fx-kpi', { hasText: 'At 360T or deal creation' }).locator('b')).toHaveText('1');
  const totals = page.getByLabel('Open amount by currency');
  // The template groups digits the Indian way (lakh, crore).
  await expect(totals).toContainText('USD 4,00,000.00 (2)');
  await expect(totals).toContainText('EUR 2,50,000.00 (1)');
});

test('the filters narrow the list and the totals', async ({ page }) => {
  // A select's options join its label name, so the filters are found by the label text.
  const filter = (name: string) => page.locator('label.field').filter({ has: page.getByText(name, { exact: true }) }).locator('select');
  await filter('Status').selectOption({ label: 'Request Created' });
  await expect(page.locator('.fx-table tbody tr')).toHaveCount(1);
  await expect(page.locator('.fx-table tbody tr')).toContainText('1000000007');
  await filter('Status').selectOption('');
  await filter('Buy / Sell').selectOption('SELL');
  await expect(page.locator('.fx-table tbody tr')).toHaveCount(1);
  await expect(page.getByLabel('Open amount by currency')).toContainText('EUR');
  await filter('Buy / Sell').selectOption('');
  await page.getByPlaceholder(/Request ID/).fill('zzz');
  await expect(page.getByText('No open hedge requests match the selection.')).toBeVisible();
});
