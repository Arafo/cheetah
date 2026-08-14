/**
 * Crops and magnifies part of a reference screenshot, so small chrome can be
 * examined honestly rather than squinted at.
 *
 *   node reference/crop.ts shot.png out.png --x 0 --y 0 --w 260 --h 22 --scale 5
 *
 * Nearest-neighbour on purpose: smoothing would invent pixels that are not there,
 * which defeats the point of looking at the real thing.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { inflateSync, deflateSync } from 'node:zlib';

interface Image {
  width: number;
  height: number;
  pixels: Uint8Array; // RGBA
}

export function decodePng(path: string): Image {
  const buf = readFileSync(path);
  if (buf.readUInt32BE(0) !== 0x89504e47) throw new Error(`${path} is not a PNG`);

  let pos = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colourType = 0;
  const idat: Buffer[] = [];

  while (pos < buf.length) {
    const length = buf.readUInt32BE(pos);
    const type = buf.toString('ascii', pos + 4, pos + 8);
    const data = buf.subarray(pos + 8, pos + 8 + length);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data.readUInt8(8);
      colourType = data.readUInt8(9);
    } else if (type === 'IDAT') idat.push(data);
    else if (type === 'IEND') break;
    pos += 12 + length;
  }

  // 0 = grey, 2 = RGB, 4 = grey+alpha, 6 = RGBA. Icon conversions produce all four.
  const CHANNELS: Record<number, number> = { 0: 1, 2: 3, 4: 2, 6: 4 };
  const channels = CHANNELS[colourType];
  if (bitDepth !== 8 || channels === undefined) {
    throw new Error(`unsupported PNG (depth ${bitDepth}, colour ${colourType})`);
  }
  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * channels;
  const out = new Uint8Array(width * height * 4);
  const prior = new Uint8Array(stride);
  const line = new Uint8Array(stride);

  let src = 0;
  for (let y = 0; y < height; y++) {
    const filter = raw[src++]!;
    for (let i = 0; i < stride; i++) {
      const x = raw[src + i]!;
      const a = i >= channels ? line[i - channels]! : 0;
      const b = prior[i]!;
      const c = i >= channels ? prior[i - channels]! : 0;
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
      line[i] = v & 0xff;
    }
    src += stride;
    for (let x = 0; x < width; x++) {
      const s = x * channels, d = (y * width + x) * 4;
      const grey = channels <= 2;
      out[d] = line[s]!;
      out[d + 1] = grey ? line[s]! : line[s + 1]!;
      out[d + 2] = grey ? line[s]! : line[s + 2]!;
      out[d + 3] =
        channels === 4 ? line[s + 3]! : channels === 2 ? line[s + 1]! : 255;
    }
    prior.set(line);
  }
  return { width, height, pixels: out };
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

function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

export function encodePng(img: Image): Buffer {
  const stride = img.width * 4;
  const raw = Buffer.alloc((stride + 1) * img.height);
  for (let y = 0; y < img.height; y++) {
    raw[y * (stride + 1)] = 0; // filter: none
    Buffer.from(img.pixels.subarray(y * stride, (y + 1) * stride))
      .copy(raw, y * (stride + 1) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(img.width, 0);
  ihdr.writeUInt32BE(img.height, 4);
  ihdr[8] = 8;  // bit depth
  ihdr[9] = 6;  // RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function main(): void {
  const [input, output, ...rest] = process.argv.slice(2);
  if (!input || !output) {
    console.error('usage: node reference/crop.ts <in.png> <out.png> --x N --y N --w N --h N [--scale N]');
    process.exit(1);
  }
  const flag = (n: string, fallback: number) => {
    const i = rest.indexOf(`--${n}`);
    return i === -1 ? fallback : Number(rest[i + 1]);
  };

  const src = decodePng(input);
  const x = flag('x', 0), y = flag('y', 0);
  const w = flag('w', src.width), h = flag('h', src.height);
  const scale = Math.max(1, flag('scale', 1));

  const out: Image = {
    width: w * scale,
    height: h * scale,
    pixels: new Uint8Array(w * scale * h * scale * 4),
  };

  for (let oy = 0; oy < out.height; oy++) {
    const sy = Math.min(src.height - 1, y + Math.floor(oy / scale));
    for (let ox = 0; ox < out.width; ox++) {
      const sx = Math.min(src.width - 1, x + Math.floor(ox / scale));
      const s = (sy * src.width + sx) * 4;
      const d = (oy * out.width + ox) * 4;
      out.pixels[d] = src.pixels[s]!;
      out.pixels[d + 1] = src.pixels[s + 1]!;
      out.pixels[d + 2] = src.pixels[s + 2]!;
      out.pixels[d + 3] = src.pixels[s + 3]!;
    }
  }

  writeFileSync(output, encodePng(out));
  console.log(`${output} - ${out.width}x${out.height} (${w}x${h} at ${scale}x)`);
}

// Only run as a CLI; the decoder is importable by the measurement scripts.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
