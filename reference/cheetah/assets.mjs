/**
 * Cuts the desktop's artwork out of an installed 10.0.
 *
 *   node reference/cheetah/assets.mjs "/Volumes/Macintosh HD"
 *
 * Writes public/aqua (controls, blue and graphite) and the system's own icons in
 * public/icons. HIToolbox stores its bitmaps with the colour already multiplied by the
 * alpha; PNG wants it the other way, so every pixel is divided back. Skipping that is
 * what used to leave a dark rim around each soft edge.
 *
 * HIToolbox keeps a control as separate end caps and a tileable middle. They are joined
 * here into one picture per state, ready for `border-image`.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { decodePng, encodePng } from '../crop.ts';
import { frames, readResources } from '../extras-rsrc.ts';
import { decodeFamily, sizesIn } from '../icns.ts';

const DISK = process.argv[2] ?? '/Volumes/Macintosh HD';
const PUBLIC = path.join(path.dirname(new URL(import.meta.url).pathname), '../../public');
const HI = `${DISK}/System/Library/Frameworks/Carbon.framework/Versions/A/Frameworks/HIToolbox.framework/Versions/A/Resources`;

const byId = (list) => new Map(list.map((r) => [r.id, r]));
const pxm = byId(readResources(`${HI}/Extras.rsrc`));
const icns = byId(readResources(`${HI}/HIToolbox.rsrc`, 'icns'));

const blank = (width, height) => ({ width, height, pixels: new Uint8Array(width * height * 4) });
function put(to, from, x, y, [sx, sy, w, h] = [0, 0, from.width, from.height]) {
  for (let j = 0; j < h; j++) {
    const at = ((sy + j) * from.width + sx) * 4;
    to.pixels.set(from.pixels.subarray(at, at + w * 4), ((y + j) * to.width + x) * 4);
  }
  return to;
}
/** Lays one picture over another. */
function over(to, from, x, y) {
  for (let j = 0; j < from.height; j++) for (let i = 0; i < from.width; i++) {
    const [s, d] = [(j * from.width + i) * 4, ((y + j) * to.width + x + i) * 4];
    const [a, b] = [from.pixels[s + 3] / 255, to.pixels[d + 3] / 255];
    const all = a + b * (1 - a);
    if (!a) continue;
    for (let k = 0; k < 3; k++) to.pixels[d + k] = Math.round((from.pixels[s + k] * a + to.pixels[d + k] * b * (1 - a)) / all);
    to.pixels[d + 3] = Math.round(all * 255);
  }
  return to;
}
const save = (file, im) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, encodePng(im));
};

function frame(id, k = 0) {
  const f = frames(pxm.get(id))[k];
  const px = f.pixels.slice();
  for (let i = 0; i < px.length; i += 4) {
    const a = px[i + 3];
    if (a && a < 255) for (let c = 0; c < 3; c++) px[i + c] = Math.min(255, Math.round((px[i + c] * 255) / a));
  }
  return { ...f, pixels: px };
}

