import { test, expect } from '@playwright/test';
import { coreApps } from '../src/apps/manifests';

// Derived from the manifest rather than hardcoded: a literal count here went stale
// twice as apps were added, failing a passing build for no real reason.
test('the dock carries every registered app', async ({ page }) => {
  const expected = coreApps.filter((a) => a.inDock && a.shells.includes('aqua')).length;
  await page.goto('/');
  await expect(page.locator('.dock__tile')).toHaveCount(expected);
});

test('the terminal runs a command', async ({ page }) => {
  await page.goto('/');
  await page.locator('.dock__tile[aria-label="Terminal"]').click();

  const input = page.locator('.term__input');
  await input.fill('whoami');
  await input.press('Enter');
  await expect(page.locator('.term__output')).toContainText('arafo');

  await input.fill('cat resume.txt');
  await input.press('Enter');
  await expect(page.locator('.term__output')).toContainText('adidas');
});

test('the terminal opens another app', async ({ page }) => {
  await page.goto('/');
  await page.locator('.dock__tile[aria-label="Terminal"]').click();
  const input = page.locator('.term__input');
  await input.fill('open contact');
  await input.press('Enter');
  await expect(page.locator('.window[data-focused="true"]')).toContainText('Get in touch');
});

test('system preferences changes the appearance and it persists', async ({ page }) => {
  await page.goto('/');
  await page.locator('.dock__tile[aria-label="System Preferences"]').click();
  await page.locator('[data-pref="appearance"]').selectOption('graphite');

  await expect(page.locator('html')).toHaveAttribute('data-appearance', 'graphite');

  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-appearance', 'graphite');
});

test('system preferences moves the dock', async ({ page }) => {
  await page.goto('/');
  await page.locator('.dock__tile[aria-label="System Preferences"]').click();
  await page.locator('[data-pref="dockPosition"]').selectOption('left');
  await expect(page.locator('.dock')).toHaveAttribute('data-position', 'left');
});

test('safari browses local pages but refuses to frame the web', async ({ page }) => {
  await page.goto('/');
  await page.locator('.dock__tile[aria-label="Safari"]').click();

  await page.locator('.safari__bookmark', { hasText: 'Projects' }).click();
  await expect(page.locator('.safari__body')).toContainText('Photon Mapping');

  await page.locator('.safari__address').fill('https://example.com');
  await page.locator('.safari__address').press('Enter');
  await expect(page.locator('.safari__external')).toHaveAttribute('href', 'https://example.com');
});

test('itunes plays and pauses', async ({ page }) => {
  await page.goto('/');
  await page.locator('.dock__tile[aria-label="iTunes"]').click();
  const play = page.locator('.itunes__btn');
  await expect(play).toHaveAttribute('aria-label', 'Play');
  await play.click();
  await expect(play).toHaveAttribute('aria-label', 'Pause');
});
