import { describe, it, expect, beforeEach } from 'vitest';
import { WindowManager } from './WindowManager';
import { attachWindowCycling } from './keyboard';

let wm: WindowManager;
let target: EventTarget;

beforeEach(() => {
  wm = new WindowManager({ desktop: { w: 1440, h: 900 }, menuBarHeight: 22 });
  target = document.createElement('div');
});

const open = (appId: string) =>
  wm.open({ appId, title: appId, size: { w: 400, h: 300 }, minSize: { w: 200, h: 120 } });

const press = (key: string, mods: { metaKey?: boolean; ctrlKey?: boolean } = {}) =>
  target.dispatchEvent(new KeyboardEvent('keydown', { key, cancelable: true, ...mods }));

describe('cycle', () => {
  it('brings the next window forward', () => {
    const a = open('a');
    open('b');
    wm.cycle();
    expect(wm.focused?.id).toBe(a);
  });

  it('wraps around back to the first', () => {
    const a = open('a');
    const b = open('b');
    wm.cycle();
    wm.cycle();
    expect(wm.focused?.id).toBe(b);
    expect(a).not.toBe(b);
  });

  it('does nothing with a single window', () => {
    const a = open('a');
    wm.cycle();
    expect(wm.focused?.id).toBe(a);
  });

  it('does nothing with no windows', () => {
    expect(() => wm.cycle()).not.toThrow();
    expect(wm.focused).toBeNull();
  });

  it('skips minimized windows', () => {
    const a = open('a');
    const b = open('b');
    open('c');
    wm.minimize(b);
    wm.cycle();
    expect(wm.focused?.id).toBe(a);
  });
});

describe('attachWindowCycling', () => {
  it('cycles on Cmd+backtick', () => {
    const a = open('a');
    open('b');
    attachWindowCycling(wm, target);
    press('`', { metaKey: true });
    expect(wm.focused?.id).toBe(a);
  });

  it('cycles on Ctrl+backtick for non-Mac keyboards', () => {
    const a = open('a');
    open('b');
    attachWindowCycling(wm, target);
    press('`', { ctrlKey: true });
    expect(wm.focused?.id).toBe(a);
  });

  it('ignores backtick without a modifier', () => {
    open('a');
    const b = open('b');
    attachWindowCycling(wm, target);
    press('`');
    expect(wm.focused?.id).toBe(b);
  });

  it('ignores other modified keys', () => {
    open('a');
    const b = open('b');
    attachWindowCycling(wm, target);
    press('x', { metaKey: true });
    expect(wm.focused?.id).toBe(b);
  });

  it('stops listening after detach', () => {
    open('a');
    const b = open('b');
    attachWindowCycling(wm, target)();
    press('`', { metaKey: true });
    expect(wm.focused?.id).toBe(b);
  });
});
