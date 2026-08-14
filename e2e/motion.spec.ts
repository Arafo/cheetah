import { test, expect, type Locator } from '@playwright/test';

/** Each tile's icon size as a multiple of the resting 52px. */
const iconScales = (tiles: Locator): Promise<number[]> =>
  tiles.evaluateAll((els) =>
    els.map((el) => (el.querySelector('img') as HTMLElement).getBoundingClientRect().width / 52),
  );

test('the dock magnifies neighbours, not only the hovered tile', async ({ page }) => {
  await page.goto('/');

  const tiles = page.locator('.dock__tile');
  const hovered = tiles.nth(5);
  await hovered.hover();

  // Measure the icons themselves. The Dock reflows rather than transforming, so
  // there is no scale property to read — and a test that reads a missing custom
  // property gets 1 back and passes no matter what the Dock does.
  const scales = await iconScales(tiles);

  expect(scales[5]!).toBeGreaterThan(1.5);
  // Immediate neighbours swell too — this is what makes it a lens rather than a pop.
  expect(scales[4]!).toBeGreaterThan(1.15);
  expect(scales[6]!).toBeGreaterThan(1.15);
  expect(scales[4]!).toBeLessThan(scales[5]!);
  // Far tiles are left alone.
  expect(scales[0]!).toBeLessThan(1.05);
});

test('magnification settles when the pointer leaves the dock', async ({ page }) => {
  await page.goto('/');
  await page.locator('.dock__tile').nth(4).hover();
  await page.locator('.desktop').hover({ position: { x: 950, y: 300 } });

  const scales = await iconScales(page.locator('.dock__tile'));
  expect(Math.max(...scales)).toBeLessThan(1.05);
});

test('magnification is off when the preference is off', async ({ page }) => {
  await page.goto('/');
  await page.locator('.menubar__apple').click();
  const dockMenu = page.locator('.menu__item--submenu', { hasText: 'Dock' }).first();
  await dockMenu.hover();
  await dockMenu.locator('.menu--sub > .menu__item', { hasText: 'Turn Magnification Off' })
    .first()
    .click();

  await page.locator('.dock__tile').nth(5).hover();
  const scales = await iconScales(page.locator('.dock__tile'));
  expect(Math.max(...scales)).toBeLessThan(1.05);
});

test('minimizing plays the genie and then hides the window', async ({ page }) => {
  await page.goto('/');
  const win = page.locator('.window');

  await page.locator('.window__light--min').click();
  // Still on screen while the effect plays, or CSS would cut it off instantly.
  await expect(win).toHaveAttribute('data-animating', 'genie');

  await expect(win).not.toHaveAttribute('data-animating', 'genie', { timeout: 4000 });
  await expect(win).toBeHidden();
  await expect(win).toHaveAttribute('data-minimized', 'true');
});

test('a minimized window comes back from the dock', async ({ page }) => {
  await page.goto('/');
  await page.locator('.window__light--min').click();
  await expect(page.locator('.window')).toBeHidden();

  await page.locator('.dock__tile[aria-label="Résumé"]').click({ button: 'right' });
  await page.locator('.menu--root .menu__item', { hasText: 'Résumé' }).first().click();

  await expect(page.locator('.window')).toBeVisible();
});

test('closing a window removes it once the effect finishes', async ({ page }) => {
  await page.goto('/');
  await page.locator('.window__light--close').click();
  await expect(page.locator('.window')).toHaveCount(0, { timeout: 4000 });
});

test('the dock names the app under the pointer', async ({ page }) => {
  await page.goto('/');
  const tile = page.locator('.dock__tile').nth(5);
  const label = tile.locator('.dock__label');

  await expect(label).toHaveCSS('opacity', '0');
  await tile.hover();
  await expect(label).toHaveCSS('opacity', '1');
  await expect(label).toHaveText(String(await tile.getAttribute('aria-label')));

  // It rides above the icon, not inside the shelf.
  const [iconTop, labelBottom] = await tile.evaluate((el) => [
    el.querySelector('img')!.getBoundingClientRect().top,
    el.querySelector('.dock__label')!.getBoundingClientRect().bottom,
  ]);
  expect(iconTop - labelBottom).toBeGreaterThan(4);
});

test('the shelf keeps its height when a tile is magnified', async ({ page }) => {
  await page.goto('/');
  const dock = page.locator('.dock');
  const resting = (await dock.boundingBox())!;

  await page.locator('.dock__tile').nth(5).hover();
  const magnified = (await dock.boundingBox())!;

  // Measured on 10.0: the shelf's top edge sits at the same y either way. Icons
  // grow out of the top of it; the shelf itself does not inflate.
  expect(magnified.height).toBeCloseTo(resting.height, 0);
  expect(magnified.y).toBeCloseTo(resting.y, 0);

  const iconTop = await page.locator('.dock__tile').nth(5)
    .evaluate((el) => el.querySelector('img')!.getBoundingClientRect().top);
  expect(iconTop).toBeLessThan(magnified.y);
});
