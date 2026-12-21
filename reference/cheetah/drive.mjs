/**
 * Drives the running 10.0 (reference/run-cheetah.sh) from one connection.
 *
 *   node reference/cheetah/drive.mjs "click 90 12" "wait 1" "shot file-menu"
 *
 *   move X Y       put the pointer there, exactly
 *   nudge DX DY    move by that much, without looking where it lands
 *   click [X Y]    dbl [X Y]    down [X Y]    up
 *   key K [K ...]  QEMU key names, e.g. meta_l-n
 *   type TEXT      letters, digits and the punctuation in KEYS
 *   wait SECONDS
 *   shot NAME      writes $SHOTS/NAME.png (default reference/shots/cheetah)
 *   burst NAME S [CMD]   every different frame for S seconds, with a .json of when each
 *                  came; CMD goes to the monitor first, e.g. mouse_button 0
 *   hold KEY MS    keep a key down while the next steps run
 *
 * The ADB mouse is relative and lossy, so `move` reads the pointer back out of the
 * framebuffer: the arrow is matched pixel for pixel, which works over anything.
 */
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { deflateSync, crc32 } from 'node:zlib';

const HERE = path.dirname(new URL(import.meta.url).pathname);
const SOCKET = process.env.CHEETAH_MONITOR ?? path.join(HERE, '../monitor.sock');
const SHOTS = process.env.SHOTS ?? path.join(HERE, '../shots/cheetah');
fs.mkdirSync(SHOTS, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// '#' black, '.' white. The hot spot is the first '#'.
const ARROW = ['.#.', '.##.', '.###.', '.####.', '.#####.', '.######.', '.#######.', '.########.', '.#####.....', '.##.##.'];

const sock = net.connect(SOCKET);
let heard = '';
sock.on('data', (d) => (heard += d));
await new Promise((ok, no) => sock.once('connect', ok).once('error', no));
while (!heard.includes('(qemu)')) await sleep(10);

async function hmp(line) {
  heard = '';
  sock.write(`${line}\n`);
  while (!/\(qemu\) $/.test(heard)) await sleep(2);
  return heard;
}

function parsePpm(b) {
  const m = /^P6\s+(\d+)\s+(\d+)\s+255\s/.exec(b.subarray(0, 64).toString('latin1'));
  return { w: +m[1], h: +m[2], px: b.subarray(m[0].length) };
}
const TMP = path.join(SHOTS, `.drive-${process.pid}.ppm`);
async function grab() {
  await hmp(`screendump "${TMP}"`);
  return parsePpm(fs.readFileSync(TMP));
}

function writePng(file, { w, h, px }) {
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) px.copy(raw, y * (w * 3 + 1) + 1, y * w * 3, (y + 1) * w * 3);
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0);
    body.copy(out, 4);
    out.writeUInt32BE(crc32(body), body.length + 4);
    return out;
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 2;
  fs.writeFileSync(file, Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', head), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0)),
  ]));
}

function findArrow({ w, h, px }) {
  const is = (x, y, v) => { const i = (y * w + x) * 3; return px[i] === v && px[i + 1] === v && px[i + 2] === v; };
  for (let y = 0; y < h - 4; y++) for (let x = 0; x < w - 1; x++) {
    if (!is(x, y, 0) || !is(x + 1, y, 255)) continue;
    let ok = true;
    for (let r = 0; ok && r < ARROW.length && y + r < h; r++) for (let c = 0; ok && c < ARROW[r].length; c++) {
      const X = x + c - 1;
      if (X < 0 || X >= w) continue;
      ok = is(X, y + r, ARROW[r][c] === '#' ? 0 : 255);
    }
    if (ok) return [x, y];
  }
  return null;
}

