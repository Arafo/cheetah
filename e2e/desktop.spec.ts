import { test, expect } from '@playwright/test';
import { settledBox } from './helpers';

test('desktop boots with menu bar, dock and a window', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.menubar')).toBeVisible();
  await expect(page.locator('.dock')).toBeVisible();
  await expect(page.locator('.window')).toBeVisible();
});

test('the window opens fully on screen', async ({ page }) => {
  await page.goto('/');
  const box = await settledBox(page.locator('.window'));
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.y).toBeGreaterThanOrEqual(22);
});

test('a window can be dragged', async ({ page }) => {
  await page.goto('/');
  const win = page.locator('.window');
  // Measure only once the open animation has finished, or the grab point is
  // computed from a window that is still growing.
  const before = await settledBox(win);

  // Grab a bare patch of title bar, clear of the traffic lights, and move relative to
  // that grab point — not to the window origin.
  const grabX = before.x + before.width / 2;
  const grabY = before.y + 10;
  await page.mouse.move(grabX, grabY);
  await page.mouse.down();
  await page.mouse.move(grabX + 160, grabY + 120, { steps: 10 });
  await page.mouse.up();

  const after = await settledBox(win);
  expect(Math.round(after.x - before.x)).toBe(160);
  expect(Math.round(after.y - before.y)).toBe(120);
});

test('the traffic lights respond to a real click, not just a synthetic one', async ({ page }) => {
  await page.goto('/');
  await page.locator('.window__light--min').click();
  await expect(page.locator('.window')).toBeHidden();
});

test('the close light removes the window', async ({ page }) => {
  await page.goto('/');
  await page.locator('.window__light--close').click();
  await expect(page.locator('.window')).toHaveCount(0);
});

test('a dock tile reopens the app', async ({ page }) => {
  await page.goto('/');
  await page.locator('.window__light--close').click();
  await page.locator('.dock__tile[aria-label="Résumé"]').click();
  await expect(page.locator('.window')).toHaveCount(1);
});
