import { test, expect } from '@playwright/test';

test('minesweeper opens a region on the first click', async ({ page }) => {
  await page.goto('/');
  await page.locator('.dock__tile[aria-label="Minesweeper"]').click();
  await expect(page.locator('.mine__cell')).toHaveCount(81);

  await page.locator('.mine__cell').nth(40).click();
  const revealed = await page.locator('.mine__cell[data-revealed="true"]').count();
  expect(revealed).toBeGreaterThan(0);
  await expect(page.locator('.mine__status')).not.toHaveText('Boom.');
});

test('minesweeper flags on right click', async ({ page }) => {
  await page.goto('/');
  await page.locator('.dock__tile[aria-label="Minesweeper"]').click();
  await page.locator('.mine__cell').first().click({ button: 'right' });
  await expect(page.locator('.mine__cell').first()).toHaveText('⚑');
});

test('chess plays a move and the engine replies', async ({ page }) => {
  await page.goto('/');
  await page.locator('.dock__tile[aria-label="Chess"]').click();

  await page.locator('[data-sq="e2"]').click();
  await expect(page.locator('.chess__sq[data-target="true"]')).toHaveCount(2);

  await page.locator('[data-sq="e4"]').click();
  await expect(page.locator('[data-sq="e4"]')).toHaveText('♙');

  // Black answers, so it is White's turn again.
  await expect(page.locator('.chess__status')).toContainText('White to move', { timeout: 5000 });
});

test('doom says plainly that its binaries are not bundled', async ({ page }) => {
  await page.goto('/');
  await page.locator('.dock__tile[aria-label="Doom"]').click();
  await expect(page.locator('.doom__message')).toContainText('not installed');
  await expect(page.locator('.doom__paths')).toContainText('doom1.wad');
});
