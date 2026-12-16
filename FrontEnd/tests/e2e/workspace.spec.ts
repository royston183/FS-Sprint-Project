import { expect, test } from '@playwright/test';
import { signIn } from './support';

test('without a session every page goes to the sign-in page', async ({ page }) => {
  await page.goto('/settings/appearance');
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
});

test('a wrong password is refused, then sign in and sign out', async ({ page }) => {
  await signIn(page, 'wrong');
  await expect(page.getByText('Incorrect user name or password.')).toBeVisible();
  await signIn(page);
  await expect(page.getByRole('heading', { level: 1, name: 'Overview' })).toBeVisible();
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto('/');
  await expect(page).toHaveURL(/\/login$/);
});

test.describe('signed in', () => {
test.beforeEach(async ({ page }) => {
  await signIn(page);
  await expect(page.getByRole('heading', { level: 1, name: 'Overview' })).toBeVisible();
});

test('opens the workspace after sign-in', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'Overview' })).toBeVisible();
  await expect(page.locator('.connection-chip')).toHaveText('SAP not tested');
  await page.getByRole('link', { name: 'All applications ↗' }).click();
});

test('day and night theme persists', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Night' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: 'Day' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});

test('settings pages', async ({ page }) => {
  await page.goto('/settings/appearance');
  await page.getByRole('button', { name: 'Dark workspace' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: 'Light workspace' }).click();
  await page.goto('/settings/sap-connection');
  await expect(page.getByText('through the SAP relay at http://127.0.0.1:3399, with the SAP account below')).toBeVisible();
  await expect(page.getByText('SAP user TESTER')).toBeVisible();
  await page.goto('/settings/service-mappings');
});

test('the page asks its own origin for nothing but its static files', async ({ page, baseURL }) => {
  const own: string[] = [];
  page.on('request', r => {
    const url = new URL(r.url());
    if (url.origin !== new URL(baseURL!).origin) return;
    // Static files: GET of the page, its /assets/, its public files (/logo.png) and the client routes (navigations); never /api.
    if (r.method() === 'GET' && (url.pathname === '/' || url.pathname.startsWith('/assets/') || /^\/[\w-]+\.(png|svg|ico|webmanifest)$/.test(url.pathname) || r.isNavigationRequest())) return;
    own.push(`${r.method()} ${url.pathname}`);
  });
  for (const [path, heading] of [['/', 'Overview'], ['/settings/sap-connection', 'SAP Connection']]) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 }).first()).toContainText(heading);
  }
  expect(own).toEqual([]);
});

test('mobile menu opens and closes on navigation', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.locator('.sidebar')).toBeHidden();
  await page.getByRole('button', { name: 'Toggle navigation' }).click();
  await expect(page.locator('.sidebar.mobile-open')).toBeVisible();
  await page.locator('.sidebar').getByRole('link', { name: 'Settings' }).click();
  await expect(page).toHaveURL(/\/settings$/);
  await expect(page.locator('.sidebar.mobile-open')).toHaveCount(0);
});
});
