import { expect, test, type Page } from '@playwright/test';
import { signIn } from './support';

// The Mid Office screens on the hedges read from SAP (OData V2 ZFS_ST_SRV, read only). The SAP stand-in of the tests
// (fx-sap-stub.ts, MO_HEDGE_ROWS) holds 0000000101 and 0000000102 (02 Request Confirmed), 0000000103 (07 Forward Deal
// Created), 0000000104 (09 MT300 received), 0000000105 (10 Deal Confirmed), 0000000106 (14 Deal Terminated) and
// 0000000107 (01 Request Created). No test sends to 360T, confirms a deal or posts a settlement: the stand-in only reads.
const SCREENS = [
  { name: 'Send Request to 360T', id: 'MO001', url: /\/mid-office\/send-request-360t$/ },
  { name: 'Forward Deal Confirmation', id: 'MO002', url: /\/mid-office\/forward-deal-confirmation$/ },
  { name: 'Termination Confirmation', id: 'MO003', url: /\/mid-office\/termination-confirmation$/ },
  { name: 'MO Monitor', id: 'MO004', url: /\/mid-office\/mo-monitor$/ },
  { name: 'Forward Settlement', id: 'MO005', url: /\/mid-office\/forward-settlement$/ },
  { name: 'Forward Settlement Confirmation', id: 'MO006', url: /\/mid-office\/forward-settlement-confirmation$/ }
];

const rows = (page: Page) => page.locator('.fx-table tbody tr');

test.beforeEach(async ({ page }) => {
  await signIn(page, undefined, 'Mid Office User');
  await expect(page.getByRole('heading', { level: 1, name: 'Welcome, Mid Office User' })).toBeVisible();
});

test('a Mid Office user opens all six Mid Office screens from the sidebar', async ({ page }) => {
  const rail = page.locator('.sidebar');
  for (const screen of SCREENS) {
    await rail.hover();
    const section = rail.getByRole('button', { name: 'Mid Office' });
    if ((await section.getAttribute('aria-expanded')) !== 'true') await section.click();
    await rail.getByRole('link', { name: screen.name, exact: true }).click();
    await expect(page).toHaveURL(screen.url);
    await expect(page.getByRole('heading', { level: 1, name: screen.name })).toBeVisible();
    await expect(page.locator('.fx-id')).toHaveText(screen.id);
    await expect(page.locator('.fx-placeholder')).toHaveCount(0);
    await expect(page.getByText('Mock data', { exact: false })).toHaveCount(0);
  }
});

test('Send Request to 360T lists the confirmed requests, filters them and opens one read only', async ({ page }) => {
  await page.goto('/mid-office/send-request-360t');
  await expect(page.getByText('Live SAP data (read only).', { exact: false })).toBeVisible();
  await expect(rows(page)).toHaveCount(2);
  await expect(rows(page).first()).toContainText('0000000102');
  await expect(page.locator('.fx-kpi', { hasText: 'Ready to send' }).locator('b')).toHaveText('2');
  await expect(page.locator('.fx-kpi', { hasText: 'Value date passed' }).locator('b')).toHaveText('1');

  const toolbar = page.locator('.fx-toolbar');
  await toolbar.getByLabel('Currency', { exact: true }).selectOption('EUR');
  await expect(rows(page)).toHaveCount(1);
  await expect(rows(page)).toContainText('0000000102');
  await toolbar.getByLabel('Value Date from').fill('2027-01-01');
  await expect(page.getByText('No hedges match the selection.')).toBeVisible();
  await toolbar.getByLabel('Value Date to').fill('2026-12-31');
  await expect(page.locator('.fx-inline-error')).toHaveText('Value Date from must not be after Value Date to.');
  await toolbar.getByRole('button', { name: 'Clear' }).click();
  await expect(rows(page)).toHaveCount(2);

  await page.getByRole('button', { name: 'Open hedge 0000000101' }).click();
  await expect(page).toHaveURL(/\?open=0000000101$/);
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('Hedge 0000000101');
  await expect(dialog).toContainText('Request Confirmed');
  await expect(dialog.getByRole('button', { name: /Send to 360T/ })).toHaveCount(0);
  await dialog.locator('button.secondary', { hasText: 'Close' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page).toHaveURL(/\/mid-office\/send-request-360t$/);
});

test('Send to 360T (Test) stays off until the SAP write is approved, the other SAP actions are unavailable, and nothing is sent', async ({ page }) => {
  const writes: string[] = [];
  page.on('request', r => { if (r.method() !== 'GET' && r.method() !== 'OPTIONS' && r.url().includes('/sap/')) writes.push(r.url()); });
  await page.goto('/mid-office/send-request-360t');
  await expect(rows(page)).toHaveCount(2);
  const send = page.getByRole('button', { name: 'Send to 360T (Test)' });
  await expect(send).toBeDisabled();
  await expect(page.getByText('enabled only after you approve the SAP Quality write', { exact: false })).toBeVisible();
  // The stand-in's $metadata of ZFS_ST_SRV declares MarkAsSent with HedgeId, as SAP does; the screen reads it and says so.
  await expect(page.getByText('The $metadata of ZFS_ST_SRV declares MarkAsSent with HedgeId (Edm.String, MaxLength 10)', { exact: false })).toBeVisible();
  await expect(page.getByText('transmits nothing to 360T', { exact: false })).toBeVisible();
  await page.getByRole('radio', { name: 'Select hedge 0000000101' }).check();
  await expect(page.getByText('Selected: hedge 0000000101')).toBeVisible();
  await expect(send).toBeDisabled();

  await page.goto('/mid-office/forward-deal-confirmation');
  await expect(rows(page)).toHaveCount(1);
  await expect(rows(page)).toContainText('0000000103');
  for (const label of ['Generate MT300', 'Confirm deal', 'Reject to Front Office']) await expect(page.getByRole('button', { name: label })).toBeDisabled();
  await page.getByRole('tab', { name: /All/ }).click();
  await expect(rows(page)).toHaveCount(3);

  await page.goto('/mid-office/termination-confirmation');
  await expect(rows(page)).toHaveCount(1);
  await expect(page.getByRole('button', { name: 'Confirm termination' })).toBeDisabled();
  expect(writes).toEqual([]);
});

test('the MO Monitor is read only and leads to the screen that works on a deal now', async ({ page }) => {
  await page.goto('/mid-office/mo-monitor');
  await expect(rows(page)).toHaveCount(4);
  await expect(page.getByRole('group', { name: 'SAP actions' })).toHaveCount(0);
  await page.getByRole('tab', { name: /Terminated/ }).click();
  await expect(rows(page)).toHaveCount(1);
  await expect(rows(page)).toContainText('0000000106');
  await page.getByRole('tab', { name: /All/ }).click();
  await page.getByRole('button', { name: 'Open hedge 0000000103' }).click();
  await page.getByRole('dialog').getByRole('link', { name: /Forward Deal Confirmation/ }).click();
  await expect(page).toHaveURL(/\/mid-office\/forward-deal-confirmation\?open=0000000103$/);
  await expect(page.getByRole('dialog')).toContainText('Hedge 0000000103');
});

test('Forward Settlement and its confirmation name the missing SAP service and show no sample rows', async ({ page }) => {
  for (const path of ['/mid-office/forward-settlement', '/mid-office/forward-settlement-confirmation']) {
    await page.goto(path);
    await expect(page.locator('.fx-form-error')).toContainText('SAP has no read service');
    await expect(page.getByText('What SAP must offer first')).toBeVisible();
    await expect(page.locator('.fx-table')).toHaveCount(0);
  }
});
