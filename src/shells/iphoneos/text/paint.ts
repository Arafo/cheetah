import { glyphPositions, hintBands } from './hinting';
import type { FontHeights } from './hinting';

export interface TextStyle {
  family: string;
  weight: string;
  style: string;
  /** In points. */
  size: number;
  color: string;
  /** Added to every space, in points. */
  gap: number;
  /** Instead of one colour, several: heights above the baseline, each with its own. */
  ink: string;
  /** A one-shadow `text-shadow` value, or `none`. */
  shadow: string;
}

/** Where the screen's points land on the display's own pixels. */
export interface Grid {
  /** Display pixels per point. */
  density: number;
  /** Display position of the screen's corner. */
  x: number;
  y: number;
}

/** A canvas's place on the display, in display pixels. */
export interface Placement {
  left: number;
  top: number;
  width: number;
  height: number;
}

const EM = 1000;
/**
 * Room for overhangs and shadows, in points. Kept tight below, where a canvas that
 * stuck out of the screen would give it something to scroll to.
 */
const MARGIN = 3;
const DESCENT = 0.23;

let measuring: CanvasRenderingContext2D | null | undefined;
const heights = new Map<string, FontHeights>();
const widths = new Map<string, number>();

export function canPaint(): boolean {
  if (measuring === undefined) {
    measuring = typeof CanvasRenderingContext2D === 'undefined' ? null : document.createElement('canvas').getContext('2d');
  }
  return measuring !== null;
}

const face = (s: TextStyle, size: number) => `${s.style} ${s.weight} ${size}px ${s.family}`;
const faceKey = (s: TextStyle) => face(s, EM);

function heightsOf(style: TextStyle): FontHeights {
  const key = faceKey(style);
  let found = heights.get(key);
  if (!found) {
    measuring!.font = key;
    const top = (letter: string) => measuring!.measureText(letter).actualBoundingBoxAscent / EM;
    heights.set(key, (found = { o: top('o'), x: top('X') }));
  }
  return found;
}

export function letterWidth(style: TextStyle, letter: string): number {
  const key = faceKey(style) + letter;
  let found = widths.get(key);
  if (found === undefined) {
    measuring!.font = faceKey(style);
    widths.set(key, (found = measuring!.measureText(letter).width / EM));
  }
  return found * style.size + (letter === ' ' ? style.gap : 0);
}

export function textWidth(style: TextStyle, text: string): number {
  let sum = 0;
  for (const letter of text) sum += letterWidth(style, letter);
  return sum;
}

/** Scratch canvases for the oversized drawing and its halvings, reused by every line. */
const scratch: HTMLCanvasElement[] = [];
function sheet(index: number, width: number, height: number): CanvasRenderingContext2D {
  const canvas = (scratch[index] ??= document.createElement('canvas'));
  if (canvas.width < width) canvas.width = width;
  if (canvas.height < height) canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'source-over';
  ctx.clearRect(0, 0, width, height);
  return ctx;
}

const SHADOW = /^(-?[\d.]+)(?:px)? (-?[\d.]+)(?:px)? ([\d.]+)(?:px)? (.+)$/;

export function placeLine(style: TextStyle, x: number, baseline: number, width: number, grid: Grid): Placement {
  const left = Math.floor(grid.x + (x - MARGIN) * grid.density);
  const top = Math.floor(grid.y + (baseline - style.size - MARGIN) * grid.density);
  return {
    left,
    top,
    width: Math.ceil(grid.x + (x + width + MARGIN) * grid.density) - left,
    height: Math.ceil(grid.y + (baseline + style.size * DESCENT + 1) * grid.density) - top,
  };
}