/** Both ends of `caps` with `fill` between them. */
function across(caps, fill) {
  const half = caps.width / 2;
  const out = blank(caps.width + fill.width, caps.height);
  put(out, caps, 0, 0, [0, 0, half, caps.height]);
  put(out, fill, half, 0);
  return put(out, caps, half + fill.width, 0, [half, 0, half, caps.height]);
}
function down(caps, fill) {
  const half = caps.height / 2;
  const out = blank(caps.width, caps.height + fill.height);
  put(out, caps, 0, 0, [0, 0, caps.width, half]);
  put(out, fill, 0, half);
  return put(out, caps, 0, half + fill.height, [0, half, caps.width, half]);
}
/** Corners in one picture, top and bottom in one, left and right in one, and a middle. */
function nine(corners, tb, lr, fill) {
  const cw = corners.width / 2;
  const ch = Math.ceil(corners.height / 2);
  const low = corners.height - ch;
  const [mw, mh] = [tb.width, lr.height];
  const out = blank(cw * 2 + mw, corners.height + mh);
  put(out, corners, 0, 0, [0, 0, cw, ch]);
  put(out, corners, cw + mw, 0, [cw, 0, cw, ch]);
  put(out, corners, 0, ch + mh, [0, ch, cw, low]);
  put(out, corners, cw + mw, ch + mh, [cw, ch, cw, low]);
  put(out, tb, cw, 0, [0, 0, mw, ch]);
  put(out, tb, cw, ch + mh, [0, ch, mw, low]);
  put(out, lr, 0, ch, [0, 0, cw, mh]);
  put(out, lr, cw + mw, ch, [cw, 0, cw, mh]);
  if (fill) put(out, fill, cw, ch, [0, 0, mw, mh]);
  return out;
}
const faded = (f, a) => ({ ...f, pixels: f.pixels.map((v, i) => (i % 4 === 3 ? Math.round(v * a) : v)) });
/** Every frame, one under the other. */
function strip(id, count = frames(pxm.get(id)).length) {
  const all = Array.from({ length: count }, (_, k) => frame(id, k));
  const out = blank(all[0].width, all[0].height * count);
  all.forEach((f, k) => put(out, f, 0, k * f.height));
  return out;
}

/* ---- controls. Each pair of ids is the blue artwork and its graphite twin. */
for (const [dir, g] of [['aqua', 0], ['aqua/graphite', 1]]) {
  const out = (name, im) => save(path.join(PUBLIC, dir, `${name}.png`), im);
  const pick = (blue, graphite) => (g ? graphite : blue);

  const [push, pushFill] = [pick(2009, 2233), pick(2010, 2234)];
  ['button', 'button-default', 'button-disabled', 'button-pressed'].forEach((name, k) =>
    out(name, across(frame(push, k), frame(pushFill, k))));

  out('check', strip(pick(300, 2231)));
  out('radio', strip(pick(310, 2232)));

  const ends = pick(2016, 2236);
  for (const [name, end, text] of [['popup', 0, 0], ['popup-pressed', 1, 1], ['popup-disabled', 2, 2], ['popup-inactive', 3, 0]]) {
    const [cap, fill, arrow] = [frame(2014, text), frame(2015, text), frame(ends, end)];
    const im = blank(9 + 8 + 24, 26);
    put(im, cap, 0, 0, [0, 0, 9, 26]);
    put(im, fill, 9, 0);
    out(name, over(put(im, arrow, 17, 0, [24, 0, 24, 26]), frame(350), 17 + 7, 2 + 4));
  }
  // The three-way switch in the Finder's toolbar: white pieces, and blue ones for the choice.
  const [white, whiteFill, blue] = [frame(2014), frame(2015), frame(ends)];
  out('segments', across(white, whiteFill));
  const on = blank(48, 26);
  out('segments-on', put(on, blue, 0, 0));

  out('tab-on', across(frame(pick(2396, 2406), 0), frame(pick(2398, 2412), 0)));
  out('tab-bar', frame(pick(2383, 2395), 0));
  out('slider-thumb', strip(pick(2011, 2235)));
  out('slider-round', strip(pick(2056, 2246)));
  out('scroll-thumb-v', down(frame(pick(2041, 2239)), frame(pick(2044, 2240))));
  out('scroll-thumb-h', across(frame(pick(2033, 2237)), frame(pick(2036, 2238))));
  out('scroll-up', strip(pick(321, 2356)));
  out('scroll-down', strip(pick(322, 2362)));
  out('scroll-left', strip(pick(331, 2282)));
  out('scroll-right', strip(pick(332, 2287)));
  out('light-close', strip(pick(200, 10161), 6));
  out('light-min', strip(pick(210, 10171)));
  out('light-zoom', strip(pick(220, 10181)));
  out('small-close', strip(pick(201, 10212)));
  out('small-min', strip(pick(211, 10213)));
  out('small-zoom', strip(pick(221, 10214)));
  out('lozenge', strip(pick(3080, 3082)));
  out('round-button', strip(pick(2377, 2466)));
  out('header-on', frame(pick(2223, 2260), 0));
  out('header-on-sep', frame(pick(2221, 2254), 0));
  out('apple', strip(pick(2030, 10001)));
  out('menu-title-on', frame(pick(2062, 10011), 0));
  out('menu-item-on', frame(pick(2063, 10021), 0));
  out('progress-on', frame(pick(2820, 10091), 0));
}

