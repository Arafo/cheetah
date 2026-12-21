/**
 * The site's phone screens that have a capture, and how to bring each one up at 1:1.
 * Shared by compare.mjs and labels.mjs.
 */
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';

const HERE = path.dirname(new URL(import.meta.url).pathname);
const SHOTS = path.join(HERE, '../shots/iphoneos');
export const OUT = process.env.OUT ?? path.join(SHOTS, 'compare');
const BASE = process.env.BASE ?? 'http://[::1]:5173/';

const app = (id) => async (p) => {
  await p.locator(`.ios-app[data-app-id="${id}"]`).click();
  await p.locator('.ios-appview').waitFor();
};
const then = (...steps) => async (p) => {
  for (const step of steps) await step(p);
};
const tap = (name, role = 'button') => (p) => p.getByRole(role, { name, exact: true }).first().click();

const settle = (p) => p.waitForTimeout(500);
const newContact = then(app('contact'), tap('Add'), settle);
const save = then(settle, (p) => p.getByRole('button', { name: 'Save', exact: true }).last().click(), settle);
const toEnd = then(settle, (p) => p.evaluate(() => {
  const body = [...document.querySelectorAll('.ios-scroll__body')].pop();
  body.scrollTop = body.scrollHeight;
}));
const appleBookmarks = () => {
  const names = ['History', 'Apple', 'Yahoo!', 'Google'];
  [...document.querySelectorAll('.bookmarks__list .ios-cell')].forEach((cell, i) => {
    if (names[i]) cell.querySelector('.ios-cell__label').textContent = names[i];
    else (cell.closest('.ios-edit') ?? cell).remove();
  });
};

/**
 * `at` is the time on the captured screen; `area` limits the diff to what exists in both;
 * `tweak` gives the site's screen the words the captured one shows.
 */
export const SCREENS = {
  // The iPod's Dock and row pitch are its own, so its icons are lined up by hand.
  'home': {
    at: '07:04', area: [0, 20, 320, 200],
    tweak: () => {
      // The real home screen has no wallpaper.
      const board = document.querySelector('.ios-springboard');
      board.removeAttribute('data-wallpaper');
      board.style.backgroundImage = 'none';
      const order = ['safari', 'youtube', 'calendar', 'contact', 'clock', 'calculator', 'sysprefs'];
      const slots = [0, 1, 2, 3].map((n) => document.querySelectorAll('.ios-grid .ios-app')[n].style.left);
      for (const icon of document.querySelectorAll('.ios-app')) {
        const n = order.indexOf(icon.dataset.appId);
        if (n < 0) { icon.style.display = 'none'; continue; }
        document.querySelector('.ios-grid').append(icon);
        icon.style.left = slots[n % 4];
        icon.style.top = `${35 + 90 * Math.floor(n / 4)}px`;
      }
    },
  },
  'calc': { at: '07:05', go: app('calculator') },
  'calc-78': { at: '07:07', go: then(app('calculator'), tap('8')) },
  'clock-world': { at: '07:05:38', go: app('clock'), prefs: { iosCities: ['America/Los_Angeles'] } },
  'clock-alarm': { at: '07:05', go: then(app('clock'), tap('Alarm', 'tab')) },
  'clock-stop': { at: '07:05', go: then(app('clock'), tap('Stopwatch', 'tab')) },
  'clock-timer': { at: '07:05', go: then(app('clock'), tap('Timer', 'tab')), area: [0, 20, 320, 240] },
  'cal-month': { at: '07:07', go: app('calendar') },
  'brightness': { at: '07:07', go: then(app('sysprefs'), tap('Brightness')), area: [0, 20, 320, 118], prefs: { iosBrightness: 0.5 }, tweak: () => document.querySelector('.ios-dimmer').remove() },
  'wallpaper-prev': { at: '07:07', go: then(app('sysprefs'), tap('Wallpaper'), tap('Wallpaper 1')), area: [0, 20, 320, 480] },
  'set-general': { at: '07:05', go: then(app('sysprefs'), tap('General')), area: [0, 20, 320, 118] },
  'set-about': { at: '07:05', go: then(app('sysprefs'), tap('General'), tap('About')), area: [0, 20, 312, 480],
    tweak: () => {
      const view = document.querySelector('.ios-nav__content > :last-child');
      view.querySelector('.ios-group__header').firstChild.data = 'iPod touch';
      const cells = view.querySelector('.ios-group__cells');
      const rows = [['Songs', '0'], ['Videos', '0'], ['Photos', '0'], ['Version', '1.1 (3A101a)'], ['Serial Number', 'ABCDEFG'], ['Model', 'MA623B'], ['Wi-Fi Address', 'N/A']];
      while (cells.children.length < rows.length) cells.append(cells.children[1].cloneNode(true));
      rows.forEach(([label, value], i) => {
        cells.children[i].querySelector('.ios-cell__label').textContent = label;
        cells.children[i].querySelector('.ios-cell__value').textContent = value;
      });
    },
  },
  'safari-page': {
    at: '07:08', go: app('safari'), area: [0, 20, 320, 480],
    tweak: () => document.querySelectorAll('.mobsafari__title, .mobsafari__url').forEach((el) => (el.textContent = '')),
  },
  'safari': { at: '07:05', go: then(app('safari'), tap('Bookmarks')), tweak: appleBookmarks },
  'safari-edit': { at: '10:29', go: then(app('safari'), tap('Bookmarks'), tap('Edit')), tweak: appleBookmarks },
  'safari-delete': { at: '10:29', go: then(app('safari'), tap('Bookmarks'), tap('Edit'), tap('Delete Palabro')), tweak: appleBookmarks },
  'contacts': {
    at: '07:06', go: app('contact'),
    tweak: () => document.querySelectorAll('.contact .ios-plain__header, .contact .ios-cell').forEach((el) => el.remove()),
  },
  'contact-new': { at: '10:31', go: newContact },
  'contact-fields': { at: '10:33', go: then(newContact, tap('Add Field'), toEnd) },
  'contact-birthday': { at: '10:34', go: then(newContact, tap('Add Field'), tap('Birthday')) },
  'contact-named': { at: '10:34', go: then(newContact, tap('Add Field'), tap('Birthday'), save) },
  'contact-date': { at: '10:35', go: then(newContact, tap('Add Field'), tap('Date')) },
  'contact-label': { at: '10:35', go: then(newContact, tap('Add Field'), tap('Date'), tap('Label: anniversary')), area: [0, 20, 260, 170] },
  'contact-filled': { at: '10:36', go: then(newContact, tap('Add Field'), tap('Date'), save, toEnd) },
  'contact-delete': { at: '10:36', go: then(newContact, tap('Add Field'), tap('Date'), save, toEnd, tap('Delete anniversary December 21, 2026')) },
  'photos': { at: '07:06', go: app('photos'), area: [80, 0, 320, 64] },
};

