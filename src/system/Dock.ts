import type { Registry } from '../apps/registry';
import { isLinkApp } from '../apps/types';
import type { AppManifest, ShellId } from '../apps/types';
import type { WindowManager } from './WindowManager';
import type { PrefsStore } from './prefs';
import type { MenuItem } from './Menu';
import { openMenu } from './Menu';
import { lens } from './magnify';
import { GENIE_MS, prefersReducedMotion, startBounce, stopBounce } from './effects';

export interface DockOptions {
  registry: Registry;
  wm: WindowManager;
  prefs: PrefsStore;
  shell: ShellId;
  onOpen(appId: string): void;
  /** What a tile offers when it is held or control-clicked. */
  menuFor?(appId: string): MenuItem[];
  onTrash?(): void;
}

export interface Dock {
  el: HTMLElement;
  tileRect(appId: string): DOMRect | null;
  /** Where a minimised window sits, and its picture. */
  windowRect(windowId: string): DOMRect | null;
  setPicture(windowId: string, picture: HTMLCanvasElement | null): void;
  destroy(): void;
}

/** Shelf either side of the row, and the gap the dividing line stands in. */
const END = 4;
const GAP = 32;
/** From the bottom of the screen to the bottom of the icons. */
const FOOT = 5;
/** How long the button is down before the menu comes up. */
export const HOLD_MS = 500;
/** How long the lens takes to open under the pointer, and to close behind it. */
const LENS_MS = 150;
/** From an icon's top to the foot of its menu. */
const MENU_GAP = 11;

interface Tile {
  el: HTMLButtonElement;
  /** 0 to 1: a window's place opens as it arrives and closes as it leaves. */
  open: number;
}