const plain = (name, im) => save(path.join(PUBLIC, 'aqua', `${name}.png`), im);
plain('tab', across(frame(2400, 0), frame(2413, 0)));
plain('tab-pressed', across(frame(2400, 1), frame(2413, 1)));
plain('tab-on-inactive', across(frame(2397, 0), frame(2399, 0)));
plain('slider-track', across(frame(2012), frame(2013)));
plain('field', nine(frame(2324), frame(2325), frame(2326)));
plain('image-well', nine(frame(2047), frame(2048), frame(2049), frame(2050)));
// The arrows' pictures run 12px into the track, as the cup the thumb comes to rest in.
const trackV = blank(15, 32);
put(trackV, frame(321), 0, 0, [0, 16, 15, 12]);
put(trackV, frame(2040, 0), 0, 12);
plain('scroll-track-v', put(trackV, frame(322), 0, 20, [0, 0, 15, 12]));
const trackH = blank(32, 15);
put(trackH, frame(331), 0, 0, [16, 0, 12, 15]);
put(trackH, frame(2032, 0), 12, 0);
plain('scroll-track-h', put(trackH, frame(332), 20, 0, [0, 0, 12, 15]));
plain('scroll-empty-v', frame(2040, 1));
plain('scroll-empty-h', frame(2032, 1));
plain('scroll-thumb-v-off', down(frame(2138), frame(2045)));
plain('scroll-thumb-h-off', across(frame(2106), frame(2123)));
plain('grow', strip(450));
plain('titlebar', across(frame(2004, 0), frame(2005, 0)));
plain('titlebar-off', across(frame(2004, 1), frame(2005, 1)));
plain('titlebar-small', frame(2210));
plain('menubar', frame(2029));
plain('menubar-caps', frame(2028));
// The menu is drawn at 90%: solved from the pixels over the desktop and over a window.
plain('menu', faded(frame(2061), 0.9));
plain('menu-callout', frame(3090));
plain('menu-arrow', strip(250, 3));
plain('menu-check', strip(260));
plain('menu-bullet', strip(262));
plain('header', frame(2224, 0));
plain('header-pressed', frame(2224, 1));
plain('header-sort', strip(2220));
plain('disclosure', strip(340, 8));
plain('sheet', frame(2275));

/* The arrow, dot for dot. It is drawn by the window server and is in no resource file. */
const ARROW = [
  'oo', 'o#o', 'o##o', 'o###o', 'o####o', 'o#####o', 'o######o', 'o#######o', 'o########o',
  'o#####ooooo', 'o##o##o', 'o#o o##o', 'oo  o##o', 'o    o##o', '     o##o', '      ooo',
];
const arrow = blank(16, 16);
ARROW.forEach((row, y) => [...row].forEach((c, x) => {
  if (c !== ' ') arrow.pixels.set(c === '#' ? [0, 0, 0, 255] : [255, 255, 255, 255], (y * 16 + x) * 4);
}));
plain('arrow', arrow);

/* The squares, lines and columns on the Finder's view switch, measured off its toolbar. */
const VIEWS = [(x, y) => (x % 7 < 4 && y % 6 < 4 && x < 11 && (x % 7 % 3 === 0 || y % 6 % 3 === 0)),
  (x, y) => x < 11 && y % 3 === 0, (x, y) => x % 4 === 0 || y === 0 || y === 9];
VIEWS.forEach((ink, k) => {
  const im = blank(k === 2 ? 13 : 11, 10);
  for (let y = 0; y < 10; y++) for (let x = 0; x < im.width; x++) if (ink(x, y)) im.pixels.set([14, 14, 14, 255], (y * im.width + x) * 4);
  plain(`view-${['icon', 'list', 'column'][k]}`, im);
});

