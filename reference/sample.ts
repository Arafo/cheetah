/**
 * Pulls measurements out of a screenshot of the real thing.
 *
 * Boot the reference rig, screenshot it, then run this against the PNG to read
 * exact colours down a column or across a row. Aqua is built from vertical
 * gradients, so a single column through a title bar or button gives you the whole
 * ramp — far more reliable than eyeballing a screenshot and guessing hex values.
 *
 *   node reference/sample.ts shot.png --column 400 --from 20 --to 46
 *   node reference/sample.ts shot.png --row 30 --from 0 --to 200
 *
 * Reads PNG pixels directly; no image library needed.
 */
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';

interface Png {
  width: number;
  height: number;
  /** RGBA, 4 bytes per pixel, row-major. */
  pixels: Uint8Array;
}

function decodePng(path: string): Png {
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
    } else if (type === 'IDAT') {
      idat.push(data);
    } else if (type === 'IEND') {
      break;
    }
    pos += 12 + length;
  }

  if (bitDepth !== 8 || (colourType !== 2 && colourType !== 6)) {
    throw new Error(
      `unsupported PNG (bit depth ${bitDepth}, colour type ${colourType}); ` +
        're-save as 8-bit RGB or RGBA',
    );
  }

  const channels = colourType === 6 ? 4 : 3;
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

      let value: number;
      switch (filter) {
        case 0: value = x; break;
        case 1: value = x + a; break;
        case 2: value = x + b; break;
        case 3: value = x + ((a + b) >> 1); break;
        case 4: {
          const p = a + b - c;
          const pa = Math.abs(p - a);
          const pb = Math.abs(p - b);
          const pc = Math.abs(p - c);
          value = x + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c);
          break;
        }
        default: throw new Error(`unknown PNG filter ${filter}`);
      }
      line[i] = value & 0xff;
    }
    src += stride;

    for (let x = 0; x < width; x++) {
      const s = x * channels;
      const d = (y * width + x) * 4;
      out[d] = line[s]!;
      out[d + 1] = line[s + 1]!;
      out[d + 2] = line[s + 2]!;
      out[d + 3] = channels === 4 ? line[s + 3]! : 255;
    }
    prior.set(line);
  }

  return { width, height, pixels: out };
}

const hex = (r: number, g: number, b: number) =>
  '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');

function main(): void {
  const [file, ...rest] = process.argv.slice(2);
  if (!file) {
    console.error('usage: node reference/sample.ts <shot.png> [--column N | --row N] [--from N] [--to N]');
    process.exit(1);
  }

  const flag = (name: string): number | undefined => {
    const i = rest.indexOf(`--${name}`);
    return i === -1 ? undefined : Number(rest[i + 1]);
  };

  const png = decodePng(file);
  const column = flag('column');
  const row = flag('row');
  // Clamp rather than trust --to. Asking for `--to 768` on a 768-tall shot is the
  // natural thing to type, and walking one past the end read undefined and crashed
  // after printing a screenful of good output — the worst moment to lose it.
  const limit = (column !== undefined ? png.height : png.width) - 1;
  const from = Math.max(0, flag('from') ?? 0);
  const to = Math.min(limit, flag('to') ?? limit);

  console.log(`${file} — ${png.width}x${png.height}`);

  const at = (x: number, y: number) => {
    const i = (y * png.width + x) * 4;
    return [png.pixels[i]!, png.pixels[i + 1]!, png.pixels[i + 2]!] as const;
  };

  let previous = '';
  for (let n = from; n <= to; n++) {
    const [r, g, b] = column !== undefined ? at(column, n) : at(n, row ?? 0);
    const colour = hex(r, g, b);
    // Collapse runs: gradients matter, flat stretches do not.
    if (colour !== previous) {
      console.log(`  ${String(n).padStart(4)}  ${colour}  rgb(${r}, ${g}, ${b})`);
      previous = colour;
    }
  }
}

main();
