import { describe, it, expect, beforeEach } from 'vitest';
import { WindowManager } from './WindowManager';

const DESKTOP = { w: 1440, h: 900 };
let wm: WindowManager;

beforeEach(() => {
  wm = new WindowManager({ desktop: DESKTOP, menuBarHeight: 22 });
});

const open = (appId = 'resume') =>
  wm.open({ appId, title: appId, size: { w: 400, h: 300 }, minSize: { w: 200, h: 120 } });

describe('open', () => {
  it('returns a unique id per window', () => {
    expect(open()).not.toBe(open());
  });

  it('focuses the newly opened window', () => {
    open('a');
    const b = open('b');
    expect(wm.focused?.id).toBe(b);
  });

  it('cascades so a second window does not sit exactly on the first', () => {
    const a = wm.get(open('a'))!;
    const b = wm.get(open('b'))!;
    expect({ x: b.rect.x, y: b.rect.y }).not.toEqual({ x: a.rect.x, y: a.rect.y });
  });
});

describe('focus', () => {
  it('moves the focused window to the top of the stack', () => {
    const a = open('a');
    open('b');
    wm.focus(a);
    expect(wm.stack.at(-1)?.id).toBe(a);
  });

  it('leaves the stack unchanged when focusing the already-focused window', () => {
    open('a');
    const b = open('b');
    const before = wm.stack.map((w) => w.id);
    wm.focus(b);
    expect(wm.stack.map((w) => w.id)).toEqual(before);
  });

  it('ignores an unknown id', () => {
    open('a');
    expect(() => wm.focus('missing')).not.toThrow();
  });

  it('does not focus a minimized window', () => {
    const a = open('a');
    open('b');
    wm.minimize(a);
    wm.focus(a);
    expect(wm.focused?.id).not.toBe(a);
  });
});

describe('close', () => {
  it('removes the window', () => {
    const a = open('a');
    wm.close(a);
    expect(wm.get(a)).toBeUndefined();
  });

  it('passes focus to the next window down the stack', () => {
    const a = open('a');
    const b = open('b');
    wm.close(b);
    expect(wm.focused?.id).toBe(a);
  });

  it('reports no focused window once the last one closes', () => {
    wm.close(open('a'));
    expect(wm.focused).toBeNull();
  });

  it('skips minimized windows when reassigning focus', () => {
    const a = open('a');
    const b = open('b');
    const c = open('c');
    wm.minimize(b);
    wm.focus(c);
    wm.close(c);
    expect(wm.focused?.id).toBe(a);
  });
});

describe('minimize and restore', () => {
  it('marks the window minimized', () => {
    const a = open('a');
    wm.minimize(a);
    expect(wm.get(a)?.minimized).toBe(true);
  });

  it('keeps minimized windows out of the focus candidates', () => {
    const a = open('a');
    wm.minimize(a);
    expect(wm.focused).toBeNull();
  });

  it('restores to the top of the stack with focus', () => {
    const a = open('a');
    open('b');
    wm.minimize(a);
    wm.restore(a);
    expect(wm.focused?.id).toBe(a);
    expect(wm.get(a)?.minimized).toBe(false);
  });

  it('preserves geometry across minimize and restore', () => {
    const a = open('a');
    wm.setRect(a, { x: 300, y: 200, w: 500, h: 400 });
    wm.minimize(a);
    wm.restore(a);
    expect(wm.get(a)?.rect).toEqual({ x: 300, y: 200, w: 500, h: 400 });
  });
});

describe('setRect', () => {
  it('clamps the title bar back under the menu bar', () => {
    const a = open('a');
    wm.setRect(a, { x: 100, y: -500, w: 400, h: 300 });
    expect(wm.get(a)!.rect.y).toBe(22);
  });
});

describe('degenerate desktop size', () => {
  it('ignores a zero-size desktop rather than clamping windows into it', () => {
    const a = open('a');
    const before = { ...wm.get(a)!.rect };
    wm.setDesktop({ w: 0, h: 0 });
    expect(wm.get(a)!.rect).toEqual(before);
  });

  it('still places windows on screen when constructed before layout', () => {
    const cold = new WindowManager({ desktop: { w: 0, h: 0 }, menuBarHeight: 22 });
    const id = cold.open({
      appId: 'a',
      title: 'A',
      size: { w: 420, h: 300 },
      minSize: { w: 200, h: 120 },
    });
    const r = cold.get(id)!.rect;
    expect(r.x).toBeGreaterThanOrEqual(0);
    expect(r.y).toBeGreaterThanOrEqual(22);
  });

  it('adopts the real desktop once it becomes known', () => {
    const cold = new WindowManager({ desktop: { w: 0, h: 0 }, menuBarHeight: 22 });
    const id = cold.open({
      appId: 'a',
      title: 'A',
      size: { w: 420, h: 300 },
      minSize: { w: 200, h: 120 },
    });
    cold.setDesktop({ w: 1280, h: 720 });
    expect(cold.get(id)!.rect.x).toBeGreaterThanOrEqual(0);
  });
});

describe('subscribe', () => {
  it('notifies on open', () => {
    let n = 0;
    wm.subscribe(() => n++);
    open();
    expect(n).toBe(1);
  });

  it('stops notifying after unsubscribe', () => {
    let n = 0;
    wm.subscribe(() => n++)();
    open();
    expect(n).toBe(0);
  });
});
