import { expect, test } from '@playwright/test';
import { signIn } from './support';

// RP005 NOP (Net Open Position) on the requests read from SAP (OData V2 ZFS_ST_SRV, read only). The SAP stub (fx-sap-stub.ts)
// holds three open forwards: USD 2,000,000 Buy in 10 days (STE-CA), USD 500,000 Sell five days past its value date (STE-DPS)
// and JPY 90,000,000 Buy in 400 days (STE-MAR).
test.beforeEach(async ({ page }) => {
  await signIn(page);
  await expect(page.getByRole('heading', { level: 1, name: 'Welcome, Front Office User' })).toBeVisible({ timeout: 30_000 });
  await page.locator('a.tile', { hasText: 'NOP (Net Open Position)' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'NOP (Net Open Position)' })).toBeVisible();
});

test('gives the bought minus the sold amount per currency, never across currencies', async ({ page }) => {
  await expect(page.locator('.fx-id')).toHaveText('RP005');
  await expect(page.getByText('Live SAP data (read only).', { exact: false }).first()).toBeVisible();
  const table = page.getByLabel('Net open position by currency');
  await expect(table.locator('tbody tr')).toHaveCount(2);
  const usd = table.locator('tbody tr', { hasText: 'USD' });
  await expect(usd).toContainText('20,00,000.00');
  await expect(usd).toContainText('5,00,000.00');
  await expect(usd).toContainText('15,00,000.00');
  await expect(usd).toContainText('Long');
  await expect(table.locator('tbody tr', { hasText: 'JPY' })).toContainText('9,00,00,000.00');
  await expect(page.locator('.fx-kpi', { hasText: /^Currencies/ }).locator('b')).toHaveText('2');
  await expect(page.locator('.fx-kpi', { hasText: /^Long/ }).locator('b')).toHaveText('2');
  await expect(page.locator('.fx-kpi', { hasText: /^Short/ }).locator('b')).toHaveText('0');
});

test('the business unit shows a short position when only a sale is open', async ({ page }) => {
  await page.locator('label.field').filter({ has: page.getByText('Business Unit', { exact: true }) }).locator('select').selectOption('STE-DPS');
  const rows = page.getByLabel('Net open position by currency').locator('tbody tr');
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText('-5,00,000.00');
  await expect(rows.first()).toContainText('Short');
  await expect(page.locator('.fx-kpi', { hasText: /^Short/ }).locator('b')).toHaveText('1');
});

test('the value date horizon leaves out the forwards that fall due later', async ({ page }) => {
  await page.locator('label.field').filter({ has: page.getByText('Value Date', { exact: true }) }).locator('select').selectOption({ label: 'Within 30 days' });
  await expect(page.locator('.fx-kpi', { hasText: /^Open forwards/ }).locator('b')).toHaveText('2');
  const rows = page.getByLabel('Net open position by currency').locator('tbody tr');
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText('USD');
  await expect(page.getByLabel('Net open position by currency')).not.toContainText('JPY');
});

test('opens Open Forwards from the position table', async ({ page }) => {
  await page.getByRole('button', { name: 'Open Forwards' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Open Forwards' })).toBeVisible();
});
