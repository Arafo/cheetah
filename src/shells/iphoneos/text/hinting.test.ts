import { describe, expect, it } from 'vitest';
import { glyphPositions, hintBands } from './hinting';

/** Helvetica Bold, as a browser measures it. */
const BOLD = { o: 0.546, x: 0.72 };

/** Where the bands send a height, joining them at their edges. */
const move = (size: number, height: number) => {
  const band = hintBands(size, BOLD).find((b) => height >= b.from && height <= b.to)!;
  return height * band.scale + band.shift;
};

describe('hintBands', () => {
  it('ends small letters and capitals on whole pixels', () => {
    for (const size of [11, 12, 13, 16, 17]) {
      expect(move(size, BOLD.o * size), `small letters at ${size}`).toBeCloseTo(Math.round(BOLD.o * size), 6);
      expect(move(size, BOLD.x * size), `capitals at ${size}`).toBeCloseTo(Math.round(BOLD.x * size), 6);
    }
  });

  it('leaves capitals as drawn where a whole pixel would squash them', () => {
    expect(move(14, BOLD.o * 14)).toBeCloseTo(8, 6);
    expect(move(14, BOLD.x * 14)).toBeCloseTo(BOLD.x * 14, 6);
  });

  it('leaves the baseline and the bottom strokes where they are', () => {
    for (let size = 7; size <= 18; size++) expect(move(size, 0)).toBe(0);
  });

  it('joins the bands without a gap or an overlap', () => {
    for (let size = 7; size <= 18; size++) {
      const bands = hintBands(size, BOLD);
      bands.slice(1).forEach((band, i) => {
        const below = bands[i]!;
        expect(band.from).toBe(below.to);
        expect(band.from * band.scale + band.shift).toBeCloseTo(below.to * below.scale + below.shift, 6);
      });
    }
  });

  it('leaves large, tiny and fractional sizes alone', () => {
    for (const size of [6, 12.5, 19, 20, 80]) {
      expect(hintBands(size, BOLD)).toEqual([{ from: -1000, to: 1000, scale: 1, shift: 0 }]);
    }
  });
});

describe('glyphPositions', () => {
  it('advances by the natural widths and draws each letter on a half pixel', () => {
    expect(glyphPositions(10, [7.3, 6.1, 3])).toEqual([10, 17, 23]);
    expect(glyphPositions(10.69, [6.72, 6.12])).toEqual([10.5, 17]);
  });

  it('reads a start that is a 64th short as the half pixel it was', () => {
    expect(glyphPositions(50.98, [5])).toEqual([51]);
    expect(glyphPositions(50.9, [5])).toEqual([50.5]);
  });
});
