import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';

/** Drags the knob a fraction of the way along its well. */
async function slide(page: Page, fraction: number): Promise<void> {
  const knob = (await page.locator('.ios-slider__knob').boundingBox())!;
  const well = (await page.locator('.ios-slider').boundingBox())!;
  const x = knob.x + knob.width / 2;
  const y = knob.y + knob.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + (well.width - knob.width) * fraction, y, { steps: 8 });
  await page.mouse.up();
}

async function unlock(page: Page): Promise<void> {
  await page.goto('/');
  await slide(page, 1);
  await expect(page.locator('.ios-lock')).toHaveCount(0);
}

test('a phone boots the Springboard, not the desktop', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.ios-springboard')).toBeVisible();
  await expect(page.locator('.desktop')).toHaveCount(0);
  await expect(page.locator('.menubar')).toHaveCount(0);
});

test('slide to unlock appears on the first visit only', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.ios-lock')).toBeVisible();

  // Short of the end it runs back; only the full slide unlocks.
  const start = (await page.locator('.ios-slider__knob').boundingBox())!.x;
  await slide(page, 0.5);
  await expect(page.locator('.ios-lock')).toBeVisible();
  await expect.poll(async () => (await page.locator('.ios-slider__knob').boundingBox())!.x).toBe(start);
  await slide(page, 1);
  await expect(page.locator('.ios-lock')).toHaveCount(0);

  await page.reload();
  await expect(page.locator('.ios-lock')).toHaveCount(0);
});

test('tapping an icon opens the app full screen and Home returns', async ({ page }) => {
  await unlock(page);

  await page.locator('.ios-app[data-app-id="resume"]').tap();
  await expect(page.locator('.ios-navbar__title')).toHaveText('Résumé');
  await expect(page.locator('.ios-appview')).toContainText('Rafael Marcén');

  await page.locator('.ios-home').tap();
  await expect(page.locator('.ios-appview')).toHaveCount(0);
  await expect(page.locator('.ios-springboard')).toBeVisible();
});

test('Finder is absent, having no iPhone OS equivalent', async ({ page }) => {
  await unlock(page);
  await expect(page.locator('.ios-app[data-app-id="finder"]')).toHaveCount(0);
  await expect(page.locator('.ios-app[data-app-id="resume"]')).toHaveCount(1);
});

test('the résumé is readable and scrollable on a phone', async ({ page }) => {
  await unlock(page);
  await page.locator('.ios-app[data-app-id="resume"]').tap();

  const body = page.locator('.ios-appview .ios-scroll__body');
  const scrollable = await body.evaluate((el) => el.scrollHeight > el.clientHeight);
  expect(scrollable).toBe(true);

  // Nothing may overflow the viewport horizontally.
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  expect(overflow).toBe(false);
});

test('the whole 3:2 screen fits, upright and sideways', async ({ page }) => {
  await unlock(page);
  for (const size of [{ width: 390, height: 664 }, { width: 844, height: 390 }, { width: 320, height: 454 }]) {
    await page.setViewportSize(size);
    // The page hears about the new size a moment later.
    await expect(async () => {
      const screen = (await page.locator('.ios-screen').boundingBox())!;
      const home = (await page.locator('.ios-home').boundingBox())!;
      expect(screen.height / screen.width).toBeCloseTo(1.5, 1);
      expect(screen.x).toBeGreaterThanOrEqual(0);
      expect(home.y).toBeGreaterThanOrEqual(screen.y + screen.height);
      expect(home.y + home.height).toBeLessThanOrEqual(size.height);
    }).toPass({ timeout: 5000 });
  }
});

test('browser Back climbs out of an app one level at a time', async ({ page }) => {
  await unlock(page);
  await page.locator('.ios-app[data-app-id="sysprefs"]').tap();
  await page.getByRole('button', { name: 'General' }).tap();
  // Both titles are on screen during the slide, so wait for exactly one to be left.
  const titles = page.locator('.ios-navbar__title');
  await expect(titles).toHaveText(['General']);
  await page.goBack();
  await expect(titles).toHaveText(['Settings']);
  await page.goBack();
  await expect(page.locator('.ios-appview')).toHaveCount(0);
  await expect(page.locator('.ios-springboard')).toBeVisible();
});

