/**
 * Reads Aqua's widget artwork out of HIToolbox's `Extras.rsrc`.
 *
 *   node reference/extras-rsrc.ts --list
 *   node reference/extras-rsrc.ts --extract 200 --out out/close
 *
 * Every Aqua control in 10.0 — buttons, scrollbars, checkboxes, the window
 * buttons — is a bitmap in one file:
 *
 *   /System/Library/Frameworks/Carbon.framework/Versions/A/Frameworks/
 *     HIToolbox.framework/Versions/A/Resources/Extras.rsrc
 *
 * 3.5 MB, 593 `pxm#` resources, and — the part that makes this tractable — every
 * one of them is *named*: "WindowLargeCloseBox", "Bevel Button Corners",
 * "Checkbox", and so on. It is not on the install CD; it only exists once the OS
 * is installed, so it has to come off the disk image.
 *
 * ## The resource file
 *
 * Classic resource fork layout, in the data fork rather than a real fork: a
 * 16-byte header pointing at a data blob and a map, the map holding a type list
 * and, per type, a reference list of (id, name offset, data offset).
 *
 * ## The `pxm#` payload
 *
 * A short header, then one or more 1-bit masks, then the frames packed at the
 * *end* of the resource: 19x19 pixels, 8 bits per channel, **RGBA** — not the
 * ARGB you would expect from a QuickDraw-era format. Reading it as ARGB produces
 * recognisable but blue-violet orbs, which is a good sign you have the geometry
 * right and the channel order wrong.
 *
 * Frames are laid out as: 0 normal, 1 with its glyph, 2 inactive, 3 pressed. The
 * remainder are further disabled variants. The orb occupies 13x13 inside the
 * 19x19 frame and carries no shadow — what looks like a shadow on screen is
 * drawn by the window frame, not baked into the artwork.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { encodePng } from './crop.ts';

const DEFAULT_RSRC =
  '/Volumes/Macintosh HD/System/Library/Frameworks/Carbon.framework/Versions/A' +
  '/Frameworks/HIToolbox.framework/Versions/A/Resources/Extras.rsrc';

export interface Resource {
  id: number;
  name: string;
  data: Buffer;
}

/** Walks a classic resource map and returns every resource of one type. */
export function readResources(path: string, type = 'pxm#'): Resource[] {
  const blob = readFileSync(path);
  const dataOff = blob.readUInt32BE(0);
  const mapOff = blob.readUInt32BE(4);
  const mapLen = blob.readUInt32BE(12);
  const map = blob.subarray(mapOff, mapOff + mapLen);

  const typeListOff = map.readUInt16BE(24);
  const nameListOff = map.readUInt16BE(26);
  const types = map.readUInt16BE(typeListOff) + 1;

  const out: Resource[] = [];
  for (let i = 0; i < types; i++) {
    const entry = typeListOff + 2 + i * 8;
    const kind = map.toString('latin1', entry, entry + 4);
    if (kind !== type) continue;
    const count = map.readUInt16BE(entry + 4) + 1;
    const refOff = map.readUInt16BE(entry + 6);
    for (let r = 0; r < count; r++) {
      const ref = typeListOff + refOff + r * 12;
      const id = map.readInt16BE(ref);
      const nameOff = map.readUInt16BE(ref + 2);
      const at = map.readUInt32BE(ref + 4) & 0x00ffffff;
      let name = '';
      if (nameOff !== 0xffff) {
        const p = nameListOff + nameOff;
        name = map.toString('latin1', p + 1, p + 1 + map[p]!);
      }
      const start = dataOff + at;
      const len = blob.readUInt32BE(start);
      out.push({ id, name, data: blob.subarray(start + 4, start + 4 + len) });
    }
  }
  return out;
}

const SIDE = 19;
const FRAME = SIDE * SIDE * 4;

/** The frames sit at the end of the resource, so count back from there. */
export function frames(resource: Resource): Uint8Array[] {
  const count = Math.floor(resource.data.length / FRAME);
  const start = resource.data.length - count * FRAME;
  return Array.from({ length: count }, (_, k) =>
    new Uint8Array(resource.data.subarray(start + k * FRAME, start + (k + 1) * FRAME)),
  );
}

/** Crops away the fully transparent border, which is most of a 19x19 frame. */
export function trim(pixels: Uint8Array): { width: number; height: number; pixels: Uint8Array } {
  let x0 = SIDE, y0 = SIDE, x1 = -1, y1 = -1;
  for (let y = 0; y < SIDE; y++) {
    for (let x = 0; x < SIDE; x++) {
      if (pixels[(y * SIDE + x) * 4 + 3]! > 4) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  if (x1 < 0) return { width: SIDE, height: SIDE, pixels };
  const w = x1 - x0 + 1;
  const h = y1 - y0 + 1;
  const out = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const s = ((y + y0) * SIDE + (x + x0)) * 4;
      const d = (y * w + x) * 4;
      out[d] = pixels[s]!;
      out[d + 1] = pixels[s + 1]!;
      out[d + 2] = pixels[s + 2]!;
      out[d + 3] = pixels[s + 3]!;
    }
  }
  return { width: w, height: h, pixels: out };
}

function main(): void {
  const argv = process.argv.slice(2);
  const flag = (n: string) => {
    const i = argv.indexOf(`--${n}`);
    return i === -1 ? undefined : argv[i + 1];
  };
  const rsrc = flag('rsrc') ?? DEFAULT_RSRC;

  let all: Resource[];
  try {
    all = readResources(rsrc);
  } catch {
    console.error(`cannot read ${rsrc}`);
    console.error('Mount the installed disk first — see reference/README.md.');
    process.exit(1);
  }

  if (argv.includes('--list')) {
    const q = flag('list');
    for (const r of all) {
      if (q && !r.name.toLowerCase().includes(q.toLowerCase())) continue;
      console.log(`  id=${String(r.id).padEnd(7)} ${String(r.data.length).padStart(7)} bytes  ${r.name}`);
    }
    return;
  }

  const id = Number(flag('extract'));
  const out = flag('out');
  if (!Number.isFinite(id) || !out) {
    console.error('usage: node reference/extras-rsrc.ts --list [substring]');
    console.error('       node reference/extras-rsrc.ts --extract <id> --out <prefix>');
    process.exit(1);
  }
  const res = all.find((r) => r.id === id);
  if (!res) {
    console.error(`no pxm# resource with id ${id}`);
    process.exit(1);
  }
  mkdirSync(dirname(out), { recursive: true });
  frames(res).forEach((frame, k) => {
    const img = trim(frame);
    writeFileSync(`${out}-${k}.png`, encodePng(img));
    console.log(`  ${out}-${k}.png  ${img.width}x${img.height}`);
  });
}

if (process.argv[1] && basename(process.argv[1]) === 'extras-rsrc.ts') main();
