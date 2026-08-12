import { test, expect } from '@playwright/test';

test('a phone boots the Springboard, not the desktop', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.ios-springboard')).toBeVisible();
  await expect(page.locator('.desktop')).toHaveCount(0);
  await expect(page.locator('.menubar')).toHaveCount(0);
});

test('slide to unlock appears on the first visit only', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.ios-lock')).toBeVisible();

  await page.locator('.ios-slider__knob').click();
  await expect(page.locator('.ios-lock')).toHaveCount(0);

  await page.reload();
  await expect(page.locator('.ios-lock')).toHaveCount(0);
});

test('tapping an icon opens the app full screen and Home returns', async ({ page }) => {
  await page.goto('/');
  await page.locator('.ios-slider__knob').click();

  await page.locator('.ios-app[data-app-id="resume"]').tap();
  await expect(page.locator('.ios-navbar__title')).toHaveText('Résumé');
  await expect(page.locator('.ios-appview__body')).toContainText('Rafael Marcén');

  await page.locator('.ios-navbar__back').tap();
  await expect(page.locator('.ios-appview')).toHaveCount(0);
  await expect(page.locator('.ios-springboard')).toBeVisible();
});

test('Finder is absent, having no iPhone OS equivalent', async ({ page }) => {
  await page.goto('/');
  await page.locator('.ios-slider__knob').click();
  await expect(page.locator('.ios-app[data-app-id="finder"]')).toHaveCount(0);
  await expect(page.locator('.ios-app[data-app-id="resume"]')).toHaveCount(1);
});

test('the résumé is readable and scrollable on a phone', async ({ page }) => {
  await page.goto('/');
  await page.locator('.ios-slider__knob').click();
  await page.locator('.ios-app[data-app-id="resume"]').tap();

  const body = page.locator('.ios-appview__body');
  const scrollable = await body.evaluate((el) => el.scrollHeight > el.clientHeight);
  expect(scrollable).toBe(true);

  // Nothing may overflow the viewport horizontally.
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  expect(overflow).toBe(false);
});
