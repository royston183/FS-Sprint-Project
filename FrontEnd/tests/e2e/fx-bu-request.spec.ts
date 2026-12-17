import { expect, test, type Page } from '@playwright/test';
import { signIn } from './support';

// FO001 BU Request Screen (SAP program ZFS_ST_M001) on the requests read from SAP (OData V2 ZFS_ST_BU_REQ_SRV, read only).
// The SAP stub of the tests (fx-sap-stub.ts) holds 0000000003 (Sent For correction), 0000000002 (Request Confirmed), 0000000001 (Request Created).
test.beforeEach(async ({ page }) => {
  await signIn(page);
  await expect(page.getByRole('heading', { level: 1, name: 'Welcome, Front Office User' })).toBeVisible();
  await page.locator('a.tile', { hasText: 'BU Request Screen' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'BU Request Screen' })).toBeVisible();
});

async function fillRequest(page: Page, amount: string) {
  await page.getByLabel('Business Unit', { exact: true }).selectOption('STE-CA');
  await page.getByLabel('Value Date', { exact: true }).fill('2099-03-10');
  await page.getByLabel('Curr1', { exact: true }).selectOption('USD');
  await page.getByLabel('Curr2', { exact: true }).selectOption('SGD');
  await page.getByLabel('Buy / Sell', { exact: true }).selectOption('BUY');
  await page.getByLabel('Trade Value', { exact: true }).fill(amount);
  await page.getByLabel('Trade Value', { exact: true }).press('Enter');
}

test('the list shows the requests read from SAP with their status, filters by status tab and search', async ({ page }) => {
  await expect(page.locator('.fx-id')).toHaveText('FO001');
  await expect(page.getByText('Live SAP data (read only).', { exact: false }).first()).toBeVisible();
  await expect(page.getByText('Mock data.', { exact: false })).toHaveCount(0);
  await expect(page.locator('.fx-table tbody tr')).toHaveCount(3);
  await expect(page.locator('.fx-table tbody tr').first()).toContainText('Sent For correction');
  await expect(page.locator('.fx-table tbody tr').first()).toContainText('25,00,000.00');
  await page.getByRole('tab', { name: /Request Confirmed/ }).click();
  await expect(page.locator('.fx-table tbody tr')).toHaveCount(1);
  await expect(page.locator('.fx-table tbody tr')).toContainText('0000000002');
  await page.getByRole('tab', { name: /All/ }).click();
  await page.getByLabel('Search').fill('STE-MAR');
  await expect(page.locator('.fx-table tbody tr')).toHaveCount(1);
});

test('a new request is validated with the SAP texts; saving to SAP stays off until it is approved', async ({ page }) => {
  await page.getByRole('button', { name: 'New BU Request' }).click();
  await expect(page).toHaveURL(/\/front-office\/bu-request\?new=1$/);
  await page.getByRole('button', { name: 'Submit request' }).click();
  await expect(page.getByRole('alert').first()).toContainText('Unable to create request. Business Unit is mandatory.');
  await fillRequest(page, '1M');
  await expect(page.getByLabel('Trade Value', { exact: true })).toHaveValue('10,00,000.00');
  await page.getByRole('button', { name: 'Submit request' }).click();
  await expect(page.getByRole('alert').first()).toContainText('Saving to SAP is not switched on yet');
});

test('a request sent for correction opens from SAP with its remark; resubmitting stays off until approved', async ({ page }) => {
  await page.getByRole('button', { name: 'Open request 0000000003' }).click();
  await expect(page).toHaveURL(/\?open=0000000003$/);
  await expect(page.getByText('Correction remark:', { exact: false })).toBeVisible();
  await expect(page.getByText('Please check the Value Date against the exposure.')).toBeVisible();
  await page.getByLabel('Value Date', { exact: true }).fill('2099-04-10');
  await page.getByRole('button', { name: 'Resubmit for approval' }).click();
  await expect(page.getByRole('alert').first()).toContainText('Saving to SAP is not switched on yet');
});

test('a confirmed request opens for display only', async ({ page }) => {
  await page.getByRole('button', { name: 'Open request 0000000002' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'BU Request 0000000002' })).toBeVisible();
  await expect(page.getByText('Only a request that was sent for correction (status 03) can be changed.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Resubmit for approval' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Back to requests' }).click();
  await expect(page.locator('.fx-table tbody tr')).toHaveCount(3);
});

test('a request that SAP does not have says so', async ({ page }) => {
  await page.goto('/front-office/bu-request?open=0000000099');
  await expect(page.getByRole('alert')).toContainText('BU Request 0000000099 does not exist.');
});

test('only a PDF can be attached', async ({ page }) => {
  await page.getByRole('button', { name: 'New BU Request' }).click();
  await fillRequest(page, '500K');
  await page.getByLabel('Attach PDF documents').setInputFiles({ name: 'note.pdf', mimeType: 'text/plain', buffer: Buffer.from('not a pdf') });
  await page.getByRole('button', { name: 'Submit request' }).click();
  await expect(page.getByRole('alert').first()).toContainText('note.pdf is not a PDF document.');
});
