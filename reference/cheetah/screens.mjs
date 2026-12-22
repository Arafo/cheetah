/**
 * The desktop states that have a capture, and how to bring the site to each at 1:1.
 * Captures are 1024x768 frames from drive.mjs, in reference/shots/cheetah/ (not in git).
 */
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';

const HERE = path.dirname(new URL(import.meta.url).pathname);
export const SHOTS = path.join(HERE, '../shots/cheetah');
export const OUT = process.env.OUT ?? path.join(SHOTS, 'compare');
const BASE = process.env.BASE ?? 'http://[::1]:5173/';

const then = (...steps) => async (p) => {
  for (const step of steps) await step(p);
};
const settle = (ms = 400) => (p) => p.waitForTimeout(ms);
const closeAll = async (p) => {
  for (let n = 0; n < 5 && (await p.locator('.window').count()); n++) {
    await p.locator('.window[data-focused="true"] .window__light--close').click();
    await p.waitForTimeout(250);
  }
};
const dock = (name) => async (p) => {
  await p.locator(`.dock__tile[aria-label="${name}"]`).click();
  await p.mouse.move(600, 600);
  await p.waitForTimeout(600);
};
const press = (label) => (p) => p.locator(`.window[data-focused="true"] [aria-label="${label}"]`).first().click();
const choose = (label) => async (p) => { await p.locator('.menu__item', { hasText: label }).first().click(); await p.waitForTimeout(900); await p.mouse.move(600, 650); };
const titled = (name) => async (p) => { await p.locator('.menubar__item', { hasText: name }).first().click(); };

/** Drags the front window by its title bar and its bottom right corner, as a person would. */
const place = (x, y, w, h) => async (p) => {
  const win = p.locator('.window[data-focused="true"]');
  const at = await win.boundingBox();
  const drag = async (fx, fy, dx, dy) => {
    await p.mouse.move(fx, fy);
    await p.mouse.down();
    await p.mouse.move(fx + dx / 2, fy + dy / 2);
    await p.mouse.move(fx + dx, fy + dy);
    await p.mouse.up();
  };
  await drag(at.x + 100, at.y + 6, x - at.x, y - at.y);
  if (w) {
    const now = await win.boundingBox();
    const corner = [now.x + now.width - 2, now.y + now.height - 2];
    await drag(...corner, w - now.width, h - now.height);
  }
  await p.mouse.move(600, 650);
};

const finder = (view, ...steps) => then(closeAll, dock('Finder'), place(260, 105, 543, 427), ...steps, press(`${view} view`), settle());
const applications = (p) => p.locator('[data-place="applications"]').click();
const prefs = (...steps) => then(closeAll, dock('System Preferences'), place(53, 65), ...steps, settle());
// Another window shows round the edges of the captured one.
const BEHIND = [[640, 50, 670, 430], [35, 345, 670, 430]];
const GRAPHITE = { prefs: { appearance: 'graphite' } };
const FINDER = [240, 90, 830, 560];

/*
 * The site's disk and Dock hold the site's own things. To compare the drawing and not the
 * contents, these put the captured names on the site's rows and leave the site's icons
 * out of the comparison.
 */