/* ---- icons */
const icon = (name, file, side) => save(path.join(PUBLIC, 'icons', `${name}.png`), decodeFamily(file, side ?? sizesIn(file).at(-1)));
const both = (name, file) => {
  icon(name, file);
  icon(`${name}-16`, file, 16);
};
const system = (id) => icns.get(id).data;
const app = (p) => fs.readFileSync(`${DISK}/${p}`);

both('finder', app('System/Library/CoreServices/Finder.app/Contents/Resources/Finder.icns'));
both('sysprefs', app('Applications/System Preferences.app/Contents/Resources/PrefApp.icns'));
both('preview', app('Applications/Preview.app/Contents/Resources/preview.icns'));
both('contact', app('Applications/Mail.app/Contents/Resources/app.icns'));
both('terminal', app('Applications/Utilities/Terminal.app/Contents/Resources/icon.icns'));
both('pdf', app('Applications/Preview.app/Contents/Resources/PDF.icns'));
both('text', app('Applications/TextEdit.app/Contents/Resources/txt.icns'));
both('document', system(-4000).length && sizesIn(system(-4000)).includes(16) ? system(-4000) : app('Applications/TextEdit.app/Contents/Resources/rtf.icns'));
both('folder', system(-3999));
both('disk', system(-3995));
both('network', system(-20785));
both('folder-apps', system(-21638));
both('folder-docs', system(-21640));
both('home', system(-21666));
icon('prefs/showall', app('Applications/System Preferences.app/Contents/Resources/PrefApp.icns'), 32);
icon('trash', system(-3993));
icon('caution', system(-3821));
icon('computer-16', app('System/Library/CoreServices/Finder.app/Contents/Resources/computer.icns'), 32);
icon('tb-back', system(-20721), 32);
for (const [name, file] of [['computer', 'computer'], ['home', 'home'], ['favorites', 'favorites'], ['apps', 'apps'], ['docs', 'docs']]) {
  icon(`tb-${name}`, app(`System/Library/CoreServices/Finder.app/Contents/Resources/${file}.icns`), 32);
}

/* ---- preference panes: 32x32 TIFFs, which sips converts as they are */
const PANES = {
  classic: 'Classic/Classic', colorsync: 'ColorSync/ColorSync', datetime: 'DateAndTime/DateAndTime',
  displays: 'Displays/Monitors', dock: 'Dock/Dock', energy: 'EnergySaver/EnergySaver',
  general: 'Appearance/Appearance', international: 'Localization/Localization', internet: 'Internet/Internet',
  keyboard: 'Keyboard/Keyboard', login: 'Login/Login', mouse: 'Mouse/Mouse', network: 'Network/Network',
  quicktime: 'QuickTime/QuickTime', screensaver: 'ScreenSaver/ScreenSaver', sharing: 'SharingPref/SharingPref',
  update: 'SoftwareUpdate/SoftwareUpdate', sound: 'Sound/Sound', speech: 'Speech/Speech',
  startup: 'StartupDisk/StartupDisk', users: 'UsersPref/UsersPref',
};
const tmp = path.join(os.tmpdir(), `pane-${process.pid}.png`);
for (const [name, at] of Object.entries(PANES)) {
  const [bundle, file] = at.split('/');
  execFileSync('sips', ['-s', 'format', 'png', `${DISK}/System/Library/Preferences/${bundle}.preference/Contents/Resources/${file}.tiff`, '--out', tmp], { stdio: 'ignore' });
  save(path.join(PUBLIC, 'icons/prefs', `${name}.png`), decodePng(tmp));
}
fs.rmSync(tmp, { force: true });

/* Pictures that are plain TIFFs inside an application. */
function tiff(file) {
  const png = path.join(os.tmpdir(), `cheetah-${process.pid}.png`);
  execFileSync('sips', ['-s', 'format', 'png', `${DISK}/${file}`, '--out', png], { stdio: 'ignore' });
  const im = decodePng(png);
  fs.rmSync(png);
  return im;
}
plain('about', tiff('System/Library/CoreServices/loginwindow.app/Resources/AboutBox.tiff'));
plain('shelf', tiff('Applications/System Preferences.app/Contents/Resources/shelf.tif'));
