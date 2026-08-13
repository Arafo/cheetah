import type { Registry } from '../apps/registry';
import type { AppManifest, ShellId } from '../apps/types';
import type { WindowManager } from './WindowManager';
import type { PrefsStore } from './prefs';
import { tileScale, tileLift } from './magnify';
import { startBounce, stopBounce } from './effects';

export interface DockOptions {
  registry: Registry;
  wm: WindowManager;
  prefs: PrefsStore;
  shell: ShellId;
  onOpen(appId: string): void;
  onContextMenu?(event: MouseEvent, manifest: AppManifest): void;
}

export interface Dock {
  el: HTMLElement;
  tileRect(appId: string): DOMRect | null;
  destroy(): void;
}

export function createDock(opts: DockOptions): Dock {
  const el = document.createElement('div');
  el.className = 'dock';

  const tiles = opts.registry.dockApps(opts.shell).map((manifest) => {
    const tile = document.createElement('button');
    tile.className = 'dock__tile';
    tile.dataset.appId = manifest.id;
    tile.setAttribute('aria-label', manifest.name);

    const img = document.createElement('img');
    img.src = manifest.icon;
    img.alt = '';
    tile.append(img);

    tile.addEventListener('click', () => {
      // Only a launch bounces. Clicking a running app just brings it forward, and
      // the real Dock stays still for that.
      if (!opts.wm.stack.some((w) => w.appId === manifest.id)) beginBounce(manifest.id, img);
      opts.onOpen(manifest.id);
    });
    tile.addEventListener('contextmenu', (e) => opts.onContextMenu?.(e, manifest));
    el.append(tile);
    return tile;
  });

  /**
   * A tile hops while its app starts. Keyed by app id so a second click cannot
   * stack two animations on one icon.
   */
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

  /**
   * Aqua magnifies neighbours too, in a falloff curve, so the row bulges like a
   * lens. Written to CSS custom properties so the transform itself stays in CSS.
   */
  const TILE = 52;

  const magnify = (clientX: number) => {
    if (!opts.prefs.get().dockMagnification) return;
    for (const tile of tiles) {
      const box = tile.getBoundingClientRect();
      const scale = tileScale(clientX - (box.left + box.width / 2));
      tile.style.setProperty('--tile-scale', scale.toFixed(3));
      tile.style.setProperty('--tile-lift', `${tileLift(scale, TILE).toFixed(2)}px`);
    }
  };

  const resetMagnification = () => {
    for (const tile of tiles) {
      tile.style.removeProperty('--tile-scale');
      tile.style.removeProperty('--tile-lift');
    }
  };

  el.addEventListener('pointermove', (e: PointerEvent) => magnify(e.clientX));
  el.addEventListener('pointerleave', resetMagnification);

  const syncRunning = () => {
    const running = new Set(opts.wm.stack.map((w) => w.appId));
    for (const tile of tiles) {
      const id = tile.dataset.appId!;
      tile.dataset.running = String(running.has(id));
      // The window exists, so the launch is over — but let the hop land first.
      if (running.has(id)) endBounce(id);
    }
  };

  const syncPrefs = () => {
    const p = opts.prefs.get();
    el.dataset.position = p.dockPosition;
    el.dataset.magnification = String(p.dockMagnification);
  };

  syncRunning();
  syncPrefs();
  const offWm = opts.wm.subscribe(syncRunning);
  const offPrefs = opts.prefs.subscribe(syncPrefs);

  return {
    el,
    /** Where a tile currently sits, so the genie knows what to aim at. */
    tileRect(appId: string) {
      const tile = tiles.find((x) => x.dataset.appId === appId);
      return tile ? tile.getBoundingClientRect() : null;
    },
    destroy() {
      offWm();
      offPrefs();
      for (const animation of bounces.values()) animation?.cancel();
      bounces.clear();
      resetMagnification();
    },
  };
}
