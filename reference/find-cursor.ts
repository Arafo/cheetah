/**
 * Finds the guest's mouse cursor in a screendump.
 *
 *   node reference/find-cursor.ts shot.png
 *   node reference/find-cursor.ts shot.png --near 400 700 --radius 120
 *
 * Why this exists: the ADB mouse is *relative* and Mac OS X accelerates it, so
 * `mouse_move dx dy` over the monitor socket does not move the pointer by (dx, dy)
 * - a single large jump can overshoot by more than 2x. There is no way to ask the
 * guest where its pointer is. But the pointer is drawn into the framebuffer, so it
 * can be read back out, which turns aiming into a closed loop: move, look, correct.
 *
 * The 10.0 arrow is solid black inside a 1px white outline. The tip is its topmost
 * black pixel, and the outline is what tells it apart from black artwork - icons and
 * window chrome have plenty of black, but very little of it sits directly under
 * white with more black below.
 *
 * Prints `x y`, or exits 1 if it cannot find one.
 */
import { basename } from 'node:path';
import { decodePng } from './crop.ts';

const DARK = 40;
const LIGHT = 200;

export interface Point { x: number; y: number }

export function findCursor(
  path: string,
  near?: Point,
  radius = 140,
): Point | null {
  const img = decodePng(path);
  const at = (x: number, y: number) => {
    const i = (y * img.width + x) * 4;
    return [img.pixels[i]!, img.pixels[i + 1]!, img.pixels[i + 2]!] as const;
  };
  const dark = (x: number, y: number) => at(x, y).every((c) => c < DARK);
  const light = (x: number, y: number) => at(x, y).every((c) => c > LIGHT);

  const x0 = Math.max(1, near ? near.x - radius : 1);
  const x1 = Math.min(img.width - 2, near ? near.x + radius : img.width - 2);
  const y0 = Math.max(1, near ? near.y - radius : 1);
  const y1 = Math.min(img.height - 3, near ? near.y + radius : img.height - 3);

  // Scan top-down: the first qualifying pixel is the tip.
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      if (!dark(x, y)) continue;
      // White directly above (the outline) and more arrow directly below. Two
      // rows of black beneath keeps single stray pixels in artwork out.
      if (!light(x, y - 1)) continue;
      if (!dark(x, y + 1) || !dark(x, y + 2)) continue;
      return { x, y };
    }
  }
  return null;
}

function main(): void {
  const [file, ...rest] = process.argv.slice(2);
  if (!file) {
    console.error('usage: node reference/find-cursor.ts <shot.png> [--near X Y] [--radius N]');
    process.exit(1);
  }
  const i = rest.indexOf('--near');
  const near = i === -1 ? undefined : { x: Number(rest[i + 1]), y: Number(rest[i + 2]) };
  const r = rest.indexOf('--radius');
  const radius = r === -1 ? undefined : Number(rest[r + 1]);

  const found = findCursor(file, near, radius);
  if (!found) {
    console.error('no cursor found');
    process.exit(1);
  }
  console.log(`${found.x} ${found.y}`);
}

if (process.argv[1] && basename(process.argv[1]) === 'find-cursor.ts') main();
