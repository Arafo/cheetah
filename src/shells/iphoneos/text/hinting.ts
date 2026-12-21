/**
 * How CoreGraphics in iPhone OS 1.1 set type, read out of its binary with
 * `reference/iphoneos/dis.py` and checked against captures, where it reproduces
 * them to the pixel.
 */

/** The heights CoreGraphics looks at, as fractions of the type size. */
export interface FontHeights {
  /** Top of the letter o. */
  o: number;
  /** Top of the letter X. */
  x: number;
}

/** Heights from `from` to `to` above the baseline move to `scale * y + shift`. */
export interface Band {
  from: number;
  to: number;
  scale: number;
  shift: number;
}

const FAR = 1000;
const PLAIN: Band[] = [{ from: -FAR, to: FAR, scale: 1, shift: 0 }];

/**
 * `CGFontGetAutohintTransform`. At whole sizes from 7 to 18 letters are stretched so
 * that small letters and capitals both end on a whole pixel, while the horizontal
 * strokes at the bottom and the top keep their thickness. Other sizes are left alone.
 */
export function hintBands(size: number, font: FontHeights): Band[] {
  if (!Number.isInteger(size) || size < 7 || size > 18) return PLAIN;
  const o = font.o * size;
  const x = font.x * size;
  const stem = Math.min(o * 0.3333, (x - o) / 2);
  const small = Math.floor(o + 0.5);
  let capital = Math.floor(x + 0.5);

  const lower = (small - stem) / (o - stem);
  const between = () => (capital - stem - small) / (x - stem - o);
  // Too much of a squeeze: capitals stay where they were drawn.
  if (between() < 0.75 || between() - lower > 0.3) capital = x;
  const upper = between();
  if (font.o / font.x > 0.85 && upper < 0.33) return PLAIN;

  return [
    { from: -FAR, to: stem, scale: 1, shift: 0 },
    { from: stem, to: o, scale: lower, shift: stem - stem * lower },
    { from: o, to: x - stem, scale: upper, shift: small - o * upper },
    { from: x - stem, to: FAR, scale: 1, shift: capital - x },
  ];
}

/** Letters are laid out at their natural widths, then each is drawn on a half pixel. */
export function glyphPositions(start: number, widths: readonly number[]): number[] {
  // Browsers keep positions in 64ths, so 51 can arrive as 50.98.
  const half = Math.round(start * 2) / 2;
  let at = Math.abs(start - half) < 0.03 ? half : start;
  return widths.map((width) => {
    const drawn = Math.floor(at * 2) / 2;
    at += width;
    return drawn;
  });
}
