import { describe, it, expect } from 'vitest';
import { REACH, lens } from './magnify';

/** The width of the icon whose left edge is `from` icons right of the pointer. */
const width = (from: number, size = 64, large = 128) =>
  lens((from + 1) * size, size, large) - lens(from * size, size, large);

describe('lens', () => {
  it('leaves the point under the pointer where it is', () => {
    expect(lens(0, 64, 128)).toBe(0);
  });

  it('draws the icon under the pointer nearly as large as asked, as the real one does', () => {
    // 10.0.3 at 64 and 128: 126px across with the pointer on the middle of an icon.
    expect(width(-0.5)).toBeGreaterThan(125);
    expect(width(-0.5)).toBeLessThan(128);
  });

  it('grows the neighbours too, less the further they are', () => {
    const widths = [-0.5, 0.5, 1.5].map((n) => width(n));
    expect(widths[1]!).toBeLessThan(widths[0]!);
    expect(widths[2]!).toBeLessThan(widths[1]!);
    expect(widths[2]!).toBeGreaterThan(64);
  });

  it('only pushes along what is out of its reach', () => {
    expect(width(REACH)).toBeCloseTo(64, 10);
    expect(width(10)).toBeCloseTo(64, 10);
    expect(lens(1000, 64, 128)).toBeGreaterThan(1000);
  });

  it('is the same to either side', () => {
    expect(lens(-90, 64, 128)).toBeCloseTo(-lens(90, 64, 128), 10);
  });

  it('never swaps or squeezes two icons', () => {
    for (let d = -400; d < 400; d += 5) {
      expect(lens(d + 1, 64, 128) - lens(d, 64, 128)).toBeGreaterThan(0.999);
    }
  });

  it('does nothing when the large size is no larger', () => {
    expect(lens(50, 64, 64)).toBe(50);
    expect(lens(50, 64, 32)).toBe(50);
  });
});