test('the calculator adds up', async ({ page }) => {
  await unlock(page);
  await page.locator('.ios-app[data-app-id="calculator"]').tap();
  for (const key of ['1', '2', 'Multiply', '3', 'Equals']) {
    await page.getByRole('button', { name: key, exact: true }).tap();
  }
  await expect(page.locator('.calc__digits')).toHaveText('36');
});

test('a wallpaper chosen in Settings shows behind the icons and survives a reload', async ({ page }) => {
  const home = page.locator('.ios-springboard');
  await unlock(page);
  await expect(home).toHaveCSS('background-image', /ipod\/101\.jpg/);
  await page.locator('.ios-app[data-app-id="sysprefs"]').tap();
  await page.getByRole('button', { name: 'Wallpaper', exact: true }).tap();
  await page.getByRole('button', { name: 'Wallpaper 3', exact: true }).tap();
  await page.getByRole('button', { name: 'Set Wallpaper' }).tap();
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('aqua.prefs')!).iosWallpaper);
  await expect.poll(saved).toBe('102');
  await page.getByRole('button', { name: 'Home', exact: true }).tap();
  await expect(home).toHaveCSS('background-image', /ipod\/102\.jpg/);

  await page.reload();
  await expect(home).toHaveCSS('background-image', /ipod\/102\.jpg/);
  expect(await saved()).toBe('102');
});

test('a list still works after coming back to it', async ({ page }) => {
  await unlock(page);
  await page.locator('[data-app-id="sysprefs"]').tap();
  // Mid-slide the old title is still there, before the new one.
  const title = page.locator('.ios-navbar__title').last();
  for (const name of ['General', 'About']) await page.getByRole('button', { name, exact: true }).tap();
  await expect(title).toHaveText('About');
  await page.getByRole('button', { name: 'Back to General' }).tap();
  await expect(title).toHaveText('General');
  await page.getByRole('button', { name: 'Reset', exact: true }).tap({ timeout: 5000 });
  await expect(title).toHaveText('Reset');
});

/** The phone's text is painted on canvases; this is where one is, and whether it is dark. */
const glyphs = (page: Page, text: string) =>
  page.evaluate((text) => {
    const walker = document.createTreeWalker(document.querySelector('.ios-screen')!, NodeFilter.SHOW_TEXT);
    let last: { off: number; darkest: number } | null = null;
    while (walker.nextNode()) {
      const node = walker.currentNode as Text;
      if (node.data !== text) continue;
      const canvas = node.parentElement!.querySelector<HTMLCanvasElement>(':scope > canvas.ios-glyphs');
      if (!canvas) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      const want = range.getBoundingClientRect();
      const got = canvas.getBoundingClientRect();
      const { data } = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height);
      let darkest = 255;
      for (let i = 0; i < data.length; i += 4) if (data[i + 3]! > 250) darkest = Math.min(darkest, data[i]!);
      const middle = (r: DOMRect) => [(r.left + r.right) / 2, (r.top + r.bottom) / 2] as const;
      const [a, b] = [middle(want), middle(got)];
      last = { off: Math.hypot(a[0] - b[0], a[1] - b[1]), darkest };
    }
    return last;
  }, text);

test('text returns to its colour after a tap', async ({ page }) => {
  await unlock(page);
  await page.locator('[data-app-id="sysprefs"]').tap();
  for (const name of ['General', 'Reset', 'Reset All Settings']) await page.getByRole('button', { name, exact: true }).first().tap();
  await expect(page.locator('.ios-sheet')).toBeVisible();
  // The row behind the sheet, white while it was pressed.
  await expect
    .poll(() =>
      page.locator('.ios-cell canvas.ios-glyphs').last().evaluate((el) => {
        const canvas = el as HTMLCanvasElement;
        const { data } = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height);
        return data.some((v, i) => i % 4 === 0 && v < 40 && data[i + 3]! > 250);
      }),
    )
    .toBe(true);
});

