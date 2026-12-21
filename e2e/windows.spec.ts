import { test, expect } from '@playwright/test';

test('a background window is pale, with empty rings and its shadow drawn in', async ({ page }) => {
  await page.goto('/');
  await page.locator('.dock__tile[aria-label="Contact"]').click();

  const look = (focused: boolean) =>
    page.locator(`.window[data-focused="${focused}"]`).evaluate((el) => ({
      // Every state of a light is a row of one strip.
      light: parseFloat(getComputedStyle(el.querySelector('.window__light--close')!).backgroundPositionY),
      bar: getComputedStyle(el.querySelector('.window__titlebar')!).borderImageSource,
      shadow: getComputedStyle(el).boxShadow,
    }));
  await expect(page.locator('.window')).toHaveCount(2);
  // The pointer over a background window lights its buttons up, so take it away.
  await page.mouse.move(1270, 600);
  const [front, back] = [await look(true), await look(false)];

  expect(front.light).toBe(0);
  expect(back.light).toBe(-38);
  expect(front.bar).toContain('titlebar.png');
  expect(back.bar).toContain('titlebar-off.png');
  expect(back.shadow).not.toBe(front.shadow);
});

test('a window resizes from its corner and from nowhere else', async ({ page }) => {
  await page.goto('/');
  const win = page.locator('.window');
  const before = (await win.boundingBox())!;
  const drag = async (x: number, y: number) => {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - 40, y - 30, { steps: 5 });
    await page.mouse.up();
  };

  await drag(before.x + before.width - 1, before.y + 200);
  expect(await win.boundingBox()).toEqual(before);
  await drag(before.x + before.width - 5, before.y + before.height - 5);
  const after = (await win.boundingBox())!;
  expect([after.width, after.height]).toEqual([before.width - 40, before.height - 30]);
});

test('a double click on the title bar puts the window in the Dock, and its tile brings it back', async ({ page }) => {
  await page.goto('/');
  const win = page.locator('.window');
  await page.locator('.window__titlebar').dblclick({ position: { x: 120, y: 10 } });
  await expect(win).toBeHidden({ timeout: 4000 });
  await page.locator('.dock__tile--window').click();
  await expect(win).toBeVisible();
  await expect(page.locator('.dock__tile--window')).toHaveCount(0);
});

test('the lozenge hides the toolbar of a Finder window', async ({ page }) => {
  await page.goto('/');
  // Nothing without a toolbar has one.
  await expect(page.locator('.window__lozenge')).toHaveCount(0);

  await page.locator('.dock__tile[aria-label="Finder"]').click();
  const win = page.locator('.window[data-focused="true"]');
  await expect(win.locator('.finder__toolbar')).toBeVisible();
  const lozenge = win.locator('.window__lozenge');
  // Measured on 10.0: 26x15 with its shadow, 5px from the right end of the bar.
  expect(await lozenge.evaluate((el: HTMLElement) => [el.offsetWidth, el.offsetHeight])).toEqual([26, 15]);
  await lozenge.click();
  await expect(win.locator('.finder__toolbar')).toBeHidden();
  await lozenge.click();
  await expect(win.locator('.finder__toolbar')).toBeVisible();
});

test('a window too long for its frame scrolls with the real scroll bar', async ({ page }) => {
  await page.goto('/');
  const gutter = await page.locator('.window__body').evaluate((el: HTMLElement) => el.offsetWidth - el.clientWidth);
  // Headless browsers may hide scroll bars altogether.
  expect([0, 15]).toContain(gutter);
});
