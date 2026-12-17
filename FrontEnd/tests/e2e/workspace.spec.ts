import { expect, test } from '@playwright/test';
import { signIn } from './support';

const welcome = (page: import('@playwright/test').Page, user = 'Front Office User') =>
  expect(page.getByRole('heading', { level: 1, name: `Welcome, ${user}` })).toBeVisible();

test('without a session every page goes to the sign-in page', async ({ page }) => {
  await page.goto('/mid-office/mo-monitor');
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
});

test('a wrong password is refused, then sign in and sign out', async ({ page }) => {
  await signIn(page, 'wrong');
  await expect(page.getByText('Incorrect password for the selected user.')).toBeVisible();
  await signIn(page);
  await welcome(page);
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto('/');
  await expect(page).toHaveURL(/\/login$/);
});

test.describe('signed in', () => {
test.beforeEach(async ({ page }) => {
  await signIn(page);
  await welcome(page);
});

test('opens the role Home after sign-in', async ({ page }) => {
  await page.goto('/');
  await welcome(page);
  await expect(page.locator('.fx-role-tag')).toHaveText('Front Office');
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

test('the template settings pages are not in the navigation, only open by their address', async ({ page }) => {
  await expect(page.locator('.sidebar').getByRole('link', { name: /Settings|Appearance|SAP Connection/ })).toHaveCount(0);
  await expect(page.locator('a.tile', { hasText: 'Settings' })).toHaveCount(0);
  await page.goto('/settings/appearance');
  await expect(page.getByRole('heading', { level: 1, name: 'Appearance' })).toBeVisible();
  await page.goto('/settings/nothing');
  await expect(page.getByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible();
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
  for (const [path, heading] of [['/', 'Welcome'], ['/how-it-works', 'How it works']]) {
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
  await page.locator('.sidebar').getByRole('link', { name: 'How it works' }).click();
  await expect(page).toHaveURL(/\/how-it-works$/);
  await expect(page.locator('.sidebar.mobile-open')).toHaveCount(0);
});
});