const APPS = `Address Book|5/1/01, 3:54 PM|1.7 MB
AppleScript|5/8/01, 5:11 PM|
Calculator|5/1/01, 3:25 PM|448 KB
Chess|5/1/01, 3:41 PM|1.1 MB
Clock|5/1/01, 3:21 PM|372 KB
Dock Extras|8/13/26, 3:53 PM|
Image Capture|5/1/01, 3:51 PM|448 KB
Internet Connect|5/1/01, 3:25 PM|788 KB
Internet Explorer|2/25/01, 1:44 AM|
Mail|5/1/01, 3:48 PM|5 MB
Preview|5/1/01, 3:52 PM|1.9 MB
QuickTime Player|5/1/01, 3:46 PM|4.6 MB
Sherlock|5/1/01, 3:53 PM|6.6 MB
Stickies|5/1/01, 3:18 PM|884 KB
System \u2026erences|5/1/01, 3:37 PM|424 KB
TextEdit|5/1/01, 3:25 PM|1.2 MB
Utilities|5/8/01, 5:14 PM|`;
const listRows = `{
  const rows = [...document.querySelectorAll('.finder__listrow')];
  const list = rows[0].parentElement;
  const names = ${JSON.stringify(APPS)}.split('\\n').map((l) => l.split('|'));
  while (list.children.length < names.length) list.append(rows[0].cloneNode(true));
  names.forEach(([name, when, size], i) => {
    const r = list.children[i];
    r.querySelector('.finder__arrow')?.remove();
    r.querySelector('.finder__name').textContent = name;
    r.querySelector('.finder__col--modified').textContent = when;
    r.querySelector('.finder__col--size').textContent = size || '--';
    r.querySelector('.finder__col--kind').textContent = size || name === 'x' ? 'Application' : 'Folder';
    if (!size) r.firstElementChild.insertAdjacentHTML('afterbegin', '<button class="finder__arrow"></button>');
  });
}`;
const columnRows = `{
  const columns = [...document.querySelectorAll('.finder__column')];
  const column = columns.at(-2), row = column.firstElementChild;
  const names = ${JSON.stringify(APPS)}.split('\\n').map((l) => l.split('|')[0].replace('System \u2026erences', 'System Preferences'));
  column.replaceChildren(...names.map((name) => {
    const r = row.cloneNode(true);
    r.setAttribute('aria-selected', String(name === 'Chess'));
    r.querySelector('.finder__name').textContent = name;
    return r;
  }));
  columns.at(-1).querySelector('.finder__facts').innerHTML = ['Kind:  Application', 'Size:  1.1 MB', 'Created:  5/1/01', 'Modified:  5/1/01', 'Version:  1.1'].map((t) => '<div>' + t + '</div>').join('');
}`;
const dockTiles = `{
  const dock = document.querySelector('.dock'), all = [...dock.querySelectorAll('.dock__tile')];
  const size = parseFloat(all[1].style.left) - parseFloat(all[0].style.left);
  const last = all.at(-1), line = dock.querySelector('.dock__line');
  const gap = parseFloat(last.style.left) - parseFloat(line.style.left), end = parseFloat(dock.style.width) - parseFloat(last.style.left);
  const lineAt = parseFloat(line.style.left) - parseFloat(all.at(-2).style.left);
  all.slice(6, -1).forEach((t) => t.remove());
  const sixth = parseFloat(all[5].style.left);
  line.style.left = sixth + lineAt + 'px';
  last.style.left = sixth + lineAt + gap + 2 * size + 'px';
  dock.style.width = parseFloat(last.style.left) + end + 'px';
  dock.style.left = (innerWidth - parseFloat(dock.style.width)) / 2 + 'px';
}`;

/**
 * `area` is what is compared, `skip` what is left out of it (the emulator's pointer);
 * `tweak` gives the site's screen the words and pictures the captured one shows.
 */
