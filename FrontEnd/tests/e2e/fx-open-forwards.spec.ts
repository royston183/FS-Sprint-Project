import { expect, test } from '@playwright/test';
import { signIn } from './support';

// RP001 Open Forwards on the requests read from SAP (OData V2 ZFS_ST_SRV and ZFS_ST_NEW_SRV, read only). The SAP stub
// (fx-sap-stub.ts) holds six requests: three open forwards, one terminated deal, one still at 360T and one without a deal.
test.beforeEach(async ({ page }) => {
  await signIn(page);
  await expect(page.getByRole('heading', { level: 1, name: 'Welcome, Front Office User' })).toBeVisible({ timeout: 30_000 });
  await page.locator('a.tile', { hasText: 'Open Forwards' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Open Forwards' })).toBeVisible();
});

test('lists only the open forwards, nearest value date first, from live SAP data', async ({ page }) => {
  await expect(page.locator('.fx-id')).toHaveText('RP001');
  await expect(page.getByText('Live SAP data (read only).', { exact: false }).first()).toBeVisible();
  const rows = page.locator('.fx-table tbody tr');
  await expect(rows).toHaveCount(3);
  await expect(rows.nth(0)).toContainText('40000002');
  await expect(rows.nth(1)).toContainText('40000001');
  await expect(rows.nth(2)).toContainText('40000003');
  await expect(page.locator('.fx-table')).not.toContainText('40000004');
  await expect(page.locator('.fx-table')).not.toContainText('1000000005');
});

test('shows the bank names, the counts and the open amount per currency', async ({ page }) => {
  const rows = page.locator('.fx-table tbody tr');
  await expect(rows.nth(1)).toContainText('HSBC');
  await expect(rows.nth(0)).toContainText('MUFG Bank Ltd');
  await expect(page.locator('.fx-kpi', { hasText: 'Past value date' }).locator('b')).toHaveText('1');
  await expect(page.locator('.fx-kpi', { hasText: 'Value date within 30 days' }).locator('b')).toHaveText('1');
  const totals = page.getByLabel('Open amount by currency');
  // The template groups digits the Indian way (lakh, crore).
  await expect(totals).toContainText('USD 25,00,000.00 (2)');
  await expect(totals).toContainText('JPY 9,00,00,000.00 (1)');
});

test('the filters narrow the list and the totals', async ({ page }) => {
  // A select's options join its label name, so the filters are found by the label text.
  const filter = (name: string) => page.locator('label.field').filter({ has: page.getByText(name, { exact: true }) }).locator('select');
  await filter('Buy / Sell').selectOption('SELL');
  await expect(page.locator('.fx-table tbody tr')).toHaveCount(1);
  await expect(page.locator('.fx-table tbody tr')).toContainText('40000002');
  await filter('Buy / Sell').selectOption('');
  await filter('Bank').selectOption({ label: 'Citi Bank' });
  await expect(page.locator('.fx-table tbody tr')).toHaveCount(1);
  await expect(page.getByLabel('Open amount by currency')).toContainText('JPY');
  await filter('Bank').selectOption('');
  await page.getByPlaceholder(/Deal number/).fill('zzz');
  await expect(page.getByText('No open forwards match the selection.')).toBeVisible();
});
