import { test, expect } from '@playwright/test';

test('the dock magnifies neighbours, not only the hovered tile', async ({ page }) => {
  await page.goto('/');

  const tiles = page.locator('.dock__tile');
  const hovered = tiles.nth(5);
  await hovered.hover();

  const scales = await tiles.evaluateAll((els) =>
    els.map((el) => Number(getComputedStyle(el).getPropertyValue('--tile-scale') || 1)),
  );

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

  const scales = await page.locator('.dock__tile').evaluateAll((els) =>
    els.map((el) => Number(getComputedStyle(el).getPropertyValue('--tile-scale') || 1)),
  );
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
  const scales = await page.locator('.dock__tile').evaluateAll((els) =>
    els.map((el) => Number(getComputedStyle(el).getPropertyValue('--tile-scale') || 1)),
  );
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
