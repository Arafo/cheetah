import { describe, it, expect, beforeEach, vi } from 'vitest';
import { WindowManager } from './WindowManager';
import { attachDrag, attachResize } from './interactions';

let wm: WindowManager;
let id: string;
let handle: HTMLElement;

beforeEach(() => {
  wm = new WindowManager({ desktop: { w: 1440, h: 900 }, menuBarHeight: 22 });
  id = wm.open({ appId: 'a', title: 'A', size: { w: 400, h: 300 }, minSize: { w: 200, h: 120 } });
  wm.setRect(id, { x: 100, y: 100, w: 400, h: 300 });
  handle = document.createElement('div');
  handle.setPointerCapture = vi.fn();
  handle.releasePointerCapture = vi.fn();
  document.body.append(handle);
});

const pointer = (type: string, x: number, y: number) =>
  new PointerEvent(type, { clientX: x, clientY: y, pointerId: 1, bubbles: true, cancelable: true });

describe('attachDrag', () => {
  it('moves the window by the pointer delta', () => {
    attachDrag(handle, wm, id);
    handle.dispatchEvent(pointer('pointerdown', 200, 200));
    handle.dispatchEvent(pointer('pointermove', 260, 240));
    expect(wm.get(id)!.rect).toMatchObject({ x: 160, y: 140 });
  });

  it('ignores movement before pointerdown', () => {
    attachDrag(handle, wm, id);
    handle.dispatchEvent(pointer('pointermove', 900, 900));
    expect(wm.get(id)!.rect).toMatchObject({ x: 100, y: 100 });
  });

  it('stops moving after pointerup', () => {
    attachDrag(handle, wm, id);
    handle.dispatchEvent(pointer('pointerdown', 200, 200));
    handle.dispatchEvent(pointer('pointerup', 200, 200));
    handle.dispatchEvent(pointer('pointermove', 900, 900));
    expect(wm.get(id)!.rect).toMatchObject({ x: 100, y: 100 });
  });

  it('captures the pointer so the drag survives leaving the handle', () => {
    attachDrag(handle, wm, id);
    handle.dispatchEvent(pointer('pointerdown', 200, 200));
    expect(handle.setPointerCapture).toHaveBeenCalledWith(1);
  });

  it('does not start a drag from a control inside the handle', () => {
    attachDrag(handle, wm, id);
    const button = document.createElement('button');
    handle.append(button);
    button.dispatchEvent(pointer('pointerdown', 200, 200));
    handle.dispatchEvent(pointer('pointermove', 400, 400));
    expect(wm.get(id)!.rect).toMatchObject({ x: 100, y: 100 });
  });

  it('leaves the default action intact for controls so their click still fires', () => {
    attachDrag(handle, wm, id);
    const button = document.createElement('button');
    handle.append(button);
    const ev = pointer('pointerdown', 200, 200);
    button.dispatchEvent(ev);
    expect(ev.defaultPrevented).toBe(false);
  });

  it('does not preserve size drift across a drag', () => {
    attachDrag(handle, wm, id);
    handle.dispatchEvent(pointer('pointerdown', 200, 200));
    handle.dispatchEvent(pointer('pointermove', 300, 300));
    expect(wm.get(id)!.rect).toMatchObject({ w: 400, h: 300 });
  });
});

describe('attachResize', () => {
  it('grows the window from the south-east handle', () => {
    attachResize(handle, wm, id, 'se');
    handle.dispatchEvent(pointer('pointerdown', 500, 400));
    handle.dispatchEvent(pointer('pointermove', 560, 450));
    expect(wm.get(id)!.rect).toMatchObject({ w: 460, h: 350 });
  });

  it('moves the origin when resizing from the north-west handle', () => {
    attachResize(handle, wm, id, 'nw');
    handle.dispatchEvent(pointer('pointerdown', 100, 100));
    handle.dispatchEvent(pointer('pointermove', 140, 130));
    expect(wm.get(id)!.rect).toMatchObject({ x: 140, y: 130, w: 360, h: 270 });
  });

  it('refuses to shrink below the minimum size', () => {
    attachResize(handle, wm, id, 'se');
    handle.dispatchEvent(pointer('pointerdown', 500, 400));
    handle.dispatchEvent(pointer('pointermove', 0, 0));
    expect(wm.get(id)!.rect).toMatchObject({ w: 200, h: 120 });
  });
});
