import { describe, it, expect } from 'vitest';
import { tileScale, baseCentre, MAX_BOOST, FALLOFF } from './magnify';

describe('tileScale', () => {
  it('peaks directly under the pointer', () => {
    expect(tileScale(0)).toBeCloseTo(1 + MAX_BOOST, 5);
  });

  it('is symmetric either side', () => {
    expect(tileScale(-40)).toBeCloseTo(tileScale(40), 10);
  });

  it('decays monotonically with distance', () => {
    const samples = [0, 20, 40, 60, 80, 120, 200].map((d) => tileScale(d));
    for (let i = 1; i < samples.length; i++) {
      expect(samples[i]!).toBeLessThan(samples[i - 1]!);
    }
  });

  it('lifts neighbours, not just the hovered tile', () => {
    // The whole point: a tile one slot away must still grow noticeably.
    expect(tileScale(52)).toBeGreaterThan(1.2);
  });

  it('settles back to unscaled far away', () => {
    // The measured lens is wide - 208px of falloff - so "far" is most of the Dock.
    expect(tileScale(1000)).toBeCloseTo(1, 4);
  });

  it('matches the real Dock at the pointer and one tile out', () => {
    // Measured at maximum magnification: the hovered icon doubles, and adjacent
    // centres go from 64px to 123px apart, where spacing is 64*(sa+sb)/2.
    //
    // The neighbour is sampled at its *undeformed* distance of 64px, which is
    // where the Dock evaluates the curve - not at the 123px it is pushed out to.
    // Sampling at 123 is what produced a too-flat curve and 115px of spacing.
    expect(tileScale(0)).toBeCloseTo(2.0, 2);
    const spacing = (64 * (tileScale(0) + tileScale(64))) / 2;
    expect(spacing).toBeGreaterThan(120);
    expect(spacing).toBeLessThan(126);
  });

  it('never shrinks a tile', () => {
    for (const d of [0, 10, 50, 100, 500, 5000]) {
      expect(tileScale(d)).toBeGreaterThanOrEqual(1);
    }
  });

  it('honours a custom boost', () => {
    expect(tileScale(0, 0.2)).toBeCloseTo(1.2, 5);
  });

  it('spreads wider with a larger falloff', () => {
    expect(tileScale(100, MAX_BOOST, FALLOFF * 2)).toBeGreaterThan(tileScale(100));
  });
});

describe('baseCentre', () => {
  it('centres a row on the Dock centre', () => {
    expect(baseCentre(0, 1, 64)).toBe(0);
    expect(baseCentre(0, 2, 64)).toBe(-32);
    expect(baseCentre(1, 2, 64)).toBe(32);
  });

  it('spaces tiles by the pitch', () => {
    const a = baseCentre(3, 9, 64);
    const b = baseCentre(4, 9, 64);
    expect(b - a).toBe(64);
  });

  it('is symmetric about the middle', () => {
    expect(baseCentre(0, 5, 64)).toBe(-baseCentre(4, 5, 64));
  });
});