async function nudge(dx, dy) {
  const n = Math.max(Math.ceil(Math.abs(dx) / 8), Math.ceil(Math.abs(dy) / 8));
  let [ax, ay] = [0, 0];
  for (let i = 1; i <= n; i++) {
    const [tx, ty] = [Math.round((dx * i) / n), Math.round((dy * i) / n)];
    await hmp(`mouse_move ${tx - ax} ${ty - ay}`);
    [ax, ay] = [tx, ty];
    await sleep(35);
  }
}

async function move(x, y) {
  for (let i = 0; i < 14; i++) {
    let at = findArrow(await grab());
    for (let t = 0; !at && t < 3; t++) { await sleep(250); at = findArrow(await grab()); }
    // Over text it is an I-beam: carry on until it is an arrow again.
    for (let t = 0; !at && t < 6; t++) { await nudge(-30, 40); await sleep(150); at = findArrow(await grab()); }
    if (!at) throw new Error('lost the pointer (is it an arrow, and on screen?)');
    if (at[0] === x && at[1] === y) return;
    await nudge(x - at[0], y - at[1]);
    await sleep(120);
  }
  throw new Error(`did not converge on ${x} ${y}`);
}

const KEYS = { ' ': 'spc', '\n': 'ret', '.': 'dot', ',': 'comma', '/': 'slash', '-': 'minus', '=': 'equal', ';': 'semicolon', "'": 'apostrophe', '\\': 'backslash', '`': 'grave_accent', '[': 'bracket_left', ']': 'bracket_right' };
const SHIFTED = { '"': "'", ':': ';', '_': '-', '+': '=', '|': '\\', '~': '`', '?': '/', '>': '.', '<': ',', '!': '1', '@': '2', '#': '3', $: '4', '%': '5', '^': '6', '&': '7', '*': '8', '(': '9', ')': '0', '{': '[', '}': ']' };
const keyFor = (c) => {
  if (/[A-Z]/.test(c)) return `shift-${c.toLowerCase()}`;
  if (SHIFTED[c]) return `shift-${keyFor(SHIFTED[c])}`;
  return KEYS[c] ?? c;
};
const press = async (k) => { await hmp(`sendkey ${k} 60`); await sleep(130); };
const button = async (b) => { await hmp(`mouse_button ${b}`); await sleep(90); };

const verbs = {
  move: (x, y) => move(+x, +y),
  nudge: (x, y) => nudge(+x, +y),
  async down(x, y) { if (x) await move(+x, +y); await button(1); },
  up: () => button(0),
  async click(x, y) { await verbs.down(x, y); await button(0); },
  async dbl(x, y) { await verbs.click(x, y); await verbs.click(); },
  async key(...keys) { for (const k of keys) await press(k); },
  async type(...words) { for (const c of words.join(' ').replaceAll('\\n', '\n')) await press(keyFor(c)); },
  hold: (k, ms) => hmp(`sendkey ${k} ${ms}`),
  wait: (s) => sleep(+s * 1000),
  async shot(name) { writePng(path.join(SHOTS, `${name}.png`), await grab()); },
  async where() { console.log(findArrow(await grab())); },
  async burst(name, seconds, ...first) {
    const [frames, times, t0] = [[], [], performance.now()];
    if (first.length) await hmp(first.join(' '));
    while (performance.now() - t0 < +seconds * 1000) {
      const frame = await grab();
      if (frames.length && frame.px.equals(frames.at(-1).px)) continue;
      frames.push(frame);
      times.push(Math.round(performance.now() - t0));
    }
    frames.forEach((f, i) => writePng(path.join(SHOTS, `${name}-${String(i).padStart(3, '0')}.png`), f));
    fs.writeFileSync(path.join(SHOTS, `${name}.json`), JSON.stringify(times));
  },
};

try {
  for (const step of process.argv.slice(2)) {
    const [verb, ...args] = step.split(' ');
    if (!verbs[verb]) throw new Error(`no such step: ${verb}`);
    await verbs[verb](...args);
  }
} finally {
  fs.rmSync(TMP, { force: true });
  sock.destroy();
}
