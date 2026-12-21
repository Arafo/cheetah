/**
 * Renders the site's iPhone at 1:1 and diffs it against screens captured from the
 * real system (reference/shots/iphoneos/, not in git).
 *
 *   node reference/iphoneos/compare.mjs [name ...]
 *   EXTRA_CSS='...' tries a rule without editing the stylesheet.
 *   BASE=http://localhost:5173/ OUT=/tmp/x CHROME=/path/to/chrome to override.
 *
 * Text is antialiased differently by every renderer, so the figure to watch is
 * `far`: the share of pixels more than 48/255 off. Status bar contents are left
 * out, because the capture is an iPod and this is an iPhone.
 */
import fs from 'node:fs';
import path from 'node:path';
import { OUT, SCREENS, golden, open } from './screens.mjs';

const { browser, visit } = await open();
fs.mkdirSync(OUT, { recursive: true });
const wanted = process.argv.slice(2);

async function run([name, spec]) {
  const page = await visit(name);
  const mine = await page.locator('.ios-screen').screenshot();
  const [x0, y0, x1, y1] = spec.area ?? [0, 20, 320, 480];
  const result = await page.evaluate(async ({ a, b, box }) => {
    const load = async (src) => {
      const img = new Image();
      img.src = `data:image/png;base64,${src}`;
      await img.decode();
      return img;
    };
    const [A, B] = [await load(a), await load(b)];
    const canvas = document.createElement('canvas');
    canvas.width = 980;
    canvas.height = 480;
    const c = canvas.getContext('2d', { willReadFrequently: true });
    c.drawImage(A, 0, 0);
    c.drawImage(B, 330, 0);
    const pa = c.getImageData(0, 0, 320, 480);
    const pb = c.getImageData(330, 0, 320, 480);
    const diff = c.createImageData(320, 480);
    const [x0, y0, x1, y1] = box;
    let far = 0, same = 0, n = 0;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const i = (y * 320 + x) * 4;
      const d = Math.max(...[0, 1, 2].map((k) => Math.abs(pa.data[i + k] - pb.data[i + k])));
      n++;
      if (d > 48) far++;
      if (d <= 4) same++;
      diff.data.set([d, d, d, 255], i);
    }
    c.putImageData(diff, 660, 0);
    return { url: canvas.toDataURL(), far: (100 * far) / n, same: (100 * same) / n };
  }, { a: mine.toString('base64'), b: golden(name).toString('base64'), box: [x0, y0, x1, y1] });
  fs.writeFileSync(path.join(OUT, `${name}.png`), Buffer.from(result.url.split(',')[1], 'base64'));
  await page.context().close();
  return `${name.padEnd(16)} same ${result.same.toFixed(1).padStart(5)}%   far ${result.far.toFixed(2).padStart(5)}%`;
}

const jobs = Object.entries(SCREENS).filter(([n]) => !wanted.length || wanted.includes(n));
const lines = [];
for (let i = 0; i < jobs.length; i += 5) {
  lines.push(...await Promise.all(jobs.slice(i, i + 5).map((j) => run(j).catch((e) => `${j[0].padEnd(16)} FAILED ${String(e).split('\n')[0]}`))));
}
console.log(lines.join('\n'));
await browser.close();
