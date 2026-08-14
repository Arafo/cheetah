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
  // Two-level app: pick a pane from the grid before its controls exist.
  await page.locator('.pref__pane[data-pane="general"]').click();
  await page.locator('[data-pref="appearance"]').selectOption('graphite');

  await expect(page.locator('html')).toHaveAttribute('data-appearance', 'graphite');

  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-appearance', 'graphite');
});

test('system preferences moves the dock', async ({ page }) => {
  await page.goto('/');
  await page.locator('.dock__tile[aria-label="System Preferences"]').click();
  await page.locator('.pref__pane[data-pane="dock"]').click();
  await page.locator('[data-pref="dockPosition"]').selectOption('left');
  await expect(page.locator('.dock')).toHaveAttribute('data-position', 'left');
});

test('safari opens on google.com and navigates', async ({ page }) => {
  await page.goto('/');
  await page.locator('.dock__tile[aria-label="Safari"]').click();

  const address = page.locator('.safari__address');
  await expect(address).toHaveValue('https://www.google.com/');
  // The frame gets Google's embeddable variant; the address bar shows the URL
  // that was asked for, as a browser does.
  await expect(page.locator('.safari__frame')).toHaveAttribute('src', /igu=1/);

  await address.fill('example.com');
  await address.press('Enter');
  await expect(address).toHaveValue('https://example.com');

  await page.locator('[aria-label="Back"]').click();
  await expect(address).toHaveValue('https://www.google.com/');
});

test('itunes plays and pauses', async ({ page }) => {
  await page.goto('/');
  await page.locator('.dock__tile[aria-label="iTunes"]').click();
  const play = page.locator('.itunes__transport-btn--play');
  await expect(play).toHaveAttribute('aria-label', 'Play');
  await play.click();
  await expect(play).toHaveAttribute('aria-label', 'Pause');
});

test('system preferences returns to the grid via Show All', async ({ page }) => {
  await page.goto('/');
  await page.locator('.dock__tile[aria-label="System Preferences"]').click();
  await page.locator('.pref__pane[data-pane="general"]').click();
  await page.locator('.pref__toolbtn').click();
  await expect(page.locator('.pref__pane')).toHaveCount(5);
});

test('system preferences changes the desktop picture', async ({ page }) => {
  await page.goto('/');
  await page.locator('.dock__tile[aria-label="System Preferences"]').click();
  await page.locator('.pref__pane[data-pane="desktop"]').click();
  await page.locator('[data-wallpaper="water"]').click();
  await expect(page.locator('[data-wallpaper="water"]')).toHaveAttribute('aria-checked', 'true');
});

test('finder opens in column view with a preview pane', async ({ page }) => {
  await page.goto('/');
  await page.locator('.dock__tile[aria-label="Finder"]').click();
  await expect(page.locator('.finder__columns')).toHaveAttribute('data-view', 'column');

  await page.locator('.finder__row', { hasText: 'Applications' }).click();
  await expect(page.locator('.finder__column')).toHaveCount(2);

  await page.locator('.finder__row', { hasText: 'Terminal' }).click();
  await expect(page.locator('.finder__preview-kind').first()).toHaveText('Application');
});
