import { test, expect } from '@playwright/test';
import { coreApps } from '../src/apps/manifests';

// Derived from the manifest rather than hardcoded: a literal count here went stale
// twice as apps were added, failing a passing build for no real reason.
test('the dock carries every registered app', async ({ page }) => {
  const expected = coreApps.filter((a) => a.inDock && a.shells.includes('aqua')).length;
  // And the Trash.
  await page.goto('/');
  await expect(page.locator('.dock__tile')).toHaveCount(expected + 1);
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

test('system preferences resizes the dock as the slider moves', async ({ page }) => {
  await page.goto('/');
  await page.locator('.dock__tile[aria-label="System Preferences"]').click();
  await page.locator('.pref__pane[data-pane="dock"]').click();
  const width = () => page.locator('.dock__tile').first().evaluate((el) => el.getBoundingClientRect().width);
  await page.locator('[data-pref="dockSize"]').fill('40');
  await expect.poll(width).toBe(40);
});

test('system preferences hides the dock until the pointer goes for it', async ({ page }) => {
  await page.goto('/');
  await page.locator('.dock__tile[aria-label="System Preferences"]').click();
  await page.locator('.pref__pane[data-pane="dock"]').click();
  await page.locator('[data-pref="dockHiding"]').check();

  const top = () => page.locator('.dock').evaluate((el) => el.getBoundingClientRect().top);
  await page.mouse.move(640, 300);
  await expect.poll(top).toBeGreaterThanOrEqual(720);
  await page.mouse.move(640, 719);
  await expect.poll(top).toBeLessThan(700);
});

test('a pop-up shows the system menu with the choice over the button', async ({ page }) => {
  await page.goto('/');
  await page.locator('.dock__tile[aria-label="System Preferences"]').click();
  await page.locator('.pref__pane[data-pane="general"]').click();
  const select = page.locator('[data-pref="appearance"]');
  await select.click();

  const now = page.locator('.menu__item[aria-checked="true"]');
  await expect(now).toHaveText('Blue');
  const [item, button] = [(await now.boundingBox())!, (await select.boundingBox())!];
  expect(Math.abs(item.y - button.y)).toBeLessThan(3);

  await page.locator('.menu__item', { hasText: 'Graphite' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-appearance', 'graphite');
  await expect(select).toHaveValue('graphite');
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
  await page.locator('.pref__tool[aria-label="Show All"]').click();
  await expect(page.locator('.pref__pane')).toHaveCount(21);
});

test('finder preferences change the desktop picture', async ({ page }) => {
  await page.goto('/');
  await page.locator('.window__light--close').click();
  await page.locator('.menubar__item', { hasText: 'Finder' }).click();
  await page.locator('.menu__item', { hasText: 'Preferences…' }).click();
  await page.locator('button', { hasText: 'Select Picture…' }).click();
  await page.locator('.menu__item', { hasText: 'Aqua Graphite' }).click();
  await expect.poll(() => page.locator('.desktop').evaluate((el) => getComputedStyle(el).backgroundImage))
    .toContain('aqua-graphite');
});

test('finder walks down in icon view and lays out columns with a preview', async ({ page }) => {
  await page.goto('/');
  await page.locator('.dock__tile[aria-label="Finder"]').click();
  await page.locator('.finder__icon', { hasText: 'Macintosh HD' }).dblclick();
  await page.locator('.finder__icon', { hasText: 'Applications' }).dblclick();
  await expect(page.locator('.window[data-focused="true"] .window__title')).toHaveText('Applications');

  await page.locator('[aria-label="Column view"]').click();
  await page.locator('.finder__row', { hasText: 'Terminal' }).click();
  await expect(page.locator('.finder__preview')).toContainText('Application');
});

test('the disk on the desktop opens in a Finder window', async ({ page }) => {
  await page.goto('/');
  await page.locator('.deskicon').dblclick();
  await expect(page.locator('.window[data-focused="true"] .window__title')).toHaveText('Macintosh HD');
});
