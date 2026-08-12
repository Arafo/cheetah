import { describe, it, expect } from 'vitest';
import { clampToDesktop, cascadePosition, resizeRect } from './geometry';
import type { Rect } from './geometry';

const DESKTOP = { w: 1440, h: 900 };
const MENU_BAR = 22;
const MIN = { w: 200, h: 120 };

describe('clampToDesktop', () => {
  it('leaves a fully visible window untouched', () => {
    const r: Rect = { x: 100, y: 100, w: 400, h: 300 };
    expect(clampToDesktop(r, DESKTOP, MENU_BAR)).toEqual(r);
  });

  it('never lets the title bar go under the menu bar', () => {
    const r: Rect = { x: 100, y: -50, w: 400, h: 300 };
    expect(clampToDesktop(r, DESKTOP, MENU_BAR).y).toBe(MENU_BAR);
  });

  it('keeps a grabbable strip on screen when dragged off the right', () => {
    const r: Rect = { x: 1430, y: 100, w: 400, h: 300 };
    const out = clampToDesktop(r, DESKTOP, MENU_BAR);
    expect(out.x).toBeLessThanOrEqual(1440 - 80);
  });

  it('keeps a grabbable strip on screen when dragged off the left', () => {
    const r: Rect = { x: -390, y: 100, w: 400, h: 300 };
    const out = clampToDesktop(r, DESKTOP, MENU_BAR);
    expect(out.x + out.w).toBeGreaterThanOrEqual(80);
  });

  it('never pushes the title bar below the bottom edge', () => {
    const r: Rect = { x: 100, y: 2000, w: 400, h: 300 };
    expect(clampToDesktop(r, DESKTOP, MENU_BAR).y).toBeLessThanOrEqual(900 - 22);
  });
});

describe('cascadePosition', () => {
  it('places the first window below the menu bar', () => {
    const p = cascadePosition(0, { w: 400, h: 300 }, DESKTOP, MENU_BAR);
    expect(p.y).toBeGreaterThanOrEqual(MENU_BAR);
  });

  it('offsets each successive window down and right', () => {
    const a = cascadePosition(0, { w: 400, h: 300 }, DESKTOP, MENU_BAR);
    const b = cascadePosition(1, { w: 400, h: 300 }, DESKTOP, MENU_BAR);
    expect(b.x).toBeGreaterThan(a.x);
    expect(b.y).toBeGreaterThan(a.y);
  });

  it('wraps back near the origin instead of marching off screen', () => {
    const far = cascadePosition(40, { w: 400, h: 300 }, DESKTOP, MENU_BAR);
    expect(far.x).toBeLessThan(DESKTOP.w - 400);
    expect(far.y).toBeLessThan(DESKTOP.h - 300);
  });
});

describe('resizeRect', () => {
  const start: Rect = { x: 100, y: 100, w: 400, h: 300 };

  it('grows from the south-east edge', () => {
    expect(resizeRect(start, 'se', 50, 40, MIN)).toEqual({ x: 100, y: 100, w: 450, h: 340 });
  });

  it('moves the origin when dragging the north-west edge', () => {
    expect(resizeRect(start, 'nw', 50, 40, MIN)).toEqual({ x: 150, y: 140, w: 350, h: 260 });
  });

  it('only changes width on an east drag', () => {
    expect(resizeRect(start, 'e', 50, 999, MIN)).toEqual({ x: 100, y: 100, w: 450, h: 300 });
  });

  it('only changes height on a south drag', () => {
    expect(resizeRect(start, 's', 999, 40, MIN)).toEqual({ x: 100, y: 100, w: 400, h: 340 });
  });

  it('clamps to the minimum size', () => {
    const out = resizeRect(start, 'se', -9999, -9999, MIN);
    expect(out.w).toBe(MIN.w);
    expect(out.h).toBe(MIN.h);
  });

  it('does not let a north drag past the minimum push the origin further', () => {
    const out = resizeRect(start, 'nw', 9999, 9999, MIN);
    expect(out.w).toBe(MIN.w);
    expect(out.h).toBe(MIN.h);
    expect(out.x).toBe(start.x + start.w - MIN.w);
    expect(out.y).toBe(start.y + start.h - MIN.h);
  });
});
