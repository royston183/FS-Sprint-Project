import { expect, test } from '@playwright/test';
import { signIn } from './support';

// FO002 Deal Approver (SAP program ZFS_ST_M027) on the requests read from SAP (OData V2 ZFS_ST_BU_REQ_SRV, read only).
// The SAP stub of the tests (fx-sap-stub.ts) holds 0000000001 (Request Created), 0000000002 (Request Confirmed), 0000000003 (Sent For correction).
test.beforeEach(async ({ page }) => {
  await signIn(page);
  await expect(page.getByRole('heading', { level: 1, name: 'Welcome, Front Office User' })).toBeVisible();
  await page.locator('a.tile', { hasText: 'Deal Approver' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Deal Approver' })).toBeVisible();
});

test('the list opens on the requests waiting for approval and can show every status', async ({ page }) => {
  await expect(page.locator('.fx-id')).toHaveText('FO002');
  await expect(page.getByText('Live SAP data (read only).', { exact: false }).first()).toBeVisible();
  await expect(page.getByText('Mock data.', { exact: false })).toHaveCount(0);
  await expect(page.locator('.fx-table tbody tr')).toHaveCount(1);
  await expect(page.locator('.fx-table tbody tr')).toContainText('0000000001');
  await expect(page.getByRole('button', { name: 'Approve selected' })).toBeDisabled();
  await page.getByRole('tab', { name: /All/ }).click();
  await expect(page.locator('.fx-table tbody tr')).toHaveCount(3);
  await expect(page.getByLabel('Select request 0000000002')).toHaveCount(0);
});

test('approving a selected request stays off until SAP saving is approved, and the request is not changed', async ({ page }) => {
  await page.getByLabel('Select request 0000000001').check();
  await page.getByRole('button', { name: 'Approve selected' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('Approve 1 request(s)');
  await dialog.getByLabel('Comment (optional)').fill('Within limit.');
  await dialog.getByRole('button', { name: 'Approve requests' }).click();
  await expect(dialog).toContainText('Saving to SAP is not switched on yet');
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.locator('.fx-table tbody tr')).toHaveCount(1);
  await expect(page.locator('.fx-table tbody tr')).toContainText('Request Created');
});

test('sending a request for correction from its pop-up stays off until SAP saving is approved', async ({ page }) => {
  await page.getByRole('button', { name: 'Open request 0000000001' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Send for correction' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('Send 1 request(s) for correction');
  await dialog.getByLabel('Correction remark (optional)').fill('Please check the value date.');
  await dialog.getByRole('button', { name: 'Send for correction' }).click();
  await expect(dialog).toContainText('Saving to SAP is not switched on yet');
});

test('a request opens as a display pop-up with its details read from SAP', async ({ page }) => {
  await page.getByRole('tab', { name: /All/ }).click();
  await page.getByRole('button', { name: 'Open request 0000000003' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('BU Request 0000000003');
  await expect(dialog).toContainText('Correction remark: Please check the Value Date against the exposure.');
  await expect(dialog).toContainText('not read from SAP yet');
  await expect(dialog.getByRole('button', { name: 'Approve', exact: true })).toHaveCount(0);
  await dialog.locator('button.secondary', { hasText: 'Close' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});
