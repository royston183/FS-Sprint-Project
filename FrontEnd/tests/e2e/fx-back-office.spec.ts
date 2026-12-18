import { expect, test, type Page } from '@playwright/test';
import { signIn } from './support';

// BO002 Deal Creation on the hedges read from SAP (OData V2 ZFS_ST_SRV) and the banks of ZFS_ST_NEW_SRV. The SAP stand-in
// (fx-sap-stub.ts, BO_HEDGE_ROWS) holds 0000000201 and 0000000202 (05 Sent to 360T), 0000000203 (06 Sent for Deal
// Creation), 0000000204 (07, deal exists) and 0000000205 (02). The stand-in only reads: no test creates a deal.
const rows = (page: Page) => page.locator('.fx-table tbody tr');

test.beforeEach(async ({ page }) => {
  // A missing element fails after 10 s with its name, instead of waiting out the whole test.
  page.setDefaultTimeout(10_000);
  await signIn(page, undefined, 'Back Office User');
  await expect(page.getByRole('heading', { level: 1, name: 'Welcome, Back Office User' })).toBeVisible();
});

test('a Back Office user opens Deal Creation from the sidebar', async ({ page }) => {
  const rail = page.locator('.sidebar');
  await rail.hover();
  const section = rail.getByRole('button', { name: 'Back Office' });
  if ((await section.getAttribute('aria-expanded')) !== 'true') await section.click();
  await rail.getByRole('link', { name: 'Deal Creation', exact: true }).click();
  await expect(page).toHaveURL(/\/back-office\/deal-creation$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Deal Creation' })).toBeVisible();
  await expect(page.locator('.fx-id')).toHaveText('BO002');
  await expect(page.locator('.fx-placeholder')).toHaveCount(0);
});

test('Deal Creation lists the hedges waiting for their deal from SAP, with tabs and filters', async ({ page }) => {
  await page.goto('/back-office/deal-creation');
  await expect(page.getByText('Live SAP data (read only).', { exact: false })).toBeVisible();
  await expect(rows(page)).toHaveCount(3);
  await expect(rows(page).first()).toContainText('0000000202');
  await expect(page.locator('.fx-kpi', { hasText: 'Waiting for a deal' }).locator('b')).toHaveText('3');
  await expect(page.locator('.fx-kpi', { hasText: 'Sent to 360T' }).locator('b')).toHaveText('2');
  await expect(page.locator('.fx-kpi', { hasText: 'Value date passed' })).toBeVisible();

  await page.getByRole('tab', { name: /Sent for Deal Creation/ }).click();
  await expect(rows(page)).toHaveCount(1);
  await expect(rows(page)).toContainText('0000000203');
  await page.getByRole('tab', { name: /All/ }).click();
  await page.locator('.fx-toolbar label.field').filter({ has: page.getByText('Currency', { exact: true }) }).locator('select').selectOption('EUR');
  await expect(rows(page)).toHaveCount(1);
  await expect(rows(page)).toContainText('0000000202');
});

test('Bank Settlement lists the open forwards with their bank from SAP, filters by bank and offers no settlement yet', async ({ page }) => {
  const writes: string[] = [];
  page.on('request', r => { if (r.method() !== 'GET' && r.method() !== 'OPTIONS' && r.url().includes('/sap/')) writes.push(r.url()); });
  const rail = page.locator('.sidebar');
  await rail.hover();
  const section = rail.getByRole('button', { name: 'Back Office' });
  if ((await section.getAttribute('aria-expanded')) !== 'true') await section.click();
  await rail.getByRole('link', { name: 'Bank Settlement', exact: true }).click();
  await expect(page).toHaveURL(/\/back-office\/bank-settlement$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Bank Settlement' })).toBeVisible();
  await expect(page.locator('.fx-id')).toHaveText('BO001');
  await expect(page.locator('.fx-placeholder')).toHaveCount(0);
  await expect(page.getByText('Live SAP data (read only).', { exact: false })).toBeVisible();

  // Value date order: 0000000209, 0000000206 (both past), 0000000208, 0000000204; the terminated 0000000207 and the hedge without a deal are not listed.
  await expect(rows(page)).toHaveCount(4);
  await expect(rows(page).first()).toContainText('0000000209');
  await expect(rows(page).first()).toContainText('Test Bank Four');
  await expect(page.locator('.fx-kpi', { hasText: 'Open forwards' }).locator('b')).toHaveText('4');
  await expect(page.locator('.fx-kpi', { hasText: 'Past value date' }).locator('b')).toHaveText('2');
  await expect(page.locator('.fx-kpi', { hasText: 'Confirmed' }).locator('b')).toHaveText('1');

  await page.locator('.fx-toolbar label.field').filter({ has: page.getByText('Bank', { exact: true }) }).locator('select').selectOption('Test Bank One');
  await expect(rows(page)).toHaveCount(1);
  await expect(rows(page)).toContainText('0000000204');

  await expect(page.getByRole('button', { name: 'Settle forward' })).toBeDisabled();
  expect(writes).toEqual([]);
});

test('Forward Error Correction lists the deals sent back for correction from SAP, with tabs, and offers no correction yet', async ({ page }) => {
  const writes: string[] = [];
  page.on('request', r => { if (r.method() !== 'GET' && r.method() !== 'OPTIONS' && r.url().includes('/sap/')) writes.push(r.url()); });
  const rail = page.locator('.sidebar');
  await rail.hover();
  const section = rail.getByRole('button', { name: 'Back Office' });
  if ((await section.getAttribute('aria-expanded')) !== 'true') await section.click();
  await rail.getByRole('link', { name: 'Forward Error Correction', exact: true }).click();
  await expect(page).toHaveURL(/\/back-office\/forward-error-correction$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Forward Error Correction' })).toBeVisible();
  await expect(page.locator('.fx-id')).toHaveText('BO003');
  await expect(page.locator('.fx-placeholder')).toHaveCount(0);
  await expect(page.getByText('Live SAP data (read only).', { exact: false })).toBeVisible();

  // Only status 11 with a deal, as ZFS_ST_M011 selects: 0000000208. 0000000209 (status 12) is not listed.
  await expect(rows(page)).toHaveCount(1);
  await expect(rows(page).first()).toContainText('0000000208');
  await expect(rows(page).first()).toContainText('Sent For correction');
  await expect(page.locator('.fx-table tbody')).not.toContainText('0000000209');
  await expect(page.locator('.fx-kpi', { hasText: 'Deals to correct' }).locator('b')).toHaveText('1');
  await expect(page.locator('.fx-kpi', { hasText: 'Past value date' }).locator('b')).toHaveText('0');

  await expect(page.getByRole('tab', { name: /MT300 incorrect/ })).toHaveCount(0);
  await page.getByRole('tab', { name: /Sent for correction/ }).click();
  await expect(rows(page)).toHaveCount(1);
  await expect(rows(page)).toContainText('0000000208');

  await expect(page.getByRole('button', { name: 'Correct deal' })).toBeDisabled();
  expect(writes).toEqual([]);
});

test('Termination lists the terminated deals from SAP, with tabs, and offers no posting yet', async ({ page }) => {
  const writes: string[] = [];
  page.on('request', r => { if (r.method() !== 'GET' && r.method() !== 'OPTIONS' && r.url().includes('/sap/')) writes.push(r.url()); });
  const rail = page.locator('.sidebar');
  await rail.hover();
  const section = rail.getByRole('button', { name: 'Back Office' });
  if ((await section.getAttribute('aria-expanded')) !== 'true') await section.click();
  await rail.getByRole('link', { name: 'Termination', exact: true }).click();
  await expect(page).toHaveURL(/\/back-office\/termination$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Termination' })).toBeVisible();
  await expect(page.locator('.fx-id')).toHaveText('BO004');
  await expect(page.locator('.fx-placeholder')).toHaveCount(0);
  await expect(page.getByText('Live SAP data (read only).', { exact: false })).toBeVisible();

  // Status 07 to 14 with a deal, as ZFS_ST_M015 selects, by deal number: 0000000204, 206, 207, 208, 209. 0000000210 (15) is not listed.
  await expect(rows(page)).toHaveCount(5);
  await expect(rows(page).first()).toContainText('0000000204');
  await expect(rows(page).first()).toContainText('Forward Deal Created');
  await expect(page.locator('.fx-table tbody')).not.toContainText('0000000210');
  await expect(page.locator('.fx-kpi', { hasText: 'Deals' }).first().locator('b')).toHaveText('5');
  await expect(page.locator('.fx-kpi', { hasText: 'Open deals' }).locator('b')).toHaveText('4');
  await expect(page.locator('.fx-kpi', { hasText: 'CANC sent to bank' }).locator('b')).toHaveText('0');
  await expect(page.locator('.fx-kpi', { hasText: 'Terminated' }).locator('b')).toHaveText('1');

  await page.getByRole('tab', { name: /^Terminated/ }).click();
  await expect(rows(page)).toHaveCount(1);
  await expect(rows(page)).toContainText('0000000207');
  await page.getByRole('tab', { name: /Open deals/ }).click();
  await expect(rows(page)).toHaveCount(4);

  await expect(page.getByRole('button', { name: 'Post termination' })).toBeDisabled();
  expect(writes).toEqual([]);
});

test('MTM shows no sample rows and names what SAP must offer first', async ({ page }) => {
  const writes: string[] = [];
  page.on('request', r => { if (r.method() !== 'GET' && r.method() !== 'OPTIONS' && r.url().includes('/sap/')) writes.push(r.url()); });
  const rail = page.locator('.sidebar');
  await rail.hover();
  const section = rail.getByRole('button', { name: 'Back Office' });
  if ((await section.getAttribute('aria-expanded')) !== 'true') await section.click();
  await rail.getByRole('link', { name: 'MTM', exact: true }).click();
  await expect(page).toHaveURL(/\/back-office\/mtm$/);
  await expect(page.getByRole('heading', { level: 1, name: 'MTM' })).toBeVisible();
  await expect(page.locator('.fx-id')).toHaveText('BO005');
  await expect(page.locator('.fx-role-tag')).toContainText('ZFS_ST_M010');
  await expect(page.locator('.fx-placeholder')).toHaveCount(0);
  await expect(page.getByRole('alert')).toContainText('cannot show SAP records yet');
  await expect(page.getByRole('region', { name: 'MTM: missing SAP service' })).toContainText('What SAP must offer first');
  await expect(rows(page)).toHaveCount(0);
  expect(writes).toEqual([]);
});

test('Payment Monitor lists the forward deals with their settlement status from SAP, filters them and changes nothing', async ({ page }) => {
  const writes: string[] = [];
  page.on('request', r => { if (r.method() !== 'GET' && r.method() !== 'OPTIONS' && r.url().includes('/sap/')) writes.push(r.url()); });
  const rail = page.locator('.sidebar');
  await rail.hover();
  const section = rail.getByRole('button', { name: 'Back Office' });
  if ((await section.getAttribute('aria-expanded')) !== 'true') await section.click();
  await rail.getByRole('link', { name: 'Payment Monitor', exact: true }).click();
  await expect(page).toHaveURL(/\/back-office\/payment-monitor$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Payment Monitor' })).toBeVisible();
  await expect(page.locator('.fx-id')).toHaveText('BO006');
  await expect(page.locator('.fx-placeholder')).toHaveCount(0);
  await expect(page.getByText('Live SAP data (read only).', { exact: false })).toBeVisible();
  await expect(page.getByText('SAP exposes no payment documents', { exact: false })).toBeVisible();

  // By value date: 40000013 (fully processed), 40000011 (open, past), 40000012 (partly processed).
  await expect(rows(page)).toHaveCount(3);
  await expect(rows(page).first()).toContainText('40000013');
  await expect(page.locator('.fx-kpi', { hasText: 'Deals' }).first().locator('b')).toHaveText('3');
  await expect(page.locator('.fx-kpi', { hasText: 'Partly processed' }).locator('b')).toHaveText('1');
  await expect(page.locator('.fx-kpi', { hasText: 'Value date passed' }).locator('b')).toHaveText('1');

  await page.getByRole('tab', { name: /Partly processed/ }).click();
  await expect(rows(page)).toHaveCount(1);
  await expect(rows(page)).toContainText('40000012');
  await expect(rows(page)).toContainText('15,00,000 USD');
  await page.getByRole('tab', { name: /All/ }).click();
  await page.locator('.fx-toolbar label.field').filter({ has: page.getByText('Bank', { exact: true }) }).locator('select').selectOption('Test Bank One');
  await expect(rows(page)).toHaveCount(2);
  expect(writes).toEqual([]);
});

test('Create deal stays off until the SAP write is approved, a status 06 hedge cannot be selected, and nothing is sent', async ({ page }) => {
  const writes: string[] = [];
  page.on('request', r => { if (r.method() !== 'GET' && r.method() !== 'OPTIONS' && r.url().includes('/sap/')) writes.push(r.url()); });
  await page.goto('/back-office/deal-creation');
  await expect(rows(page)).toHaveCount(3);
  const create = page.getByRole('button', { name: 'Create deal' });
  await expect(create).toBeDisabled();
  await expect(page.getByText('enabled only after you approve the SAP Quality write', { exact: false })).toBeVisible();
  await expect(page.getByRole('radio', { name: 'Select hedge 0000000203' })).toBeDisabled();

  await page.getByRole('radio', { name: 'Select hedge 0000000201' }).check();
  await expect(page.getByText('Selected: hedge 0000000201')).toBeVisible();
  await expect(page.getByLabel('Spot rate')).toHaveValue('84.1000');
  const bank = page.getByRole('group', { name: 'SAP actions' }).locator('select');
  await expect(bank).toContainText('HSBC');
  await page.getByLabel('Forward rate').fill('84.5500');
  await bank.selectOption({ label: 'HSBC' });
  await expect(create).toBeDisabled();
  await expect(page.getByText('ZFS_ST_M004 also sets the valuation class', { exact: false })).toBeVisible();

  await page.getByRole('button', { name: 'Open hedge 0000000203' }).click();
  await expect(page).toHaveURL(/\?open=0000000203$/);
  await expect(page.getByRole('dialog')).toContainText('Sent for Deal Creation');
  await page.getByRole('dialog').locator('button.secondary', { hasText: 'Close' }).click();
  await expect(page).toHaveURL(/\/back-office\/deal-creation$/);
  expect(writes).toEqual([]);
});
