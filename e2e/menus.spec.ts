import { test, expect } from '@playwright/test';

test('the apple menu opens with the 10.0 items', async ({ page }) => {
  await page.goto('/');
  await page.locator('.menubar__apple').click();

  const menu = page.locator('.menu--root');
  await expect(menu).toContainText('About This Mac');
  await expect(menu).toContainText('System Preferences');
  await expect(menu).toContainText('Force Quit');
  await expect(menu).toContainText('Log Out');
});

test('a submenu opens on hover and nests a second level', async ({ page }) => {
  await page.goto('/');
  await page.locator('.menubar__apple').click();

  const dock = page.locator('.menu__item--submenu', { hasText: 'Dock' }).first();
  await dock.hover();
  await expect(dock.locator('.menu--sub').first()).toBeVisible();
  await expect(dock).toContainText('Dock Preferences');
  await expect(dock).toContainText('Turn Hiding On');
});

test('an apple menu item does real work', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.dock')).toHaveAttribute('data-magnification', 'true');

  await page.locator('.menubar__apple').click();
  const dock = page.locator('.menu__item--submenu', { hasText: 'Dock' }).first();
  await dock.hover();

  // Scoped to the submenu: a bare hasText also matches the parent row, whose
  // textContent includes everything nested inside it.
  await dock.locator('.menu--sub > .menu__item', { hasText: 'Turn Magnification Off' })
    .first()
    .click();

  await expect(page.locator('.dock')).toHaveAttribute('data-magnification', 'false');
});

test('app menus open and close a window', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.window')).toHaveCount(1);

  await page.locator('.menubar__item', { hasText: 'File' }).click();
  await page.locator('.menu__item', { hasText: 'Close' }).click();

  await expect(page.locator('.window')).toHaveCount(0);
});

test('menus close on escape and on an outside click', async ({ page }) => {
  await page.goto('/');

  await page.locator('.menubar__apple').click();
  await expect(page.locator('.menu--root')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.menu--root')).toHaveCount(0);

  await page.locator('.menubar__apple').click();
  await page.locator('.desktop').click({ position: { x: 950, y: 480 } });
  await expect(page.locator('.menu--root')).toHaveCount(0);
});

test('sliding across the bar switches menus without a second click', async ({ page }) => {
  await page.goto('/');
  await page.locator('.menubar__apple').click();
  await page.locator('.menubar__item', { hasText: 'Window' }).hover();
  await expect(page.locator('.menu--root')).toContainText('Minimize');
});

test('right-clicking the desktop opens a contextual menu', async ({ page }) => {
  await page.goto('/');
  await page.locator('.desktop').click({ button: 'right', position: { x: 950, y: 480 } });

  const menu = page.locator('.menu--root');
  // All there was: the picture is chosen in the Finder's Preferences.
  await expect(menu.locator('.menu__item')).toHaveText(['Help', 'New Folder']);
});

test('right-clicking a dock tile lists its windows', async ({ page }) => {
  await page.goto('/');
  await page.locator('.dock__tile[aria-label="Résumé"]').click({ button: 'right' });

  const menu = page.locator('.menu--root');
  await expect(menu).toContainText('Résumé');
  await expect(menu).toContainText('Quit');
});

test('a dock contextual menu can quit an app', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.window')).toHaveCount(1);

  await page.locator('.dock__tile[aria-label="Résumé"]').click({ button: 'right' });
  await page.locator('.menu__item', { hasText: 'Quit' }).click();

  await expect(page.locator('.window')).toHaveCount(0);
});

test('right-clicking a finder icon offers Open', async ({ page }) => {
  await page.goto('/');
  await page.locator('.dock__tile[aria-label="Finder"]').click();
  await page.locator('[data-place="applications"]').click();
  await page.locator('.finder__icon', { hasText: 'Terminal' }).click({ button: 'right' });

  await expect(page.locator('.menu--root')).toContainText('Open');
  await page.locator('.menu__item', { hasText: 'Open' }).first().click();
  await expect(page.locator('.window[data-focused="true"]')).toContainText('Welcome to Darwin');
});

test('the View menu enters and leaves full screen', async ({ page }) => {
  await page.goto('/');
  const full = () => page.evaluate(() => !!document.fullscreenElement);
  const view = page.locator('.menubar__item', { hasText: 'View' });

  await view.click();
  await page.locator('.menu__item', { hasText: 'Enter Full Screen' }).click();
  await expect.poll(full).toBe(true);

  await view.click();
  await page.locator('.menu__item', { hasText: 'Exit Full Screen' }).click();
  await expect.poll(full).toBe(false);
});

test('force quit closes an application after asking', async ({ page }) => {
  await page.goto('/');
  await page.locator('.menubar__apple').click();
  await page.locator('.menu__item', { hasText: 'Force Quit' }).click();
  await page.locator('.force__row', { hasText: 'Résumé' }).click();
  await page.locator('.force button', { hasText: /^Force Quit$/ }).click();
  await page.locator('.sheet button', { hasText: 'Force Quit' }).click();
  await expect(page.locator('.window')).toHaveCount(1);
  await expect(page.locator('.force__row')).toHaveCount(1);
});
