import { describe, it, expect } from 'vitest';
import { bounceFrames, genieRow, BOUNCE_HEIGHT } from './effects';

/** Pulls the number back out of `translateY(-12.34%)`. */
const rise = (frame: Keyframe): number =>
  -Number(/translateY\((-?[\d.]+)%\)/.exec(String(frame.transform))![1]);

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
    // Velocity must fall monotonically on the way up - zero exactly at the top.
    const up = bounceFrames(100, 24).slice(0, 13).map(rise);
    const steps = up.slice(1).map((h, i) => h - up[i]!);
    for (let i = 1; i < steps.length; i++) {
      expect(steps[i]!).toBeLessThan(steps[i - 1]!);
    }
    expect(steps.at(-1)!).toBeGreaterThan(0);
  });
});

describe('genieRow', () => {
  const box = (left: number, top: number, width: number, height: number) =>
    ({ left, top, width, height, right: left + width, bottom: top + height }) as DOMRect;
  const from = box(100, 100, 500, 400);
  const to = box(700, 700, 64, 64);

  it('starts as the window, untouched', () => {
    expect(genieRow(from, to, 250, 0)).toEqual({ row: 150, left: 100, right: 600 });
    expect(genieRow(from, to, 99, 0)).toBeNull();
    expect(genieRow(from, to, 500, 0)).toBeNull();
  });

  it('bends the sides before anything slides, most at the foot', () => {
    const top = genieRow(from, to, 110, 0.25)!;
    const foot = genieRow(from, to, 490, 0.25)!;
    expect(top.row).toBe(10);
    expect(foot.row).toBe(390);
    expect(foot.right - foot.left).toBeLessThan(top.right - top.left);
  });

  it('ends with nothing left above the Dock', () => {
    expect(genieRow(from, to, 600, 1)).toBeNull();
    expect(genieRow(from, to, 763, 1)?.row ?? 0).toBeLessThan(1);
  });
});