export const golden = (name) => fs.readFileSync(path.join(SHOTS, `${SCREENS[name].shot ?? name}.png`));

/** `patch` may rewrite the typesetter's code as it is served. */
export async function open({ patch } = {}) {
  const browser = await chromium.launch({ executablePath: process.env.CHROME });
  async function visit(name) {
    const spec = SCREENS[name];
    const context = await browser.newContext({
      viewport: { width: 320, height: 540 },
      timezoneId: 'America/Los_Angeles',
      locale: 'en-US',
    });
    const page = await context.newPage();
    await page.addInitScript((prefs) => {
      localStorage.setItem('aqua.prefs', JSON.stringify({ hasBooted: true, ...prefs }));
    }, spec.prefs ?? {});
    await page.route(/^https?:\/\/(?!\[::1\]|localhost|127)/, (r) => r.fulfill({ contentType: 'text/html', body: '' }));
    // The capture previews an iPod wallpaper the site does not ship; borrow it if it is here.
    const borrowed = path.join(SHOTS, 'wallpaper-02.png');
    if (fs.existsSync(borrowed)) await page.route('**/ipod/100.jpg', (r) => r.fulfill({ path: borrowed, contentType: 'image/png' }));
    if (patch) await page.route('**/text/typeset.ts*', async (r) => { const got = await r.fetch(); await r.fulfill({ response: got, body: patch(await got.text()) }); });
    await page.clock.setFixedTime(new Date(`2026-12-21T${spec.at.length > 5 ? spec.at : `${spec.at}:20`}-08:00`));
    await page.goto(BASE);
    await page.locator('.ios-springboard').waitFor();
    if (process.env.EXTRA_CSS) await page.addStyleTag({ content: process.env.EXTRA_CSS });
    await spec.go?.(page);
    await page.waitForTimeout(700);
    await page.evaluate(() => Promise.all(document.getAnimations().filter((a) => a.effect.getComputedTiming().endTime < Infinity).map((a) => a.finished.catch(() => 0))));
    if (spec.tweak) {
      await page.evaluate(spec.tweak);
      await page.waitForTimeout(100);
    }
    return page;
  }
  return { browser, visit };
}
