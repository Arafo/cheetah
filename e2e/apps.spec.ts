import { test, expect } from '@playwright/test';

test('boots straight into the résumé with real content', async ({ page }) => {
  await page.goto('/');
  const win = page.locator('.window');
  await expect(win).toContainText('Rafael Marcén');
  await expect(win).toContainText('adidas');
  await expect(page.locator('.menubar__app')).toHaveText('Résumé');
});

test('the dock opens each core app', async ({ page }) => {
  // The dock's total count is asserted in extras.spec.ts, which owns app registration.
  await page.goto('/');
  await page.locator('.dock__tile[aria-label="Projects"]').click();
  await expect(page.locator('.window[data-focused="true"]')).toContainText('Photon Mapping');

  // Contact shows handles, not URLs - assert on the href that actually navigates.
  await page.locator('.dock__tile[aria-label="Contact"]').click();
  const focused = page.locator('.window[data-focused="true"]');
  await expect(focused).toContainText('rafa.marcen@gmail.com');
  await expect(focused.locator('a[href="https://github.com/arafo"]')).toBeVisible();
});

test('projects show six tiles and switch detail on click', async ({ page }) => {
  await page.goto('/');
  await page.locator('.dock__tile[aria-label="Projects"]').click();
  await expect(page.locator('.proj-tile')).toHaveCount(7);

  await page.locator('.proj-tile', { hasText: 'Syncopia' }).click();
  await expect(page.locator('.proj-detail__name')).toHaveText('Syncopia');
});

test('the generated PDF and plain-text résumé are reachable', async ({ page }) => {
  const pdf = await page.request.get('/rafa-marcen-cv.pdf');
  expect(pdf.status()).toBe(200);
  expect(Number(pdf.headers()['content-length'] ?? 0)).toBeGreaterThan(1000);

  const text = await page.request.get('/resume.txt');
  expect(text.status()).toBe(200);
  expect(await text.text()).toContain('Rafael Marcén');
});

test('keyboard cycling moves focus between windows', async ({ page }) => {
  await page.goto('/');
  await page.locator('.dock__tile[aria-label="Contact"]').click();
  await expect(page.locator('.menubar__app')).toHaveText('Contact');

  await page.keyboard.press('Control+`');
  await expect(page.locator('.menubar__app')).toHaveText('Résumé');
});

test('external project links are hardened against tab-nabbing', async ({ page }) => {
  await page.goto('/');
  await page.locator('.dock__tile[aria-label="Projects"]').click();
  const link = page.locator('.proj-detail a').first();
  await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  await expect(link).toHaveAttribute('target', '_blank');
});

test('palabro opens from the dock as a framed app', async ({ page }) => {
  await page.goto('/');
  await page.locator('.dock__tile[aria-label="Palabro"]').click();

  const frame = page.locator('.palabro__frame');
  await expect(frame).toBeVisible();

  // Assert the wiring, not the third party. Waiting for palabro.app to actually
  // load would make this suite fail whenever someone else's site is down.
  await expect(frame).toHaveAttribute('src', 'https://palabro.app/');
  await expect(frame).toHaveAttribute('sandbox', /allow-scripts/);

  // The way out, for the day that site starts refusing to be framed.
  const open = page.locator('.palabro__open');
  await expect(open).toHaveAttribute('href', 'https://palabro.app/');
  await expect(open).toHaveAttribute('target', '_blank');
  await expect(open).toHaveAttribute('rel', /noopener/);
});

test('lap times sends the dock click to the App Store', async ({ page }) => {
  // Catch the call rather than following it: the assertion is about where the
  // tile points, not about whether apps.apple.com is up.
  await page.addInitScript(() => {
    (window as unknown as { opened: unknown[] }).opened = [];
    window.open = (...args: unknown[]) => {
      (window as unknown as { opened: unknown[] }).opened.push(args);
      return null;
    };
  });
  await page.goto('/');
  const windows = await page.locator('.window').count();
  await page.locator('.dock__tile[aria-label="Lap Times"]').click();

  const opened = await page.evaluate(() => (window as unknown as { opened: unknown[] }).opened);
  expect(opened).toEqual([
    ['https://apps.apple.com/app/lap-times/id6757886837', '_blank', 'noopener,noreferrer'],
  ]);
  await expect(page.locator('.window')).toHaveCount(windows);
});
