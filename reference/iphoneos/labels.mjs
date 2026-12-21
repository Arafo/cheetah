/**
 * For every piece of text on a screen, finds where the real system drew it: the move,
 * size and weight that make it match the capture best.
 *
 *   node reference/iphoneos/labels.mjs [screen ...]     same options as compare.mjs
 *   SIZES=1 also tries nearby type sizes; SOLVE=1 places every letter by itself.
 *
 * A line reading `ok` is already in place. `rest` is the largest difference left after
 * the suggested move, so a small one means the suggestion can be trusted.
 */
import { SCREENS, open, golden } from './screens.mjs';

const wanted = process.argv.slice(2);
const { browser, visit } = await open({
  // Has the typesetter leave each line's details on its canvas.
  patch: (code) => code.replace(/paintLine\((\w+), text, style, x, baseline, grid, place\)/, '$&, $1.line = { text, style, x, baseline }'),
});

async function run(name) {
  const page = await visit(name);
  const real = golden(name).toString('base64');
  await page.evaluate(() => (document.querySelector('.ios-dimmer').style.display = 'none'));
  await page.addStyleTag({ content: '.ios-glyphs { visibility: hidden }' });
  const bare = (await page.locator('.ios-screen').screenshot()).toString('base64');
  const rows = await page.evaluate(async ({ real, bare, sizes, solve }) => {
    const { canPaint, paintLine, placeLine, textWidth } = await import('/src/shells/iphoneos/text/paint.ts');
    canPaint();
    const pixels = async (src) => {
      const img = new Image();
      img.src = `data:image/png;base64,${src}`;
      await img.decode();
      const c = Object.assign(document.createElement('canvas'), { width: 320, height: 480 }).getContext('2d');
      c.drawImage(img, 0, 0);
      return c.getImageData(0, 0, 320, 480).data;
    };
    const [R, B] = [await pixels(real), await pixels(bare)];
    const grid = { density: 1, x: 0, y: 0 };
    const out = [];
    for (const canvas of document.querySelectorAll('.ios-glyphs')) {
      const { text, style, x, baseline } = canvas.line ?? {};
      if (!text) continue;
      const roof = canvas.closest('.ios-status') ? 0 : 20;
      if (canvas.closest('.ios-springboard') && document.querySelector('.ios-appview')) continue;
      const rect = canvas.getBoundingClientRect();
      if (rect.right < 0 || rect.left > 320 || rect.bottom < roof || rect.top > 480) continue;
      const w = textWidth(style, text);
      // Everything is judged over one fixed box, wide enough for the largest move.
      const box = [x - 5, baseline - style.size - 3, x + w + 5, baseline + style.size * 0.3 + 4].map(Math.round);
      // Whole-pixel moves only shift the drawing, so each fraction is drawn once.
      const drawn = new Map();
      const draw = (st, X) => {
        const key = `${st.size} ${X.toFixed(2)}`;
        if (!drawn.has(key)) {
          const place = placeLine(st, X, baseline, textWidth(st, text), grid);
          const c = document.createElement('canvas');
          paintLine(c, text, st, X, baseline, grid, place);
          drawn.set(key, { place, D: c.getContext('2d').getImageData(0, 0, place.width, place.height).data });
        }
        return drawn.get(key);
      };
      const score = (st, dx, dy) => {
        const whole = Math.floor(dx);
        const { place: p, D } = draw(st, x + dx - whole);
        const place = { ...p, left: p.left + whole, top: p.top + dy };
        let at = '';
        let sum = 0, max = 0;
        for (let y = Math.max(roof, box[1]); y < Math.min(480, box[3]); y++) for (let q = Math.max(0, box[0]); q < Math.min(320, box[2]); q++) {
          const i = (y * 320 + q) * 4;
          const gx = q - place.left, gy = y - place.top;
          const j = gx >= 0 && gy >= 0 && gx < place.width && gy < place.height ? (gy * place.width + gx) * 4 : -1;
          const a = j < 0 ? 0 : D[j + 3] / 255;
          for (let k = 0; k < 3; k++) {
            const d = Math.abs(B[i + k] * (1 - a) + (j < 0 ? 0 : D[j + k]) * a - R[i + k]);
            sum += d * d;
            if (d > max) { max = d; at = `${q},${y} mine ${(B[i + k] * (1 - a) + (j < 0 ? 0 : D[j + k]) * a).toFixed(0)} real ${R[i + k]}`; }
          }
        }
        return { sum, max, at };
      };
      if (solve) {
        // Each letter on its own: which half pixel suits it best, the others being where they are.
        const letters = [...text];
        const shapes = letters.map((l) => new Map());
        const shape = (i, X) => {
          if (!shapes[i].has(X)) {
            const place = placeLine(style, X, baseline, textWidth(style, letters[i]), grid);
            const c = document.createElement('canvas');
            paintLine(c, letters[i], style, X, baseline, grid, place);
            shapes[i].set(X, { place, D: c.getContext('2d').getImageData(0, 0, place.width, place.height).data });
          }
          return shapes[i].get(X);
        };
        const judge = (xs) => {
          let sum = 0, max = 0;
          const W = box[2] - box[0], H = box[3] - box[1];
          const M = new Float32Array(W * H * 3);
          for (let y = 0; y < H; y++) for (let q = 0; q < W; q++) for (let k = 0; k < 3; k++) M[(y * W + q) * 3 + k] = B[((y + box[1]) * 320 + q + box[0]) * 4 + k];
          xs.forEach((X, i) => {
            const { place, D } = shape(i, X);
            for (let y = 0; y < place.height; y++) for (let q = 0; q < place.width; q++) {
              const my = y + place.top - box[1], mx = q + place.left - box[0];
              const j = (y * place.width + q) * 4, a = D[j + 3] / 255;
              if (!a || my < 0 || mx < 0 || my >= H || mx >= W) continue;
              for (let k = 0; k < 3; k++) M[(my * W + mx) * 3 + k] = M[(my * W + mx) * 3 + k] * (1 - a) + D[j + k] * a;
            }
          });
          for (let y = 0; y < H; y++) for (let q = 0; q < W; q++) for (let k = 0; k < 3; k++) {
            const d = Math.abs(M[(y * W + q) * 3 + k] - R[((y + box[1]) * 320 + q + box[0]) * 4 + k]);
            sum += d * d;
            max = Math.max(max, d);
          }
          return { sum, max };
        };
        let at = x;
        const natural = letters.map((l) => { const was = at; at += textWidth(style, l); return was; });
        let xs = natural.map((v) => Math.floor(v * 2) / 2);
        let best = judge(xs);
        for (let turn = 0; turn < 3; turn++) for (let i = 0; i < xs.length; i++) for (const d of [-1.5, -1, -0.5, 0.5, 1, 1.5]) {
          const t = [...xs];
          t[i] += d;
          const s = judge(t);
          if (s.sum < best.sum) { best = s; xs = t; }
        }
        out.push(`${JSON.stringify(text)} ${style.size}px max ${best.max.toFixed(0)} sum ${best.sum.toFixed(0)}  ${letters.map((l, i) => `${l}${natural[i].toFixed(2)}>${xs[i]}`).join(' ')}`);
        continue;
      }
      const now = score(style, 0, 0);
      let best = { ...now, dx: 0, dy: 0, style };
      const look = (st, dxs, dys) => {
        for (const dy of dys) for (const dx of dxs) {
          const s = score(st, dx, dy);
          if (Math.abs(s.sum - best.sum) <= 1 && dy === best.dy && st === best.style) best.to = dx;
          if (s.sum < best.sum - 1) best = { ...s, dx, dy, style: st, to: dx };
        }
      };
      const fine = 1 / 32;
      const span = (a, b, by) => Array.from({ length: Math.round((b - a) / by) + 1 }, (_, i) => a + i * by);
      if (now.max > 24) { best.sum += 2; look(style, span(-3, 3, fine).map((d) => Math.round((x + d) / fine) * fine - x), [-2, -1, 0, 1, 2]); };
      if (sizes && best.max > 60) for (const size of [-2, -1, 1, 2]) look({ ...style, size: style.size + size }, span(-4, 4, 0.5), [-2, -1, 0, 1, 2]);
      const moved = best.dx || best.dy || best.style !== style;
      out.push(`${moved ? '  ' : 'ok'} ${JSON.stringify(text).slice(0, 26).padEnd(27)} ${style.size}px x ${x.toFixed(2)} y ${baseline}  now ${now.max.toFixed(0)}${moved ? `  -> dy ${best.dy} x ${(x + best.dx).toFixed(3)}..${(x + (best.to ?? best.dx)).toFixed(3)}${best.style !== style ? ` size ${best.style.size}` : ''}` : ''}  rest ${best.max.toFixed(0)} (${best.at})   .${canvas.parentElement.className.split(' ')[0] || canvas.parentElement.tagName}`);
    }
    return out;
  }, { real, bare, sizes: !!process.env.SIZES, solve: !!process.env.SOLVE });
  await page.context().close();
  return `${name}\n${rows.join('\n')}`;
}

const names = Object.keys(SCREENS).filter((n) => !wanted.length || wanted.includes(n));
for (let i = 0; i < names.length; i += 5) {
  console.log((await Promise.all(names.slice(i, i + 5).map((n) => run(n).catch((e) => `${n} FAILED ${e}`)))).join('\n\n'));
}
await browser.close();
