import { expect, test } from '@playwright/test';
import { signIn } from './support';

test.describe('Front Office user', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page);
    await expect(page.getByRole('heading', { level: 1, name: 'Welcome, Front Office User' })).toBeVisible();
  });

  test('Home shows Operational and Reporting tiles of the role, and a search over them', async ({ page }) => {
    await expect(page.getByText('Operational applications', { exact: false }).first()).toBeVisible();
    await expect(page.getByText('Reporting applications', { exact: false }).first()).toBeVisible();
    await expect(page.locator('a.tile')).toHaveCount(9);
    await expect(page.locator('a.tile', { hasText: 'Deal Approver' })).toBeVisible();
    await expect(page.locator('a.tile', { hasText: 'MO Monitor' })).toHaveCount(0);
    await page.getByLabel('Search applications').fill('approver');
    await expect(page.locator('a.tile')).toHaveCount(1);
    await page.getByLabel('Search applications').fill('net open');
    await expect(page.locator('a.tile', { hasText: 'NOP (Net Open Position)' })).toBeVisible();
    await page.getByLabel('Search applications').fill('zzz');
    await expect(page.getByText('No matching applications or folders')).toBeVisible();
  });

  test('the sidebar has expandable office sections and marks the open screen', async ({ page }) => {
    const rail = page.locator('.sidebar');
    await rail.hover();
    await expect(rail.getByRole('button', { name: 'Mid Office' })).toHaveCount(0);
    const reporting = rail.getByRole('button', { name: 'Reporting' });
    await expect(reporting).toHaveAttribute('aria-expanded', 'false');
    await reporting.click();
    await expect(reporting).toHaveAttribute('aria-expanded', 'true');
    await expect(rail.getByRole('link', { name: 'Open Forwards' })).toBeVisible();
    await reporting.click();
    await expect(rail.getByRole('link', { name: 'Open Forwards' })).toHaveCount(0);
    await rail.getByRole('button', { name: 'Front Office' }).click();
    await rail.getByRole('link', { name: 'BU Request Confirmation' }).click();
    await expect(page).toHaveURL(/\/front-office\/bu-request-confirmation$/);
    await expect(rail.getByRole('link', { name: 'BU Request Confirmation' })).toHaveAttribute('aria-current', 'page');
    await expect(rail.getByRole('link', { name: 'BU Request Screen' })).not.toHaveAttribute('aria-current', 'page');
  });

  test('a screen shows its breadcrumb and its ID, and Back to Home returns to Home', async ({ page }) => {
    await page.locator('a.tile', { hasText: 'Front Office Dashboard' }).click();
    await expect(page).toHaveURL(/\/reporting\/front-office-dashboard$/);
    const crumbs = page.getByRole('navigation', { name: 'Breadcrumb' });
    await expect(crumbs).toContainText('Home');
    await expect(crumbs).toContainText('Reporting');
    await expect(crumbs.getByRole('button', { name: 'Front Office Dashboard' })).toHaveAttribute('aria-current', 'page');
    await expect(page.getByRole('heading', { level: 1, name: 'Front Office Dashboard' })).toBeVisible();
    await expect(page.locator('.fx-id')).toHaveText('RP006');
    await page.getByRole('button', { name: 'Back to Home' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Welcome, Front Office User' })).toBeVisible();
  });

  test('an office folder lists its screens as tiles', async ({ page }) => {
    await page.goto('/front-office');
    await expect(page.locator('a.tile')).toHaveCount(3);
  });

  test('another office is refused with the unauthorised page, an unknown path with not found', async ({ page }) => {
    for (const path of ['/mid-office', '/mid-office/mo-monitor', '/back-office/mtm']) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1, name: 'You do not have access to this page' })).toBeVisible();
    }
    await page.getByRole('button', { name: 'Go to Home' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Welcome, Front Office User' })).toBeVisible();
    for (const path of ['/nothing', '/front-office/nothing']) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible();
    }
  });

  test('How it works shows four phases with every screen as a planned step', async ({ page }) => {
    await page.goto('/how-it-works');
    await expect(page.getByRole('heading', { level: 1, name: 'How it works' })).toBeVisible();
    await expect(page.locator('.fx-phase')).toHaveCount(4);
    await expect(page.locator('.fx-step')).toHaveCount(21);
    await expect(page.locator('.fx-planned').first()).toHaveText('Planned');
  });

  test('the profile menu names the user and role, and signs out', async ({ page }) => {
    await page.getByRole('button', { name: /Profile menu/ }).click();
    const menu = page.getByRole('menu', { name: 'Profile' });
    await expect(menu).toContainText('Front Office User');
    await expect(menu).toContainText('Front Office access');
    await menu.getByRole('menuitem', { name: /Sign out/ }).click();
    await expect(page).toHaveURL(/\/login$/);
  });
});

test('a Mid Office user sees the Mid Office applications and Reporting only', async ({ page }) => {
  await signIn(page, undefined, 'Mid Office User');
  await expect(page.getByRole('heading', { level: 1, name: 'Welcome, Mid Office User' })).toBeVisible();
  await expect(page.locator('a.tile')).toHaveCount(12);
  await expect(page.locator('a.tile', { hasText: 'Send Request to 360T' })).toBeVisible();
  await expect(page.locator('a.tile', { hasText: 'Deal Creation' })).toHaveCount(0);
  for (const path of ['/front-office/bu-request', '/front-office/deal-approver']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1, name: 'You do not have access to this page' })).toBeVisible();
  }
});

test('a screen that is not built yet shows its ID and the placeholder note', async ({ page }) => {
  await signIn(page, undefined, 'Mid Office User');
  await expect(page.getByRole('heading', { level: 1, name: 'Welcome, Mid Office User' })).toBeVisible();
  await page.locator('a.tile', { hasText: 'MO Monitor' }).click();
  await expect(page).toHaveURL(/\/mid-office\/mo-monitor$/);
  await expect(page.getByRole('heading', { level: 1, name: 'MO Monitor' })).toBeVisible();
  await expect(page.locator('.fx-placeholder .fx-id')).toHaveText('MO004');
  await expect(page.getByText('Its detailed functionality will be added in a later phase.', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: 'Back to Home' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Welcome, Mid Office User' })).toBeVisible();
});

test('a Back Office user sees the Back Office applications and Reporting only', async ({ page }) => {
  await signIn(page, undefined, 'Back Office User');
  await expect(page.getByRole('heading', { level: 1, name: 'Welcome, Back Office User' })).toBeVisible();
  await expect(page.locator('a.tile')).toHaveCount(12);
  await expect(page.locator('a.tile', { hasText: 'Payment Monitor' })).toBeVisible();
  await expect(page.locator('a.tile', { hasText: 'MO Monitor' })).toHaveCount(0);
});
