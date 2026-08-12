import type { Registry } from '../apps/registry';
import type { AppManifest, ShellId } from '../apps/types';
import type { WindowManager } from './WindowManager';
import type { PrefsStore } from './prefs';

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

    tile.addEventListener('click', () => opts.onOpen(manifest.id));
    tile.addEventListener('contextmenu', (e) => opts.onContextMenu?.(e, manifest));
    el.append(tile);
    return tile;
  });

  const syncRunning = () => {
    const running = new Set(opts.wm.stack.map((w) => w.appId));
    for (const tile of tiles) {
      tile.dataset.running = String(running.has(tile.dataset.appId!));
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
    destroy() {
      offWm();
      offPrefs();
    },
  };
}
