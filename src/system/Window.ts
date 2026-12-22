import type { WindowManager } from './WindowManager';
import { attachDrag, attachResize } from './interactions';
import { dressBars } from './bars';
import { playGenie } from './effects';
import { pictureOf } from './snapshot';

/**
 * A length the window can have without its artwork coming apart. On a screen scaled by a
 * fraction the pieces of a stretched picture meet between two pixels, and the join shows as a
 * hairline, unless every edge is on a whole pixel of both the page and the screen: at 150%
 * that is each second one. `moving` settles for the screen's own, so a drag stays smooth.
 */
export function whole(length: number, density: number, moving = false): string {
  const step = moving ? undefined : [1, 2, 3, 4].find((n) => Math.abs(n * density - Math.round(n * density)) < 0.001);
  return `${step ? Math.round(length / step) * step : Math.round(length * density) / density}px`;
}

let titleSeq = 0;

export interface WindowElementOptions {
  resizable?: boolean;
  /** Closing is all it does: the other two buttons are empty rings. */
  noMinimize?: boolean;
  /** The low title bar of a utility window. */
  small?: boolean;
  /** Has a toolbar, so the title bar gets the lozenge that hides it. */
  toolbar?: boolean;
  /** Where the window goes in the Dock, for the genie to aim at. */
  dockTarget?(): DOMRect | null;
  /** The window's picture was taken: the Dock shows it while the window is down there. */
  onPicture?(picture: HTMLCanvasElement | null): void;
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
  if (opts.small) el.dataset.small = 'true';

  const bar = document.createElement('div');
  bar.className = 'window__titlebar';

  const light = (kind: string, label: string, onClick: () => void) => {
    const b = document.createElement('button');
    b.className = `window__light window__light--${kind}`;
    b.setAttribute('aria-label', label);
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      onClick();
    });
    return b;
  };

  const zoom = light('zoom', 'Zoom window', () => wm.toggleZoom(id));
  // A window that cannot be resized shows an empty ring there.
  zoom.disabled = !resizable;

  const min = light('min', 'Minimize window', () => wm.minimize(id));
  min.disabled = opts.noMinimize ?? false;

  const lights = document.createElement('div');
  lights.className = 'window__lights';
  lights.append(
    light('close', 'Close window', () => wm.close(id)),
    min,
    zoom,
  );

  const title = document.createElement('div');
  title.className = 'window__title';
  title.id = titleId;
  bar.append(lights, title);

  const body = document.createElement('div');
  body.className = 'window__body';

  el.append(bar, body);

  if (opts.toolbar) {
    const lozenge = document.createElement('button');
    lozenge.className = 'window__lozenge';
    const show = (hidden: boolean) => {
      el.dataset.toolbarHidden = String(hidden);
      lozenge.setAttribute('aria-pressed', String(hidden));
      lozenge.setAttribute('aria-label', hidden ? 'Show toolbar' : 'Hide toolbar');
    };
    show(false);
    lozenge.addEventListener('click', (e) => {
      e.stopPropagation();
      show(el.dataset.toolbarHidden !== 'true');
    });
    bar.append(lozenge);
  }

  if (resizable) {
    const grow = document.createElement('div');
    grow.className = 'window__grow';
    el.append(grow);
    attachResize(grow, wm, id, 'se');
  }

  dressBars(el);
  let moving = false;
  el.addEventListener('pointermove', (e) => { moving = e.buttons > 0; }, true);
  for (const type of ['pointerup', 'pointercancel']) {
    el.addEventListener(type, () => {
      if (!moving) return;
      moving = false;
      sync();
    });
  }
  attachDrag(bar, wm, id);
  bar.addEventListener('dblclick', (e) => {
    if (!min.disabled && !(e.target as Element).closest('button')) wm.minimize(id);
  });
  el.addEventListener('pointerdown', () => wm.focus(id), true);

  let wasMinimized = false;

  /** Down into the Dock, or back out of it. The window itself is hidden meanwhile. */
  const genie = async (down: boolean, front: boolean) => {
    el.dataset.animating = 'genie';
    const picture = down ? await pictureOf(el, front) : null;
    if (down) opts.onPicture?.(picture);
    await playGenie(el, picture, opts.dockTarget?.() ?? null, down);
    delete el.dataset.animating;
    if (!down) opts.onPicture?.(null);
  };

  const sync = () => {
    const w = wm.get(id);
    if (!w) return;

    const front = el.dataset.focused === 'true';
    const density = window.devicePixelRatio || 1;
    el.style.left = whole(w.rect.x, density, moving);
    el.style.top = whole(w.rect.y, density, moving);
    el.style.width = whole(w.rect.w, density, moving);
    el.style.height = whole(w.rect.h, density, moving);
    el.style.zIndex = String(100 + wm.stack.findIndex((s) => s.id === id));
    el.dataset.focused = String(wm.focused?.id === id);
    if (title.dataset.of !== `${w.icon ?? ''}|${w.title}`) {
      title.dataset.of = `${w.icon ?? ''}|${w.title}`;
      title.textContent = w.title;
      if (w.icon) {
        const icon = document.createElement('img');
        icon.className = 'window__proxy';
        icon.src = w.icon;
        icon.alt = '';
        title.prepend(icon);
      }
    }

    if (w.minimized !== wasMinimized) {
      wasMinimized = w.minimized;
      void genie(w.minimized, front);
    }
    el.dataset.minimized = String(w.minimized);
    el.dataset.hidden = String(w.hidden);
  };

  sync();
  const off = wm.subscribe(sync);
  (el as HTMLElement & { destroy?(): void }).destroy = off;

  return el;
}

export function getWindowBody(el: HTMLElement): HTMLElement {
  return el.querySelector('.window__body') as HTMLElement;
}
