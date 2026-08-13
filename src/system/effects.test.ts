import { describe, it, expect } from 'vitest';
import { bounceFrames, BOUNCE_HEIGHT } from './effects';

/** Pulls the px number back out of `translateY(-12.34px)`. */
const rise = (frame: Keyframe): number =>
  -Number(/translateY\((-?[\d.]+)px\)/.exec(String(frame.transform))![1]);

describe('bounceFrames', () => {
  const frames = bounceFrames();

  it('starts and ends on the shelf', () => {
    // toBeCloseTo, not toBe: the endpoints serialise as "-0.00px", which is valid
    // CSS but negative zero once parsed back.
    expect(rise(frames[0]!)).toBeCloseTo(0);
    expect(rise(frames.at(-1)!)).toBeCloseTo(0);
  });

  it('peaks at the requested height, halfway through', () => {
    const heights = frames.map(rise);
    const peak = Math.max(...heights);
    expect(peak).toBeCloseTo(BOUNCE_HEIGHT, 1);
    expect(heights.indexOf(peak)).toBe((frames.length - 1) / 2);
  });

  it('is ballistic, not sinusoidal', () => {
    // The tell is where the icon is a quarter of the way through. A parabola is at
    // 3/4 of full height by then; a sine is only at ~0.71. Easing between two
    // keyframes instead gives the floaty bounce that reads as wrong.
    const quarter = rise(bounceFrames(100, 4)[1]!);
    expect(quarter).toBeCloseTo(75, 0);
  });

  it('slows towards the apex', () => {
    // Velocity must fall monotonically on the way up — zero exactly at the top.
    const up = bounceFrames(100, 24).slice(0, 13).map(rise);
    const steps = up.slice(1).map((h, i) => h - up[i]!);
    for (let i = 1; i < steps.length; i++) {
      expect(steps[i]!).toBeLessThan(steps[i - 1]!);
    }
    expect(steps.at(-1)!).toBeGreaterThan(0);
  });
});