test('an alert that zooms in has its words inside it', async ({ page }) => {
  await unlock(page);
  await page.clock.install();
  await page.reload();
  await page.locator('[data-app-id="clock"]').tap();
  await page.clock.runFor(1000);
  await page.getByRole('tab', { name: 'Timer' }).tap();
  await page.clock.runFor(500);
  await page.getByRole('button', { name: 'Start' }).tap();
  await page.clock.runFor(15 * 60_000 + 500);
  await expect(page.locator('.ios-alert')).toBeVisible();
  await expect.poll(async () => (await glyphs(page, 'Timer Done'))?.off ?? 999).toBeLessThan(12);
  await expect.poll(async () => (await glyphs(page, 'OK'))?.off ?? 999).toBeLessThan(12);
});

test('a label that fits is not cut short, and nothing slides sideways', async ({ page }) => {
  await unlock(page);
  await page.locator('[data-app-id="resume"]').tap();
  const label = page.locator('.ios-cell__label', { hasText: 'Senior iOS Software Engineer' }).first();
  await expect(label).toBeVisible();
  await expect.poll(async () => (await glyphs(page, 'Senior iOS Software Engineer'))?.off ?? 999).toBeLessThan(6);
  for (const id of ['safari', 'calendar']) {
    await page.goto('/');
    await page.locator(`[data-app-id="${id}"]`).tap();
    await page.locator('.ios-appview').waitFor();
    const slid = await page.evaluate(() =>
      [...document.querySelectorAll('.ios-screen, .ios-appview, .ios-nav, .mobsafari')].filter((el) => {
        el.scrollLeft = 50;
        el.scrollTop = 50;
        return el.scrollLeft || el.scrollTop;
      }).length,
    );
    expect(slid, `${id} can be dragged out of place`).toBe(0);
  }
});

test('bookmarks can be deleted, added to a folder and dragged into order', async ({ page }) => {
  await page.route(/^https?:\/\/(?!localhost|127|\[::1\])/, (r) => r.fulfill({ contentType: 'text/html', body: '' }));
  await page.addInitScript(() => {
    if (localStorage.getItem('aqua.prefs')) return;
    localStorage.setItem('aqua.prefs', JSON.stringify({
      hasBooted: true,
      iosDeletedBookmarks: ['https://palabro.app/'],
      iosBookmarks: [{ id: 'a', title: 'Alpha', url: 'https://a.example/' }, { id: 'b', title: 'Beta', url: 'https://b.example/' }],
    }));
  });
  await page.goto('/');
  await page.locator('[data-app-id="safari"]').tap();
  await page.getByRole('button', { name: 'Bookmarks', exact: true }).tap();
  await page.getByRole('button', { name: 'Edit', exact: true }).tap();
  const names = page.locator('.bookmarks__list .ios-cell__label');

  // The first tap only asks; a tap anywhere else takes it back.
  await page.getByRole('button', { name: 'Delete Google' }).tap();
  await expect(page.locator('.ios-edit[data-asking]')).toHaveCount(1);
  await page.getByRole('button', { name: 'New Folder' }).tap();
  await expect(page.locator('.ios-edit[data-asking]')).toHaveCount(0);
  await expect(names.nth(1)).toHaveText('Google');
  await page.getByRole('button', { name: 'Delete Google' }).tap();
  await page.locator('.ios-edit[data-asking] .ios-edit__delete').tap();
  await expect(names.nth(1)).not.toHaveText('Google');

  const grab = page.locator('.ios-edit[data-id="b"] .ios-edit__grab');
  await grab.scrollIntoViewIfNeeded();
  const box = (await grab.boundingBox())!;
  await page.mouse.move(box.x + 10, box.y + 20);
  await page.mouse.down();
  await page.mouse.move(box.x + 10, box.y + 20 - box.height, { steps: 5 });
  await page.mouse.up();
  await expect(names.last()).toHaveText('Alpha');

  await page.getByRole('button', { name: 'New Folder' }).tap();
  await page.getByLabel('Title').fill('Reading');
  await page.getByRole('button', { name: 'Back to Bookmarks' }).tap();
  await expect(names.last()).toHaveText('Reading');
});