export const SCREENS = {
  'menubar': { shot: 'finder-computer', at: '15:45', area: [0, 0, 1024, 50], go: closeAll },
  'dock': { shot: 'finder-computer', at: '15:45', area: [190, 685, 834, 768], go: closeAll, tweak: dockTiles, skip: [[268, 696, 588, 763], [619, 696, 748, 763]] },
  'finder-icon': { shot: 'finder-computer', at: '15:45', area: FINDER, go: finder('Icon') },
  'finder-list': { shot: 'finder-apps-list', at: '15:48', area: FINDER, go: finder('List', applications), tweak: listRows, skip: [[290, 200, 310, 516], [470, 110, 492, 125]] },
  'finder-column': { shot: 'finder-apps-column', at: '15:49', area: FINDER, go: finder('Column', applications, press('Column view'), (p) => p.locator('.finder__column').last().locator('.finder__row').nth(1).click()), tweak: columnRows, skip: [[262, 183, 281, 516], [590, 195, 730, 330], [470, 110, 492, 125]] },
  'menu-apple': { shot: 'menu-apple-finder', at: '15:46', area: [0, 0, 260, 320], skip: [[15, 10, 32, 34]], go: then(finder('Icon'), (p) => p.locator('.menubar__apple').click(), settle()) },
  'menu-file': { shot: 'menu-file', at: '15:45', area: [60, 0, 340, 320], skip: [[136, 8, 152, 30]], go: then(finder('Icon'), titled('File'), settle()) },
  'sysprefs': { shot: 'sysprefs', at: '15:45', area: [35, 50, 670, 430], go: prefs(), skip: BEHIND },
  'sp-dock': { shot: 'sp-dock', at: '15:46', area: [35, 50, 670, 400], go: prefs(press('Dock')), skip: BEHIND },
  'about-this-mac': { shot: 'about-this-mac', at: '15:50', area: [378, 115, 645, 427], go: then(closeAll, (p) => p.locator('.menubar__apple').click(), choose('About This Mac')) },
  'about-finder': { shot: 'about', at: '15:50', area: [368, 130, 656, 336], go: then(closeAll, titled('Finder'), choose('About The Finder')) },
  'finder-prefs': { shot: 'finder-prefs', at: '15:50', area: [290, 216, 734, 573], skip: [[447, 255, 540, 330]], go: then(closeAll, titled('Finder'), choose('Preferences…')) },
  'force-quit': { shot: 'force-quit', at: '15:50', area: [339, 129, 685, 413], skip: [[360, 205, 649, 247]], go: then(closeAll, (p) => p.locator('.menubar__apple').click(), choose('Force Quit…')) },
  'log-out': { shot: 'logout', at: '15:50', area: [303, 195, 720, 346], go: then(closeAll, (p) => p.locator('.menubar__apple').click(), choose('Log Out…')) },
  'inactive': { shot: 'about', at: '15:50', area: FINDER, go: then(finder('Column', applications, press('Column view'), (p) => p.locator('.finder__column').last().locator('.finder__row').nth(1).click()), titled('Finder'), choose('About The Finder')), tweak: columnRows, skip: [[350, 115, 675, 360], [262, 183, 281, 516], [590, 195, 730, 330], [470, 110, 492, 125]] },
  'sp-keyboard': { shot: 'sp-keyboard', at: '15:46', area: [35, 50, 670, 345], go: prefs(press('Keyboard')), skip: BEHIND },
  'sp-mouse': { shot: 'sp-mouse', at: '15:46', area: [35, 50, 670, 370], go: prefs(press('Mouse')), skip: BEHIND },
  'sp-update': { shot: 'sp-update', at: '15:46', area: [35, 50, 670, 410], go: prefs(press('Software Update')), skip: [[640, 50, 670, 430]] },
  'sp-date': { shot: 'sp-date', at: '15:57:15', area: [35, 50, 670, 515], go: prefs(press('Date & Time')), skip: [[640, 50, 670, 545]] },
  'sp-startup': { shot: 'sp-startup', at: '15:46', area: [35, 50, 670, 375], go: prefs(press('Startup Disk')), skip: [[640, 50, 670, 430], [60, 150, 635, 290], [530, 310, 640, 345]] },
  'sp-general': { shot: 'sp-general', at: '15:46', area: [35, 50, 670, 380], go: prefs(press('General')), skip: BEHIND },
  // The same again in Graphite. The Finder's window is behind the preferences, and they behind it.
  'g-menubar': { ...GRAPHITE, shot: 'graphite-general', at: '17:15', area: [0, 0, 1024, 50], go: prefs() },
  'g-general': { ...GRAPHITE, shot: 'graphite-general', at: '17:15', area: [53, 65, 648, 348], go: prefs(press('General')) },
  'g-popup': { ...GRAPHITE, shot: 'graphite-popup', at: '17:15', area: [230, 130, 580, 200], skip: [[378, 178, 394, 200]], go: prefs(press('General'), (p) => p.locator('[data-pref="appearance"]').click(), (p) => p.mouse.move(900, 600)) },
  'g-sysprefs': { ...GRAPHITE, shot: 'graphite-sysprefs', at: '17:15', area: [53, 65, 648, 398], go: prefs() },
  'g-dock': { ...GRAPHITE, shot: 'graphite-dock', at: '17:16', area: [53, 65, 648, 365], go: prefs(press('Dock')) },
  'g-date': { ...GRAPHITE, shot: 'graphite-date', at: '17:16:33', area: [53, 65, 648, 519], go: prefs(press('Date & Time')) },
  'g-update': { ...GRAPHITE, shot: 'graphite-update', at: '17:16', area: [53, 65, 648, 412], go: prefs(press('Software Update')) },
  'g-list': { ...GRAPHITE, shot: 'graphite-list', at: '17:17', area: [260, 105, 803, 532], go: finder('List', applications), tweak: `${listRows} document.querySelectorAll('.finder__listrow')[2].setAttribute('aria-selected', 'true')`, skip: [[290, 200, 310, 532], [470, 110, 492, 125], [440, 516, 560, 520]] },
  'g-menu': { ...GRAPHITE, shot: 'graphite-menu', at: '17:17', area: [0, 0, 231, 305], skip: [[88, 98, 104, 120], [53, 65, 231, 94], [53, 116, 231, 305]], go: then(closeAll, (p) => p.locator('.menubar__apple').click(), (p) => p.mouse.move(90, 104), settle(700)) },
};

export const golden = (name) => fs.readFileSync(path.join(SHOTS, `${SCREENS[name].shot ?? name}.png`));

export async function open() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME,
    // Playwright hides scroll bars; the system being compared with had them.
    ignoreDefaultArgs: ['--hide-scrollbars'],
  });
  async function visit(name) {
    const spec = SCREENS[name];
    const context = await browser.newContext({ viewport: { width: 1024, height: 768 }, timezoneId: 'America/Los_Angeles', locale: 'en-US' });
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    await page.addInitScript((p) => localStorage.setItem('aqua.prefs', JSON.stringify({ hasBooted: true, ...p })), spec.prefs ?? {});
    await page.route(/^https?:\/\/(?!\[::1\]|localhost|127)/, (r) => r.fulfill({ contentType: 'text/html', body: '' }));
    await page.clock.setFixedTime(new Date(`2026-12-21T${spec.at.length > 5 ? spec.at : `${spec.at}:20`}-08:00`));
    await page.goto(BASE);
    await page.locator('.window').waitFor();
    if (process.env.EXTRA_CSS) await page.addStyleTag({ content: process.env.EXTRA_CSS });
    await page.waitForTimeout(500);
    await spec.go?.(page);
    if (spec.tweak) {
      await page.evaluate(spec.tweak);
      await page.waitForTimeout(100);
    }
    return page;
  }
  return { browser, visit };
}
