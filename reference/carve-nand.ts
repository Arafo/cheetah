/**
 * Recovers PNG artwork from an iPod Touch NAND dump.
 *
 *   node reference/carve-nand.ts out/            everything it can find
 *   node reference/carve-nand.ts out/ --min 50   only images 50px and larger
 *
 * The NAND is a page-level dump - banks of 2112-byte `.page` files, 2048 bytes of
 * data plus a 64-byte spare area - not a mountable volume, so files have to be
 * carved rather than read. Three things make that tractable:
 *
 *   1. File data is page-aligned, so a PNG signature at offset 0 of a page marks
 *      the start of a file.
 *   2. A PNG carries a CRC on every chunk. Reassembling pages in the wrong order
 *      cannot produce a file whose CRCs all check out, so the format validates the
 *      guess for us - no need to understand the FTL.
 *   3. Only two page orders occur in practice: consecutive pages within one bank
 *      for small files, and striped round-robin across banks for larger ones.
 *
 * The recovered files are Apple's CgBI variant, not standard PNG: the IDAT holds a
 * raw deflate stream with no zlib header, channels are stored BGRA, and colour is
 * premultiplied by alpha. Anything not built by Apple refuses to decode them, so
 * they are converted here.
 *
 * The dump itself is Apple's copyrighted software and is gitignored. See IPHONEOS.md.
 */
import { readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync } from 'node:fs';
import { join, basename } from 'node:path';
import { inflateRawSync, inflateSync } from 'node:zlib';
import { encodePng } from './crop.ts';

const DATA = 2048;
const SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

interface Chunk { type: string; body: Buffer }

/** Splits a PNG into chunks, rejecting the whole file if any CRC disagrees. */
function chunks(buf: Buffer): { list: Chunk[]; end: number } | null {
  if (!buf.subarray(0, 8).equals(SIG)) return null;
  const list: Chunk[] = [];
  let pos = 8;
  while (pos + 8 <= buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.toString('ascii', pos + 4, pos + 8);
    if (pos + 12 + len > buf.length) return null;
    const body = buf.subarray(pos + 8, pos + 8 + len);
    if (crc32(buf.subarray(pos + 4, pos + 8 + len)) !== buf.readUInt32BE(pos + 8 + len)) {
      return null;
    }
    list.push({ type, body });
    pos += 12 + len;
    if (type === 'IEND') return { list, end: pos };
  }
  return null;
}

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const byte of buf) c = CRC_TABLE[(c ^ byte) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** Reverses PNG's per-scanline filters. bpp is bytes per pixel. */
function unfilter(raw: Buffer, width: number, height: number, bpp: number): Uint8Array {
  const stride = width * bpp;
  const out = new Uint8Array(stride * height);
  let src = 0;
  for (let y = 0; y < height; y++) {
    const filter = raw[src++]!;
    const row = y * stride;
    const up = row - stride;
    for (let i = 0; i < stride; i++) {
      const x = raw[src + i]!;
      const a = i >= bpp ? out[row + i - bpp]! : 0;
      const b = y > 0 ? out[up + i]! : 0;
      const c = y > 0 && i >= bpp ? out[up + i - bpp]! : 0;
      let v: number;
      switch (filter) {
        case 0: v = x; break;
        case 1: v = x + a; break;
        case 2: v = x + b; break;
        case 3: v = x + ((a + b) >> 1); break;
        case 4: {
          const p = a + b - c;
          const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
          v = x + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c);
          break;
        }
        default: throw new Error(`unknown filter ${filter}`);
      }
      out[row + i] = v & 0xff;
    }
    src += stride;
  }
  return out;
}

/**
 * Turns one carved file into ordinary RGBA. Handles both plain PNG and Apple's
 * CgBI, which is the same container over raw-deflate, byte-swapped, premultiplied
 * pixels.
 */