/** The colour of a line, or the shades it runs through, from `y` of a height above its baseline. */
function inkOf(ctx: CanvasRenderingContext2D, style: TextStyle, y: (up: number) => number): string | CanvasGradient {
  const stops = [...style.ink.matchAll(/([\d.]+) (#\w+)/g)].map(([, up, color]) => ({ up: Number(up), color: color! }));
  if (stops.length < 2) return style.color;
  const high = stops[0]!.up;
  const low = stops[stops.length - 1]!.up;
  const shades = ctx.createLinearGradient(0, y(high), 0, y(low));
  for (const { up, color } of stops) shades.addColorStop((high - up) / (high - low), color);
  return shades;
}

function shadowOf(style: TextStyle) {
  const found = SHADOW.exec(style.shadow);
  return found && { x: Number(found[1]), y: Number(found[2]), blur: Number(found[3]), color: found[4]! };
}

/** Draws one line of text the way the phone did, `x` and `baseline` in points. */
export function paintLine(
  target: HTMLCanvasElement,
  text: string,
  style: TextStyle,
  x: number,
  baseline: number,
  grid: Grid,
  place: Placement,
): void {
  const letters = [...text];
  const at = glyphPositions(x, letters.map((l) => letterWidth(style, l)));
  target.width = place.width;
  target.height = place.height;
  const draw = grid.density < 2 ? paintBig : paintStraight;
  draw(target, letters, at, style, baseline, grid, place);
}

type Draw = (
  target: HTMLCanvasElement,
  letters: string[],
  at: number[],
  style: TextStyle,
  baseline: number,
  grid: Grid,
  place: Placement,
) => void;

/**
 * For displays with pixels to spare. No scratch canvas is involved: in Safari, copying
 * from one to another takes tens of milliseconds, for every line on the screen.
 */
const paintStraight: Draw = (target, letters, at, style, baseline, grid, { left, top, height, width }) => {
  const k = grid.density;
  // Keeps it off the graphics chip, where a screenful of lines holds up the slide it is for.
  const out = target.getContext('2d', { willReadFrequently: true })!;
  const originX = grid.x - left;
  const originY = grid.y - top + baseline * k;
  const pass = (dx: number, dy: number, color: string | null): void => {
    for (const band of hintBands(style.size, heightsOf(style))) {
      // Cut on whole pixels, so that no pixel is drawn by two bands.
      const y = (up: number) => Math.round(originY + dy - (up * band.scale + band.shift) * k);
      const from = Math.max(0, y(band.to));
      const to = Math.min(height, y(band.from));
      if (to <= from) continue;
      out.save();
      out.beginPath();
      out.rect(0, from, width, to - from);
      out.clip();
      out.setTransform(k, 0, 0, k * band.scale, originX + dx, originY + dy - band.shift * k);
      out.fillStyle = color ?? inkOf(out, style, (up) => (band.shift - up) / band.scale);
      letters.forEach((letter, i) => letter !== ' ' && out.fillText(letter, at[i]!, 0));
      out.restore();
    }
  };
  out.textRendering = 'geometricPrecision';
  out.font = face(style, style.size);
  const shadow = shadowOf(style);
  if (shadow) {
    if (shadow.blur) out.filter = `blur(${(shadow.blur * k) / 2}px)`;
    pass(shadow.x * k, shadow.y * k, shadow.color);
    if (shadow.blur) out.filter = 'none';
  }
  pass(0, 0, null);
};

/** Halvings of the oversized drawing. Letters start on half pixels, so across two is enough. */
const ACROSS = 2;
const DOWN = 16;

/**
 * For one pixel per point. Browsers move letters to whole pixels vertically, which would
 * undo the hinting. Drawing big and halving gives the plain area coverage the phone had.
 */
const paintBig: Draw = (target, letters, at, style, baseline, grid, { left, top, width, height }) => {
  const kx = grid.density * ACROSS;
  const ky = grid.density * DOWN;
  const big = sheet(0, width * ACROSS, height * DOWN);
  // Without this macOS thickens the letters.
  big.textRendering = 'geometricPrecision';
  big.font = face(style, style.size);
  big.fillStyle = '#000';
  // Two bands that share a pixel must add up to a full one.
  big.globalCompositeOperation = 'lighter';
  const originX = (grid.x - left) * ACROSS;
  const originY = (grid.y - top) * DOWN + baseline * ky;
  for (const band of hintBands(style.size, heightsOf(style))) {
    const from = Math.max(0, originY - (band.to * band.scale + band.shift) * ky);
    const to = Math.min(height * DOWN, originY - (band.from * band.scale + band.shift) * ky);
    if (to <= from) continue;
    big.save();
    big.beginPath();
    big.rect(0, from, width * ACROSS, to - from);
    big.clip();
    big.setTransform(kx, 0, 0, ky * band.scale, originX, originY - band.shift * ky);
    letters.forEach((letter, i) => letter !== ' ' && big.fillText(letter, at[i]!, 0));
    big.restore();
  }

  let from = 0;
  let across = ACROSS;
  for (let down = DOWN; down > 1; down /= 2) {
    const narrow = Math.max(1, across / 2);
    const half = sheet(1 - from, width * narrow, (height * down) / 2);
    half.drawImage(scratch[from]!, 0, 0, width * across, height * down, 0, 0, width * narrow, (height * down) / 2);
    across = narrow;
    from = 1 - from;
  }

  const ink = scratch[from]!.getContext('2d')!;
  ink.globalCompositeOperation = 'source-in';
  ink.fillStyle = inkOf(ink, style, (up) => grid.y - top + (baseline - up) * grid.density);
  ink.fillRect(0, 0, width, height);

  const out = target.getContext('2d')!;
  const shadow = shadowOf(style);
  if (shadow) {
    out.shadowOffsetX = shadow.x * grid.density;
    out.shadowOffsetY = shadow.y * grid.density;
    out.shadowBlur = shadow.blur * grid.density;
    out.shadowColor = shadow.color;
  }
  out.drawImage(scratch[from]!, 0, 0, width, height, 0, 0, width, height);
};
