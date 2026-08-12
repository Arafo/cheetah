import { resizeRect } from './geometry';
import type { Edge, Rect } from './geometry';
import type { WindowManager } from './WindowManager';

function gesture(
  handle: HTMLElement,
  wm: WindowManager,
  id: string,
  apply: (start: Rect, dx: number, dy: number) => Rect,
): void {
  let start: Rect | null = null;
  let originX = 0;
  let originY = 0;

  handle.addEventListener('pointerdown', (e: PointerEvent) => {
    // Controls inside the handle (the traffic lights live in the title bar) must be
    // left alone: preventDefault() on pointerdown suppresses the compatibility click
    // event, which would make the buttons silently dead in a real browser.
    if ((e.target as Element | null)?.closest?.('button')) return;

    const w = wm.get(id);
    if (!w) return;
    e.preventDefault();
    start = { ...w.rect };
    originX = e.clientX;
    originY = e.clientY;
    handle.setPointerCapture?.(e.pointerId);
    wm.focus(id);
  });

  handle.addEventListener('pointermove', (e: PointerEvent) => {
    if (!start) return;
    wm.setRect(id, apply(start, e.clientX - originX, e.clientY - originY));
  });

  const end = (e: PointerEvent) => {
    if (!start) return;
    start = null;
    handle.releasePointerCapture?.(e.pointerId);
  };

  handle.addEventListener('pointerup', end);
  handle.addEventListener('pointercancel', end);
}

export function attachDrag(handle: HTMLElement, wm: WindowManager, id: string): void {
  gesture(handle, wm, id, (start, dx, dy) => ({ ...start, x: start.x + dx, y: start.y + dy }));
}

export function attachResize(handle: HTMLElement, wm: WindowManager, id: string, edge: Edge): void {
  gesture(handle, wm, id, (start, dx, dy) =>
    resizeRect(start, edge, dx, dy, wm.get(id)!.minSize),
  );
}
