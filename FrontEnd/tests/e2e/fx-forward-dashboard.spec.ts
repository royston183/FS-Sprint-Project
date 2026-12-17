import { expect, test } from '@playwright/test';
import { signIn } from './support';

// RP003 Forward Dashboard on the requests read from SAP (OData V2 ZFS_ST_SRV and ZFS_ST_NEW_SRV, read only). The SAP stub
// (fx-sap-stub.ts) holds three open forwards: HSBC USD 2,000,000 in 10 days (Deal Confirmed), MUFG USD 500,000 five days
// past its value date (Forward Deal Created) and Citi JPY 90,000,000 in 400 days (MT300 Recieved From Bank).
test.beforeEach(async ({ page }) => {
  await signIn(page);
  await expect(page.getByRole('heading', { level: 1, name: 'Welcome, Front Office User' })).toBeVisible({ timeout: 30_000 });
  await page.locator('a.tile', { hasText: 'Forward Dashboard' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Forward Dashboard' })).toBeVisible();
});

test('shows the counts of the open forwards from live SAP data', async ({ page }) => {
  await expect(page.locator('.fx-id')).toHaveText('RP003');
  await expect(page.getByText('Live SAP data (read only).', { exact: false }).first()).toBeVisible();
  await expect(page.locator('.fx-kpi', { hasText: 'Open forwards' }).locator('b')).toHaveText('3');
  await expect(page.locator('.fx-kpi', { hasText: 'Value date within 30 days' }).locator('b')).toHaveText('1');
  await expect(page.locator('.fx-kpi', { hasText: 'Past value date' }).locator('b')).toHaveText('1');
  await expect(page.locator('.fx-kpi', { hasText: 'Confirmed by the bank' }).locator('b')).toHaveText('1');
  await expect(page.locator('.fx-kpi', { hasText: 'To correct' }).locator('b')).toHaveText('0');
  await expect(page.locator('.fx-kpi', { hasText: 'Banks' }).locator('b')).toHaveText('3');
});

test('breaks the forwards down by maturity, status, bank and currency without adding currencies together', async ({ page }) => {
  const ladder = page.getByLabel('Maturity ladder');
  await expect(ladder.locator('.fx-bar-row', { hasText: 'Past value date' })).toContainText('USD 5,00,000.00');
  await expect(ladder.locator('.fx-bar-row', { hasText: '0 to 30 days' }).locator('.fx-bar-count')).toHaveText('1');
  await expect(ladder.locator('.fx-bar-row', { hasText: 'Over 180 days' })).toContainText('JPY 9,00,00,000.00');
  await expect(ladder.locator('.fx-bar-row', { hasText: '31 to 90 days' }).locator('.fx-bar-count')).toHaveText('0');
  await expect(page.getByLabel('By status').locator('.fx-bar-row', { hasText: 'Deal Confirmed' })).toBeVisible();
  await expect(page.getByLabel('By bank').locator('.fx-bar-row', { hasText: 'HSBC' })).toContainText('USD 20,00,000.00');
  const usd = page.getByLabel('By currency').locator('.fx-bar-row', { hasText: 'USD' });
  await expect(usd.locator('.fx-bar-count')).toHaveText('2');
  await expect(usd).toContainText('Buy 1 · Sell 1');
});

test('lists the next forwards to fall due and opens Open Forwards', async ({ page }) => {
  const rows = page.getByLabel('Next forwards to fall due').locator('tbody tr');
  await expect(rows).toHaveCount(2);
  await expect(rows.nth(0)).toContainText('40000001');
  await expect(rows.nth(1)).toContainText('40000003');
  await expect(page.getByLabel('Next forwards to fall due')).not.toContainText('40000002');
  await page.getByRole('button', { name: 'Open Forwards' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Open Forwards' })).toBeVisible();
});

test('the selection narrows the whole dashboard', async ({ page }) => {
  await page.locator('label.field').filter({ has: page.getByText('Bank', { exact: true }) }).locator('select').selectOption({ label: 'HSBC' });
  await expect(page.locator('.fx-kpi', { hasText: 'Open forwards' }).locator('b')).toHaveText('1');
  await expect(page.locator('.fx-kpi', { hasText: 'Past value date' }).locator('b')).toHaveText('0');
  await expect(page.getByLabel('By currency')).not.toContainText('JPY');
  await expect(page.getByLabel('Next forwards to fall due').locator('tbody tr')).toHaveCount(1);
});
