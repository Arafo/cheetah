import { describe, it, expect } from 'vitest';
import { tileScale, tileLift, MAX_BOOST, FALLOFF } from './magnify';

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
    expect(tileScale(400)).toBeCloseTo(1, 4);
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

describe('tileLift', () => {
  it('does not move an unscaled tile', () => {
    expect(tileLift(1, 52)).toBe(0);
  });

  it('raises a grown tile by half the height it gained', () => {
    expect(tileLift(1.5, 52)).toBeCloseTo(13, 5);
  });

  it('scales with tile size', () => {
    expect(tileLift(1.5, 104)).toBeCloseTo(26, 5);
  });
});
