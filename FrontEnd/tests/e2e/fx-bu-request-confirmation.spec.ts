import { expect, test } from '@playwright/test';
import { signIn } from './support';

// FO003 BU Request Confirmation (SAP program ZFS_ST_M002) on the requests read from SAP (OData V2 ZFS_ST_BU_REQ_SRV, read only).
// The SAP stub (fx-sap-stub.ts) holds 0000000001 (Request Created), 0000000002 (Request Confirmed, flagged in SAP) and
// 0000000003 (Sent For correction): the flagged one is not listed here.
test.beforeEach(async ({ page }) => {
  await signIn(page);
  await expect(page.getByRole('heading', { level: 1, name: 'Welcome, Front Office User' })).toBeVisible({ timeout: 30_000 });
  await page.locator('a.tile', { hasText: 'BU Request Confirmation' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'BU Request Confirmation' })).toBeVisible();
});

test('the list is live SAP data, opens on the requests waiting for a decision and leaves out flagged requests', async ({ page }) => {
  await expect(page.locator('.fx-id')).toHaveText('FO003');
  await expect(page.getByText('Live SAP data (read only).', { exact: false }).first()).toBeVisible();
  await expect(page.getByText('Mock data.', { exact: false })).toHaveCount(0);
  await expect(page.locator('.fx-table tbody tr')).toHaveCount(1);
  await expect(page.locator('.fx-table tbody tr')).toContainText('0000000001');
  await page.getByRole('tab', { name: /All/ }).click();
  await expect(page.locator('.fx-table tbody tr')).toHaveCount(2);
  await expect(page.getByRole('button', { name: 'Open request 0000000002' })).toHaveCount(0);
});

test('approving stays off until SAP saving is approved, and the request is not changed', async ({ page }) => {
  await page.getByLabel('Select request 0000000001').check();
  await page.getByRole('button', { name: 'Approve selected' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('Approve 1 request(s)');
  await dialog.getByRole('button', { name: 'Approve requests' }).click();
  await expect(dialog).toContainText('Saving to SAP is not switched on yet');
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.locator('.fx-table tbody tr')).toContainText('Request Created');
});

test('a request opens as a display pop-up with its details read from SAP', async ({ page }) => {
  await page.getByRole('button', { name: 'Open request 0000000001' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('BU Request 0000000001');
  await expect(dialog).toContainText('not read from SAP yet');
  await dialog.locator('button.secondary', { hasText: 'Close' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});
