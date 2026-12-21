import { describe, it, expect } from 'vitest';
import { dockOrigin, iconOrigin, scatterOffset, screenScale, ROW_PADDING } from './geometry';

describe('iconOrigin', () => {
  it('puts columns 76pt apart starting at 17', () => {
    expect([0, 1, 2, 3].map((i) => iconOrigin(i).x)).toEqual([17, 93, 169, 245]);
  });

  it('shares the height the iPhone Dock leaves between four rows', () => {
    expect(ROW_PADDING).toBe(14);
    expect(iconOrigin(4).y - iconOrigin(0).y).toBe(88);
  });

  it('keeps a full grid clear of the Dock', () => {
    expect(iconOrigin(15).y + 74).toBeLessThanOrEqual(480 - 91);
  });
});

describe('dockOrigin', () => {
  it('lines four icons up with the grid', () => {
    expect([0, 1, 2, 3].map((i) => dockOrigin(i, 4).x)).toEqual([17, 93, 169, 245]);
    expect(dockOrigin(0, 4).y).toBe(400);
  });
});

describe('scatterOffset', () => {
  it('throws every icon off the screen, away from the centre', () => {
    for (let i = 0; i < 9; i++) {
      const { x, y } = scatterOffset(i, 9);
      expect(Math.hypot(x, y)).toBeGreaterThan(320);
      expect(Math.sign(x)).toBe(i % 4 < 2 ? -1 : 1);
    }
  });

  it('sends the top row up and the bottom row down', () => {
    expect(scatterOffset(0, 9).y).toBeLessThan(0);
    expect(scatterOffset(3, 9).y).toBeLessThan(0);
    expect(scatterOffset(8, 9).y).toBeGreaterThan(0);
  });
});

describe('screenScale', () => {
  it('fills the width of a phone', () => {
    expect(screenScale(390, 664)).toBeCloseTo(390 / 320);
  });

  it('never crops the screen or the Home button', () => {
    for (const [w, h] of [[844, 390], [320, 454], [1024, 768]] as const) {
      const s = screenScale(w, h);
      expect(320 * s).toBeLessThanOrEqual(w);
      expect(480 * s + 60).toBeLessThanOrEqual(h);
    }
  });
});
