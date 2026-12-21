/**
 * Decodes classic `.icns` icons that `sips` renders as blank silhouettes.
 *
 *   node reference/icns.ts <icon.icns> <out.png> [16|32|48|128]
 *
 * Mac OS X 10.0 icons predate the PNG-in-icns era. The Finder's toolbar icons
 * carry only four chunks:
 *
 *   ICN#  32x32 1-bit image plus its 1-bit mask
 *   icl8  32x32 8-bit indexed
 *   il32  32x32 24-bit RGB, run-length packed
 *   l8mk  32x32 8-bit alpha, raw
 *
 * `sips` picks `ICN#`, so converting one of these gives a two-colour silhouette
 * and nothing else. That is what made six icons look empty when they were first
 * pulled off the install media - the artwork was there the whole time, in `il32`.
 *
 * The packing is PackBits with a twist: a length byte under 0x80 introduces
 * `n + 1` literal bytes, and one at or above 0x80 repeats the next byte
 * `n - 0x80 + 3` times. Each colour plane is packed separately, red then green
 * then blue, and a 32x32 `il32` often begins with four zero bytes that are not
 * part of the stream.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';
import { encodePng } from './crop.ts';

export interface Chunk { type: string; body: Buffer }

export function chunks(file: Buffer): Chunk[] {
  const out: Chunk[] = [];
  let off = 8; // skip 'icns' + total length
  while (off + 8 <= file.length) {
    const type = file.toString('latin1', off, off + 4);
    const len = file.readUInt32BE(off + 4);
    if (len < 8 || off + len > file.length) break;
    out.push({ type, body: file.subarray(off + 8, off + len) });
    off += len;
  }
  return out;
}

/** PackBits, as icns uses it. Returns exactly `expected` bytes. */
export function unpack(src: Buffer, expected: number): Uint8Array {
  const out = new Uint8Array(expected);
  let s = 0;
  let d = 0;
  while (d < expected && s < src.length) {
    const n = src[s++]!;
    if (n < 0x80) {
      const run = n + 1;
      for (let i = 0; i < run && d < expected; i++) out[d++] = src[s++]!;
    } else {
      const run = n - 0x80 + 3;
      const value = src[s++]!;
      for (let i = 0; i < run && d < expected; i++) out[d++] = value;
    }
  }
  return out;
}

/** The colour and mask chunk for each size. 10.0 went up to 128. */
const SIZES = { 16: ['is32', 's8mk'], 32: ['il32', 'l8mk'], 48: ['ih32', 'h8mk'], 128: ['it32', 't8mk'] } as const;
export type IconSize = keyof typeof SIZES;

/** Which sizes a family holds, small to large. */
export const sizesIn = (file: Buffer): IconSize[] => {
  const types = new Set(chunks(file).map((c) => c.type));
  return ([16, 32, 48, 128] as IconSize[]).filter((s) => types.has(SIZES[s][0]));
};

export function decodeFamily(file: Buffer, side: IconSize = 32): { width: number; height: number; pixels: Uint8Array } {
  const found = chunks(file);
  const [colour, alpha] = SIZES[side];
  const rgb = found.find((c) => c.type === colour);
  const mask = found.find((c) => c.type === alpha);
  if (!rgb) throw new Error(`no ${colour} chunk`);

  const plane = side * side;
  // An it32, and usually a 32x32 il32, opens with four zero bytes that are not part
  // of the packed stream. Skipping them is what keeps the planes aligned.
  const body =
    rgb.body.length > 4 && rgb.body.readUInt32BE(0) === 0 ? rgb.body.subarray(4) : rgb.body;
  const planes = unpack(body, plane * 3);

  const pixels = new Uint8Array(plane * 4);
  for (let i = 0; i < plane; i++) {
    pixels[i * 4] = planes[i]!;
    pixels[i * 4 + 1] = planes[plane + i]!;
    pixels[i * 4 + 2] = planes[plane * 2 + i]!;
    pixels[i * 4 + 3] = mask ? mask.body[i]! : 255;
  }
  return { width: side, height: side, pixels };
}

export const decodeIcns = (path: string, side: IconSize = 32) => decodeFamily(readFileSync(path), side);

function main(): void {
  const [input, output, side = '32'] = process.argv.slice(2);
  if (!input || !output) {
    console.error('usage: node reference/icns.ts <icon.icns> <out.png> [16|32|48|128]');
    process.exit(1);
  }
  const img = decodeIcns(input, Number(side) as IconSize);
  writeFileSync(output, encodePng(img));
  const opaque = Array.from({ length: img.width * img.height })
    .filter((_, i) => img.pixels[i * 4 + 3]! > 8).length;
  console.log(`${output}  ${img.width}x${img.height}  ${opaque} opaque pixels`);
}

if (process.argv[1] && basename(process.argv[1]) === 'icns.ts') main();