function toRgba(list: Chunk[]): { width: number; height: number; pixels: Uint8Array } | null {
  const ihdr = list.find((c) => c.type === 'IHDR');
  if (!ihdr) return null;
  const width = ihdr.body.readUInt32BE(0);
  const height = ihdr.body.readUInt32BE(4);
  const depth = ihdr.body.readUInt8(8);
  const colour = ihdr.body.readUInt8(9);
  const interlace = ihdr.body.readUInt8(12);
  // Only the shapes Apple's tooling actually emits for this artwork.
  if (depth !== 8 || colour !== 6 || interlace !== 0) return null;

  const apple = list.some((c) => c.type === 'CgBI');
  const idat = Buffer.concat(list.filter((c) => c.type === 'IDAT').map((c) => c.body));
  let raw: Buffer;
  try {
    raw = apple ? inflateRawSync(idat) : inflateSync(idat);
  } catch {
    return null;
  }
  if (raw.length < (width * 4 + 1) * height) return null;

  const pixels = unfilter(raw, width, height, 4);
  if (!apple) return { width, height, pixels };

  for (let i = 0; i < pixels.length; i += 4) {
    const a = pixels[i + 3]!;
    // Stored BGRA and premultiplied. Undo both; a == 0 carries no colour.
    const b = pixels[i]!, g = pixels[i + 1]!, r = pixels[i + 2]!;
    if (a === 0) {
      pixels[i] = pixels[i + 1] = pixels[i + 2] = 0;
    } else {
      pixels[i] = Math.min(255, Math.round((r * 255) / a));
      pixels[i + 1] = Math.min(255, Math.round((g * 255) / a));
      pixels[i + 2] = Math.min(255, Math.round((b * 255) / a));
    }
  }
  return { width, height, pixels };
}

function main(): void {
  const [outDir, ...rest] = process.argv.slice(2);
  if (!outDir) {
    console.error('usage: node reference/carve-nand.ts <out-dir> [--min N] [--nand DIR]');
    process.exit(1);
  }
  const flag = (n: string, fallback: string) => {
    const i = rest.indexOf(`--${n}`);
    return i === -1 ? fallback : rest[i + 1]!;
  };
  const min = Number(flag('min', '0'));
  const nand = flag('nand', join(import.meta.dirname, 'firmware', 'nand'));

  if (!existsSync(nand)) {
    console.error(`error: no NAND dump at ${nand}`);
    console.error('It is Apple\'s software and is not in the repo. See reference/IPHONEOS.md.');
    process.exit(1);
  }
  mkdirSync(outDir, { recursive: true });

  // The FTL keeps old and new copies of a logical page; "<n>_new.page" supersedes.
  const pages = new Map<string, string>();
  const banks = readdirSync(nand).filter((d) => d.startsWith('bank')).sort();
  for (const bank of banks) {
    const b = Number(bank.slice(4));
    for (const file of readdirSync(join(nand, bank))) {
      const m = /^(\d+)(_new)?\.page$/.exec(file);
      if (!m) continue;
      const key = `${b}:${m[1]}`;
      if (m[2] || !pages.has(key)) pages.set(key, join(nand, bank, file));
    }
  }
  const nBanks = banks.length;

  const cache = new Map<string, Buffer | null>();
  const read = (b: number, n: number): Buffer | null => {
    const key = `${b}:${n}`;
    if (!cache.has(key)) {
      const path = pages.get(key);
      cache.set(key, path ? readFileSync(path).subarray(0, DATA) : null);
    }
    return cache.get(key)!;
  };

  // Small files sit in consecutive pages of one bank; larger ones are striped
  // round-robin across banks. Chunk CRCs decide which order is right.
  const orders = [
    (b: number, n: number, k: number) => [b, n + k] as const,
    (b: number, n: number, k: number) => [(b + k) % nBanks, n + Math.floor((b + k) / nBanks)] as const,
  ];

  const starts = [...pages.keys()]
    .map((k) => k.split(':').map(Number) as [number, number])
    .filter(([b, n]) => read(b, n)?.subarray(0, 8).equals(SIG))
    .sort((p, q) => p[0] - q[0] || p[1] - q[1]);

  let written = 0, skipped = 0, unreadable = 0;
  for (const [b, n] of starts) {
    let got: { list: Chunk[] } | null = null;
    for (const order of orders) {
      let blob = Buffer.alloc(0);
      for (let k = 0; k < 96; k++) {
        const [bb, nn] = order(b, n, k);
        const page = read(bb, nn);
        if (!page) break;
        blob = Buffer.concat([blob, page]);
        got = chunks(blob);
        if (got) break;
      }
      if (got) break;
    }
    if (!got) { unreadable++; continue; }

    const img = toRgba(got.list);
    if (!img) { unreadable++; continue; }
    if (img.width < min || img.height < min) { skipped++; continue; }

    const name = `${img.width}x${img.height}-b${b}-${n}.png`;
    writeFileSync(join(outDir, name), encodePng(img));
    written++;
  }

  console.log(`${written} written to ${outDir}/`);
  if (skipped) console.log(`${skipped} below --min ${min}`);
  if (unreadable) console.log(`${unreadable} could not be reassembled`);
}

if (process.argv[1] && basename(process.argv[1]) === 'carve-nand.ts') main();