export function createDock(opts: DockOptions): Dock {
  const el = document.createElement('div');
  el.className = 'dock';

  function makeTile(name: string, picture: HTMLElement, menu: () => MenuItem[], onClick: () => void): Tile {
    const tile = document.createElement('button');
    tile.className = 'dock__tile';
    tile.setAttribute('aria-label', name);
    picture.classList.add('dock__icon');
    const label = document.createElement('span');
    label.className = 'dock__label';
    label.textContent = name;
    tile.append(picture, label);

    const showMenu = () => {
      const rect = tile.getBoundingClientRect();
      const items = menu();
      if (items.length) {
        openMenu({ x: 0, y: rect.top - MENU_GAP, callout: rect.left + rect.width / 2, items, owner: tile, held: true });
      }
    };

    // Press and hold for the menu; anything shorter is a click.
    let hold: ReturnType<typeof setTimeout> | undefined;
    let held = false;
    tile.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      held = false;
      hold = setTimeout(() => {
        held = true;
        showMenu();
      }, HOLD_MS);
    });
    for (const type of ['pointerup', 'pointerleave', 'pointercancel']) {
      tile.addEventListener(type, () => clearTimeout(hold));
    }
    tile.addEventListener('click', () => {
      if (held) held = false;
      else onClick();
    });
    tile.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      showMenu();
    });
    return { el: tile, open: 1 };
  }

  const image = (src: string) => {
    const img = document.createElement('img');
    img.src = src;
    img.alt = '';
    img.draggable = false;
    return img;
  };

  const apps = opts.registry.dockApps(opts.shell).map((manifest: AppManifest) => {
    const img = image(manifest.icon);
    const tile = makeTile(manifest.name, img, () => opts.menuFor?.(manifest.id) ?? [], () => {
      // Only a launch bounces. Clicking a running app just brings it forward, and
      // the real Dock stays still for that. A link never gets a window to end
      // its bounce, so it would hop forever.
      const running = opts.wm.stack.some((w) => w.appId === manifest.id);
      if (!running && !isLinkApp(manifest) && opts.prefs.get().dockAnimateOpening) beginBounce(manifest.id, img);
      opts.onOpen(manifest.id);
    });
    tile.el.dataset.appId = manifest.id;
    return tile;
  });

  const line = document.createElement('span');
  line.className = 'dock__line';

  const trash = makeTile('Trash', image('icons/trash.png'), () => opts.menuFor?.('trash') ?? [], () => opts.onTrash?.());
  trash.el.dataset.appId = 'trash';

  /** Minimised windows, in the order they came down, and those on their way back up. */
  const windows = new Map<string, Tile>();
  const leaving = new Map<string, Tile>();

  el.append(...apps.map((t) => t.el), line, trash.el);

  /* ------------------------------------------------------------------ bounce */

  /** Keyed by app id so a second click cannot stack two animations on one icon. */
  const bounces = new Map<string, Animation | null>();

  const beginBounce = (appId: string, img: HTMLElement) => {
    if (bounces.has(appId)) return;
    bounces.set(appId, startBounce(img));
  };

  const endBounce = (appId: string) => {
    if (!bounces.has(appId)) return;
    const animation = bounces.get(appId)!;
    bounces.delete(appId);
    void stopBounce(animation);
  };

  /* ------------------------------------------------------------------ layout */

  /** Where the pointer is over the row, or null when it is not. */
  let pointer: number | null = null;
  /** How far the lens has opened, 0 to 1. It eases in and out rather than snapping. */
  let strength = 0;

  function layout(): void {
    const p = opts.prefs.get();
    const after = [...windows.values(), ...leaving.values()]
      .sort((a, b) => (a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
    after.push(trash);
    const places = [...apps, ...after].reduce((sum, t) => sum + t.open, 0);
    // The row gives way before it runs off the screen.
    const room = (el.parentElement?.clientWidth || window.innerWidth) - 2 * END - GAP;
    const size = Math.min(p.dockSize, Math.floor(room / Math.max(1, places)));
    const large = size + (p.dockMagnification ? Math.max(0, p.dockLargeSize - size) : 0) * strength;

    const width = places * size + GAP + 2 * END;
    const left = Math.round((room + 2 * END + GAP - width) / 2);
    const at = (x: number) => (pointer === null ? x : pointer + lens(x - pointer, size, large));

    let x = left + END;
    const put = (t: Tile) => {
      const from = at(x);
      x += size * t.open;
      const w = at(x) - from;
      t.el.style.left = `${(from - start).toFixed(2)}px`;
      t.el.style.width = `${w.toFixed(2)}px`;
    };
    const start = at(left + END) - END;
    apps.forEach(put);
    line.style.left = `${(at(x + GAP / 2) - start).toFixed(2)}px`;
    x += GAP;
    after.forEach(put);
    el.style.left = `${start.toFixed(2)}px`;
    el.style.width = `${(at(x) + END - start).toFixed(2)}px`;
    el.style.height = `${size + END + 1 + FOOT}px`;
    el.dataset.magnified = String(pointer !== null && large > size);
  }

  /** Runs `step` with 0 to 1 over `ms`, or at once where nothing should move. */
  function over(ms: number, step: (k: number) => void, done?: () => void): () => void {
    if (prefersReducedMotion() || typeof el.animate !== 'function') {
      step(1);
      done?.();
      return () => undefined;
    }
    let start = 0;
    let frame = requestAnimationFrame(function tick(now) {
      start ||= now;
      const k = Math.min(1, (now - start) / ms);
      step(k);
      if (k < 1) frame = requestAnimationFrame(tick);
      else done?.();
    });
    return () => cancelAnimationFrame(frame);
  }

  let stopEase = () => {};
  const ease = (to: 0 | 1) => {
    stopEase();
    const from = strength;
    stopEase = over(LENS_MS * Math.abs(to - from), (k) => {
      strength = from + (to - from) * k;
      if (to === 0 && strength === 0) pointer = null;
      layout();
    });
  };

  el.addEventListener('pointerenter', () => ease(1));
  el.addEventListener('pointermove', (e: PointerEvent) => {
    pointer = e.clientX - (el.parentElement?.getBoundingClientRect().left ?? 0);
    layout();
  });
  el.addEventListener('pointerleave', () => ease(0));

  /** Opens or closes a window's place over the time the window takes to get there. */
  function slide(t: Tile, to: 0 | 1, done?: () => void): void {
    const from = t.open;
    over(GENIE_MS / 2, (k) => {
      t.open = from + (to - from) * k;
      layout();
    }, done);
  }

  /* -------------------------------------------------------------------- sync */

  const syncWindows = () => {
    const running = new Set(opts.wm.stack.map((w) => w.appId));
    for (const { el: tile } of apps) {
      const id = tile.dataset.appId!;
      // The Finder is the desktop: it is always running.
      tile.dataset.running = String(running.has(id) || id === 'finder');
      // The window exists, so the launch is over - but let the hop land first.
      if (running.has(id)) endBounce(id);
    }

    for (const w of opts.wm.stack) {
      if (!w.minimized || windows.has(w.id)) continue;
      const picture = document.createElement('span');
      const icon = opts.registry.get(w.appId)?.icon;
      // Until the window's own picture arrives.
      if (icon) picture.style.backgroundImage = `url("${icon}")`;
      const tile = makeTile(w.title, picture, () => [{ kind: 'item', label: 'Open', action: () => opts.wm.restore(w.id) }], () => opts.wm.restore(w.id));
      tile.el.classList.add('dock__tile--window');
      tile.el.dataset.windowId = w.id;
      tile.open = 0;
      windows.set(w.id, tile);
      el.insertBefore(tile.el, trash.el);
      slide(tile, 1);
    }
    for (const [id, tile] of windows) {
      if (opts.wm.get(id)?.minimized) continue;
      windows.delete(id);
      leaving.set(id, tile);
      slide(tile, 0, () => {
        leaving.delete(id);
        tile.el.remove();
        layout();
      });
    }
  };

  const syncPrefs = () => {
    const p = opts.prefs.get();
    el.dataset.magnification = String(p.dockMagnification);
    el.dataset.hiding = String(p.dockHiding);
    layout();
  };

  // With hiding on, touching the bottom of the screen brings the Dock back.
  const onEdge = (e: PointerEvent) => {
    if (e.clientY >= window.innerHeight - 2) el.dataset.shown = 'true';
    else if (!el.contains(e.target as Node)) el.dataset.shown = 'false';
  };
  document.addEventListener('pointermove', onEdge);
  const onResize = () => layout();
  window.addEventListener('resize', onResize);

  syncWindows();
  syncPrefs();
  // The width it is laid out in is only known once it is on the page.
  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(layout);
  const offWm = opts.wm.subscribe(syncWindows);
  const offPrefs = opts.prefs.subscribe(syncPrefs);

  return {
    el,
    tileRect(appId: string) {
      const tile = apps.find((t) => t.el.dataset.appId === appId);
      return tile ? tile.el.getBoundingClientRect() : null;
    },
    windowRect(windowId: string) {
      const tile = windows.get(windowId) ?? leaving.get(windowId);
      if (!tile) return null;
      // Where it will be once its place has opened, which is where the genie aims.
      const was = tile.open;
      tile.open = 1;
      layout();
      const rect = tile.el.getBoundingClientRect();
      tile.open = was;
      layout();
      return rect;
    },
    setPicture(windowId, picture) {
      const icon = windows.get(windowId)?.el.querySelector<HTMLElement>('.dock__icon');
      if (!icon || !picture) return;
      icon.style.backgroundImage = `url("${picture.toDataURL()}")`;
    },
    destroy() {
      offWm();
      offPrefs();
      document.removeEventListener('pointermove', onEdge);
      window.removeEventListener('resize', onResize);
      for (const animation of bounces.values()) animation?.cancel();
      bounces.clear();
    },
  };
}
