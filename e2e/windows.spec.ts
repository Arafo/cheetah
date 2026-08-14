import { test, expect } from '@playwright/test';

test('a background window shows hollow rings, not coloured orbs', async ({ page }) => {
  await page.goto('/');
  await page.locator('.dock__tile[aria-label="About Me"]').click();
  await page.locator('.dock__tile[aria-label="Résumé"]').click();

  const back = page.locator('.window[data-focused="false"]').first();
  const front = page.locator('.window[data-focused="true"]').first();

  // Measured off 10.0: an unfocused window's orbs lose their fill entirely and
  // leave a grey-blue outline. Dimming the colour is the usual wrong guess.
  const backLight = back.locator('.window__light').first();
  await expect(backLight).toHaveCSS('background-image', 'none');
  await expect(backLight).toHaveCSS('box-shadow', 'rgb(167, 172, 180) 0px 0px 0px 1px inset');

  const frontLight = front.locator('.window__light').first();
  await expect(frontLight).not.toHaveCSS('background-image', 'none');
});

test('a background title bar is darker and bluer than the active one', async ({ page }) => {
  await page.goto('/');
  await page.locator('.dock__tile[aria-label="About Me"]').click();
  await page.locator('.dock__tile[aria-label="Résumé"]').click();

  const ramp = async (focused: string) => {
    const image = await page
      .locator(`.window[data-focused="${focused}"] .window__titlebar`)
      .first()
      .evaluate((el) => getComputedStyle(el).backgroundImage);
    const stop = /linear-gradient\(rgb\((\d+), (\d+), (\d+)\)/.exec(
      image.slice(image.lastIndexOf('linear-gradient')),
    )!;
    return { r: Number(stop[1]), g: Number(stop[2]), b: Number(stop[3]) };
  };

  const back = await ramp('false');
  const front = await ramp('true');

  // Measured: the inactive bar sits around #c4cbd6 against the active #f4f4f4,
  // and carries a clear blue cast where the active one is neutral.
  expect(back.r).toBeLessThan(front.r - 30);
  expect(back.b - back.r).toBeGreaterThan(12);
  expect(Math.abs(front.b - front.r)).toBeLessThan(3);
});

test('the title bar carries the toolbar lozenge at its right', async ({ page }) => {
  await page.goto('/');
  const win = page.locator('.window').first();
  const lozenge = win.locator('.window__lozenge');

  await expect(lozenge).toBeVisible();

  // Poll for the box to settle. Windows scale into existence, so measuring
  // immediately reads a box mid-animation — it came out 21.3px wide. Waiting on
  // getAnimations() instead deadlocks: the default button pulses forever, so its
  // `finished` never resolves.
  await expect
    .poll(async () => Math.round((await lozenge.boundingBox())!.width))
    .toBe(22);

  const box = (await lozenge.boundingBox())!;
  const bar = (await win.locator('.window__titlebar').boundingBox())!;

  // Measured on 10.0: 22x10, hard against the right end of the bar.
  expect(box.height).toBeCloseTo(10, 0);
  expect(bar.x + bar.width - (box.x + box.width)).toBeLessThan(12);
});
