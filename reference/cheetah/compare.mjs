/**
 * Renders the site's desktop at 1:1 and diffs it against the real 10.0.
 *
 *   node reference/cheetah/compare.mjs [screen ...]
 *   BASE, OUT, CHROME and EXTRA_CSS work as for reference/iphoneos/compare.mjs.
 *
 * `same` is the share of pixels within 4/255, `far` the share more than 48/255 off.
 * OUT gets one picture per screen: the site, the capture, and the difference.
 */
import fs from 'node:fs';
import path from 'node:path';
import { OUT, SCREENS, golden, open } from './screens.mjs';

const { browser, visit } = await open();
fs.mkdirSync(OUT, { recursive: true });
const wanted = process.argv.slice(2);

async function run([name, spec]) {
  const page = await visit(name);
  const mine = await page.screenshot({ animations: 'allow' });
  const result = await page.evaluate(async ({ a, b, area, skip }) => {
    const pixels = async (src) => {
      const img = new Image();
      img.src = `data:image/png;base64,${src}`;
      await img.decode();
      const c = new OffscreenCanvas(1024, 768).getContext('2d');
      c.drawImage(img, 0, 0);
      return c.getImageData(x0, y0, w, h);
    };
    const [x0, y0, x1, y1] = area;
    const [w, h] = [x1 - x0, y1 - y0];
    const [A, B] = [await pixels(a), await pixels(b)];
    const D = new ImageData(w, h);
    let far = 0, same = 0, n = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (skip.some(([l, t, r, u]) => x + x0 >= l && x + x0 < r && y + y0 >= t && y + y0 < u)) {
        D.data.set([0, 0, 120, 255], i);
        continue;
      }
      const d = Math.max(...[0, 1, 2].map((k) => Math.abs(A.data[i + k] - B.data[i + k])));
      n++;
      if (d > 48) far++;
      if (d <= 4) same++;
      D.data.set([d, d, d, 255], i);
    }
    const sheet = document.createElement('canvas');
    const beside = w < 700;
    sheet.width = beside ? w * 3 + 16 : w;
    sheet.height = beside ? h : h * 3 + 16;
    const c = sheet.getContext('2d');
    [A, B, D].forEach((im, k) => c.putImageData(im, beside ? k * (w + 8) : 0, beside ? 0 : k * (h + 8)));
    return { url: sheet.toDataURL(), far: (100 * far) / n, same: (100 * same) / n };
  }, { a: mine.toString('base64'), b: golden(name).toString('base64'), area: spec.area, skip: spec.skip ?? [] });
  fs.writeFileSync(path.join(OUT, `${name}.png`), Buffer.from(result.url.split(',')[1], 'base64'));
  await page.context().close();
  return `${name.padEnd(18)} same ${result.same.toFixed(1).padStart(5)}%   far ${result.far.toFixed(2).padStart(5)}%`;
}

const jobs = Object.entries(SCREENS).filter(([n]) => !wanted.length || wanted.includes(n));
const lines = [];
for (let i = 0; i < jobs.length; i += 4) {
  lines.push(...await Promise.all(jobs.slice(i, i + 4).map((j) => run(j).catch((e) => `${j[0].padEnd(18)} FAILED ${String(e).split('\n')[0]}`))));
}
console.log(lines.join('\n'));
await browser.close();