test('a contact can be added, and is still there after a reload', async ({ page }) => {
  await unlock(page);
  await page.locator('[data-app-id="contact"]').tap();
  await page.getByRole('button', { name: 'Add', exact: true }).tap();
  const save = page.getByRole('button', { name: 'Save', exact: true }).last();
  await expect(save).toBeDisabled();
  await page.getByRole('button', { name: 'First Last' }).tap();
  await page.getByLabel('First', { exact: true }).fill('Ada');
  await page.getByLabel('Last', { exact: true }).fill('Lovelace');
  await save.tap();
  await page.getByRole('button', { name: 'Add new Phone' }).tap();
  await page.getByLabel('Phone', { exact: true }).fill('+1 555 010 0000');
  await page.getByRole('button', { name: 'Label: mobile' }).tap();
  await page.getByRole('button', { name: 'work', exact: true }).tap();
  await save.tap();
  await expect(page.locator('.contact__item')).toContainText('work');
  await save.tap();
  await expect(page.locator('.contact a.ios-cell')).toHaveAttribute('href', 'tel:+15550100000');

  await page.reload();
  await page.locator('[data-app-id="contact"]').tap();
  await expect(page.locator('.contact__row')).toHaveText(['Ada Lovelace', 'Rafa Marcén']);
});

test('Back closes the folder list before Add Bookmark, and nothing covered can be reached', async ({ page }) => {
  await page.route(/^https?:\/\/(?!localhost|127|\[::1\])/, (r) => r.fulfill({ contentType: 'text/html', body: '' }));
  await unlock(page);
  await page.locator('[data-app-id="safari"]').tap();
  await expect(page.locator('.ios-springboard')).toHaveAttribute('inert', '');
  await page.getByRole('button', { name: 'Add Bookmark' }).tap();
  await page.getByRole('button', { name: 'Add Bookmark', exact: true }).last().tap();
  const form = page.locator('.mobsafari__add');
  await expect(form).toBeVisible();
  await form.locator('.bookmarks__folder').tap();
  await expect(page.locator('.ios-modal')).toHaveCount(2);
  await expect(form).toHaveAttribute('inert', '');

  await page.goBack();
  await expect(page.locator('.ios-modal')).toHaveCount(1);
  await expect(form).not.toHaveAttribute('inert', '');
  await page.goBack();
  await expect(form).toHaveCount(0);
  await expect(page.locator('.mobsafari [inert]')).toHaveCount(0);
  await page.getByRole('button', { name: 'Home' }).tap();
  await expect(page.locator('.ios-springboard')).not.toHaveAttribute('inert', '');
});

test('Settings switches full screen, and follows when the phone leaves it', async ({ page }) => {
  await unlock(page);
  await page.locator('[data-app-id="sysprefs"]').tap();
  const full = page.getByRole('switch', { name: 'Full Screen' });
  await full.tap();
  await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(true);
  await expect(full).toHaveAttribute('aria-checked', 'true');

  await page.evaluate(() => document.exitFullscreen());
  await expect(full).toHaveAttribute('aria-checked', 'false');
});

test('a phone without full screen is not offered the switch', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(document, 'fullscreenEnabled', { value: undefined }));
  await unlock(page);
  await page.locator('[data-app-id="sysprefs"]').tap();
  await expect(page.getByRole('button', { name: /^Interface/ })).toBeVisible();
  await expect(page.getByRole('switch', { name: 'Full Screen' })).toHaveCount(0);
});

test('the screen and its Home button keep clear of the phone\'s own bars', async ({ page }) => {
  await page.goto('/');
  await page.addStyleTag({ content: '.ios { padding: 60px 0 34px !important; }' });
  await page.evaluate(() => window.dispatchEvent(new Event('resize')));
  const height = page.viewportSize()!.height;
  const screen = (await page.locator('.ios-screen').boundingBox())!;
  const home = (await page.locator('.ios-home').boundingBox())!;
  expect(screen.y).toBeGreaterThanOrEqual(60);
  expect(home.y).toBeGreaterThanOrEqual(screen.y + screen.height);
  expect(home.y + home.height).toBeLessThanOrEqual(height - 34);
});
