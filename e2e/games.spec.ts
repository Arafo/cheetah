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

test('doom loads and renders real frames', async ({ page }) => {
  await page.goto('/');
  await page.locator('.dock__tile[aria-label="Doom"]').click();

  const canvas = page.locator('.doom__canvas');
  await expect(canvas).toHaveAttribute('width', '640');

  // 6.8 MB of WASM has to arrive and the engine has to reach its attract loop.
  await expect(page.locator('.doom__status')).toContainText('Click the screen', { timeout: 60000 });

  // Poll rather than sample once. The status text flips when the engine is ready,
  // which is a moment or two before it has actually painted anything — reading
  // straight after it is a race, and it reads an all-black canvas when it loses.
  await expect
    .poll(
      () =>
        canvas.evaluate((el) => {
          const c = el as HTMLCanvasElement;
          const data = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
          let n = 0;
          for (let i = 0; i < data.length; i += 4) {
            if (data[i]! + data[i + 1]! + data[i + 2]! > 40) n++;
          }
          return n;
        }),
      { timeout: 15000 },
    )
    .toBeGreaterThan(1000);
});
