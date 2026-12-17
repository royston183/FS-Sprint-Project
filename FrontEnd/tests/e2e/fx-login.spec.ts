import { expect, test } from '@playwright/test';
import { stubRelay } from './support';

test('the sign-in page speaks about foreign exchange deals, not the template', async ({ page }) => {
  await page.goto('/login');
  await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
  await expect(page.getByText('Foreign Exchange Management System').first()).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Foreign Exchange Deal');
  await expect(page.getByText('Front Office', { exact: true }).first()).toBeVisible();
  await expect(page.getByText(/OData|RAP|relay/)).toHaveCount(0);
});

test('the user dropdown lists the three users and the password can be shown', async ({ page }) => {
  await page.goto('/login');
  const user = page.getByLabel('User', { exact: true });
  await expect(user.locator('option')).toHaveText(['Select user', 'Front Office User', 'Mid Office User', 'Back Office User']);
  const password = page.getByPlaceholder('Enter your password');
  await expect(password).toHaveAttribute('type', 'password');
  await page.getByRole('button', { name: 'Show password' }).click();
  await expect(password).toHaveAttribute('type', 'text');
  await page.getByRole('button', { name: 'Hide password' }).click();
  await expect(password).toHaveAttribute('type', 'password');
});

test('signing in without a user or a password shows a message', async ({ page }) => {
  await stubRelay(page);
  await page.goto('/login');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByText('Select a user and enter the password.')).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
});
