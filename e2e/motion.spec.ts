import { test, expect, type Locator } from '@playwright/test';

/**
 * Each tile's icon size as a multiple of its resting size.
 *
 * The resting size is measured rather than written down: hardcoding it meant that
 * changing the Dock's icons from 52px to the measured 56px silently turned every
 * unmagnified tile into a 1.08x "magnified" one and broke three tests.
 */
const restingIconWidth = (tiles: Locator): Promise<number> =>
  tiles.first().evaluate((el) => (el.querySelector('img') as HTMLElement).getBoundingClientRect().width);

const iconScales = async (tiles: Locator, resting: number): Promise<number[]> =>
  tiles.evaluateAll(
    (els, base) =>
      els.map((el) => (el.querySelector('img') as HTMLElement).getBoundingClientRect().width / base),
    resting,
  );

test('the dock magnifies neighbours, not only the hovered tile', async ({ page }) => {
  await page.goto('/');

  const tiles = page.locator('.dock__tile');
  const resting = await restingIconWidth(tiles);
  const hovered = tiles.nth(5);
  await hovered.hover();

  // Measure the icons themselves. The Dock reflows rather than transforming, so
  // there is no scale property to read - and a test that reads a missing custom
  // property gets 1 back and passes no matter what the Dock does.
  // It swells over a moment rather than at once.
  await expect.poll(async () => (await iconScales(tiles, resting))[5]).toBeGreaterThan(1.9);
  const scales = await iconScales(tiles, resting);

  expect(scales[5]!).toBeGreaterThan(1.5);
  // Immediate neighbours swell too - this is what makes it a lens rather than a pop.
  expect(scales[4]!).toBeGreaterThan(1.15);
  expect(scales[6]!).toBeGreaterThan(1.15);
  expect(scales[4]!).toBeLessThan(scales[5]!);
  // Far tiles are left alone.
  expect(scales[0]!).toBeLessThan(1.05);
});

test('magnification settles when the pointer leaves the dock', async ({ page }) => {
  await page.goto('/');
  const resting = await restingIconWidth(page.locator('.dock__tile'));
  await page.locator('.dock__tile').nth(4).hover();
  await page.locator('.desktop').hover({ position: { x: 950, y: 300 } });

  await expect.poll(async () => Math.max(...(await iconScales(page.locator('.dock__tile'), resting)))).toBeLessThan(1.05);
});

test('magnification is off when the preference is off', async ({ page }) => {
  await page.goto('/');
  const resting = await restingIconWidth(page.locator('.dock__tile'));
  await page.locator('.menubar__apple').click();
  const dockMenu = page.locator('.menu__item--submenu', { hasText: 'Dock' }).first();
  await dockMenu.hover();
  await dockMenu.locator('.menu--sub > .menu__item', { hasText: 'Turn Magnification Off' })
    .first()
    .click();

  await page.locator('.dock__tile').nth(5).hover();
  const scales = await iconScales(page.locator('.dock__tile'), resting);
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

  await page.locator('.dock__tile[data-app-id="resume"]').click({ button: 'right' });
  await page.locator('.menu--root .menu__item', { hasText: 'Résumé' }).first().click();

  await expect(page.locator('.window')).toBeVisible();
});

test('closing a window removes it at once', async ({ page }) => {
  await page.goto('/');
  await page.locator('.window__light--close').click();
  await expect(page.locator('.window')).toHaveCount(0, { timeout: 4000 });
});

test('the dock names the app under the pointer', async ({ page }) => {
  await page.goto('/');
  const tile = page.locator('.dock__tile').nth(5);
  const label = tile.locator('.dock__label');

  await expect(label).toHaveCSS('visibility', 'hidden');
  await tile.hover();
  await expect(label).toHaveCSS('visibility', 'visible');
  await expect(label).toHaveText(String(await tile.getAttribute('aria-label')));

  // It rides above the icon, not inside the shelf.
  const [iconTop, labelBottom] = await tile.evaluate((el) => [
    el.querySelector('img')!.getBoundingClientRect().top,
    el.querySelector('.dock__label')!.getBoundingClientRect().bottom,
  ]);
  expect(iconTop - labelBottom).toBeGreaterThanOrEqual(0);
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

  await expect.poll(() => page.locator('.dock__tile').nth(5)
    .evaluate((el) => el.querySelector('img')!.getBoundingClientRect().top)).toBeLessThan(magnified.y);
});

test('magnification stays smooth across the ends of the dock', async ({ page }) => {
  await page.goto('/');

  const worst = await page.evaluate(() => {
    const dock = document.querySelector('.dock') as HTMLElement;
    const first = document.querySelector('.dock__tile') as HTMLElement;
    const box = dock.getBoundingClientRect();
    const y = box.top + 40;
    let previous: number | null = null;
    let biggest = 0;

    // Sweep well past both ends: the discontinuity this guards against only shows
    // up as the pointer crosses out of the row, where the position mapping used to
    // stop instead of carrying on 1:1. A 2px step moved the Dock 226px.
    for (let x = box.left - 140; x <= box.right + 140; x += 2) {
      dock.dispatchEvent(new PointerEvent('pointermove', { clientX: x, clientY: y, bubbles: true }));
      const left = first.getBoundingClientRect().left;
      if (previous !== null) biggest = Math.max(biggest, Math.abs(left - previous));
      previous = left;
    }
    return biggest;
  });

  // A 2px pointer step can slide the row at most 2px. Anything beyond that is a jump.
  expect(worst).toBeLessThan(4);
});

test('the tile under the pointer stays under the pointer', async ({ page }) => {
  await page.goto('/');

  const escaped = await page.evaluate(() => {
    const dock = document.querySelector('.dock') as HTMLElement;
    const box = dock.getBoundingClientRect();
    const y = box.top + 40;
    let worst = 0;
    for (let x = box.left + 6; x <= box.right - 6; x += 3) {
      dock.dispatchEvent(new PointerEvent('pointermove', { clientX: x, clientY: y, bubbles: true }));
      const tile = (document.elementFromPoint(x, y) as HTMLElement | null)?.closest('.dock__tile');
      if (!tile) {
        // Only the line between the applications and the Trash has nothing to click.
        const line = document.querySelector('.dock__line')!.getBoundingClientRect().left;
        if (Math.abs(x - line) > 34) worst = 999;
        continue;
      }
      const r = tile.getBoundingClientRect();
      if (x < r.left || x > r.right) {
        worst = Math.max(worst, Math.min(Math.abs(x - r.left), Math.abs(x - r.right)));
      }
    }
    return worst;
  });

  // Otherwise hovering one app and clicking opens its neighbour.
  expect(escaped).toBeLessThan(1);
});
