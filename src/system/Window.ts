import type { WindowManager } from './WindowManager';
import type { Edge } from './geometry';
import { attachDrag, attachResize } from './interactions';
import { animateGenie, animateUngenie, animateOpen } from './effects';

const EDGES: Edge[] = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'];
let titleSeq = 0;

export interface WindowElementOptions {
  resizable?: boolean;
  /** Where this window's Dock tile is, so the genie has something to aim at. */
  dockTarget?(): DOMRect | null;
}

export function createWindowElement(
  wm: WindowManager,
  id: string,
  opts: WindowElementOptions = {},
): HTMLElement {
  const resizable = opts.resizable ?? true;
  const titleId = `win-title-${++titleSeq}`;

  const el = document.createElement('div');
  el.className = 'window';
  el.dataset.windowId = id;
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-labelledby', titleId);
  el.tabIndex = -1;

  const bar = document.createElement('div');
  bar.className = 'window__titlebar';

  const light = (kind: string, label: string, glyph: string, onClick: () => void) => {
    const b = document.createElement('button');
    b.className = `window__light window__light--${kind}`;
    b.setAttribute('aria-label', label);
    b.textContent = glyph;
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      onClick();
    });
    return b;
  };

  bar.append(
    light('close', 'Close window', '×', () => wm.close(id)),
    light('min', 'Minimize window', '−', () => wm.minimize(id)),
    light('zoom', 'Zoom window', '+', () => zoom(wm, id)),
  );

  const title = document.createElement('div');
  title.className = 'window__title';
  title.id = titleId;
  bar.append(title);

  // The lozenge at the right of a 10.0 title bar hides and shows the toolbar.
  const lozenge = document.createElement('button');
  lozenge.className = 'window__lozenge';
  lozenge.setAttribute('aria-label', 'Hide toolbar');
  lozenge.setAttribute('aria-pressed', 'false');
  lozenge.addEventListener('click', (e) => {
    e.stopPropagation();
    const hidden = el.dataset.toolbarHidden === 'true';
    el.dataset.toolbarHidden = String(!hidden);
    lozenge.setAttribute('aria-pressed', String(!hidden));
    lozenge.setAttribute('aria-label', hidden ? 'Hide toolbar' : 'Show toolbar');
  });
  bar.append(lozenge);

  const body = document.createElement('div');
  body.className = 'window__body';

  el.append(bar, body);

  if (resizable) {
    for (const edge of EDGES) {
      const h = document.createElement('div');
      h.className = `resize-edge resize-edge--${edge}`;
      h.dataset.edge = edge;
      el.append(h);
      attachResize(h, wm, id, edge);
    }
  }

  attachDrag(bar, wm, id);
  el.addEventListener('pointerdown', () => wm.focus(id), true);

  let wasMinimized = false;

  const sync = () => {
    const w = wm.get(id);
    if (!w) return;

    // Animate across the minimize boundary, then let CSS take over hiding it.
    if (w.minimized !== wasMinimized) {
      const target = opts.dockTarget?.() ?? null;
      if (w.minimized) {
        el.dataset.animating = 'genie';
        void animateGenie(el, target).then(() => delete el.dataset.animating);
      } else {
        void animateUngenie(el, target);
      }
      wasMinimized = w.minimized;
    }

    el.style.left = `${w.rect.x}px`;
    el.style.top = `${w.rect.y}px`;
    el.style.width = `${w.rect.w}px`;
    el.style.height = `${w.rect.h}px`;
    el.style.zIndex = String(100 + wm.stack.findIndex((s) => s.id === id));
    el.dataset.focused = String(wm.focused?.id === id);
    el.dataset.minimized = String(w.minimized);
    title.textContent = w.title;
  };

  sync();
  void animateOpen(el);
  const off = wm.subscribe(sync);
  (el as HTMLElement & { destroy?(): void }).destroy = off;

  return el;
}

function zoom(wm: WindowManager, id: string): void {
  const w = wm.get(id);
  if (!w) return;
  const zoomed = w.rect.w > window.innerWidth * 0.8;
  wm.setRect(
    id,
    zoomed
      ? { x: 60, y: 60, w: 640, h: 460 }
      : { x: 20, y: 32, w: window.innerWidth - 40, h: window.innerHeight - 100 },
  );
}

export function getWindowBody(el: HTMLElement): HTMLElement {
  return el.querySelector('.window__body') as HTMLElement;
}
