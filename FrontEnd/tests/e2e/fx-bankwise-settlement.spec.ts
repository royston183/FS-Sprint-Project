import { expect, test } from '@playwright/test';
import { signIn } from './support';

// RP004 Bankwise Settlement on the requests read from SAP (OData V2 ZFS_ST_SRV and ZFS_ST_NEW_SRV, read only). The SAP stub
// (fx-sap-stub.ts) holds three open forwards: HSBC USD 2,000,000 in 10 days (company 9990), MUFG USD 500,000 five days past its
// value date (company 9600) and Citi JPY 90,000,000 in 400 days (company 9990).
test.beforeEach(async ({ page }) => {
  await signIn(page);
  // The first page of a cold run compiles on demand: allow more than the default 5 s for it.
  await expect(page.getByRole('heading', { level: 1, name: 'Welcome, Front Office User' })).toBeVisible({ timeout: 30_000 });
  await page.locator('a.tile', { hasText: 'Bankwise Settlement' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Bankwise Settlement' })).toBeVisible();
});

test('counts the open forwards that settle per bank from live SAP data', async ({ page }) => {
  await expect(page.locator('.fx-id')).toHaveText('RP004');
  await expect(page.getByText('Live SAP data (read only).', { exact: false }).first()).toBeVisible();
  await expect(page.locator('.fx-kpi', { hasText: /^Banks/ }).locator('b')).toHaveText('3');
  await expect(page.locator('.fx-kpi', { hasText: /^Open forwards/ }).locator('b')).toHaveText('3');
  await expect(page.locator('.fx-kpi', { hasText: /^Settling in 7 days/ }).locator('b')).toHaveText('0');
  await expect(page.locator('.fx-kpi', { hasText: /^Settling in 8 to 30 days/ }).locator('b')).toHaveText('1');
  await expect(page.locator('.fx-kpi', { hasText: /^Past value date/ }).locator('b')).toHaveText('1');
  await expect(page.locator('.fx-kpi', { hasText: /^To correct/ }).locator('b')).toHaveText('0');
});

test('shows one row per bank with its amounts per currency', async ({ page }) => {
  const table = page.getByLabel('Settlement by bank');
  await expect(table.locator('tbody tr')).toHaveCount(3);
  await expect(table.locator('tbody tr', { hasText: 'HSBC' })).toContainText('20,00,000.00 USD');
  await expect(table.locator('tbody tr', { hasText: 'MUFG Bank Ltd' })).toContainText('5,00,000.00 USD');
  await expect(table.locator('tbody tr', { hasText: 'Citi Bank' })).toContainText('9,00,00,000.00 JPY');
  await expect(table.getByRole('columnheader', { name: 'Next 7 days' })).toBeVisible();
});

test('lists the forwards that settle in the next 30 days and opens Open Forwards', async ({ page }) => {
  const rows = page.getByLabel('Next settlements').locator('tbody tr');
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText('40000001');
  await expect(rows.first()).toContainText('HSBC');
  await page.getByRole('button', { name: 'Open Forwards' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Open Forwards' })).toBeVisible();
});

test('the company code narrows the banks and the counts', async ({ page }) => {
  await page.locator('label.field').filter({ has: page.getByText('Company Code', { exact: true }) }).locator('select').selectOption('9600');
  await expect(page.locator('.fx-kpi', { hasText: /^Open forwards/ }).locator('b')).toHaveText('1');
  await expect(page.locator('.fx-kpi', { hasText: /^Past value date/ }).locator('b')).toHaveText('1');
  await expect(page.getByLabel('Settlement by bank').locator('tbody tr')).toHaveCount(1);
  await expect(page.getByLabel('Settlement by bank')).not.toContainText('HSBC');
});
