import type { Registry } from '../apps/registry';
import { isLinkApp } from '../apps/types';
import type { AppManifest, ShellId } from '../apps/types';
import type { WindowManager } from './WindowManager';
import type { PrefsStore } from './prefs';
import { tileScale, baseCentre } from './magnify';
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

    // The name plaque. 10.0 shows it on hover, above the icon - and it tracks the
    // icon, so on a magnified tile it rides up with it.
    const label = document.createElement('span');
    label.className = 'dock__label';
    label.textContent = manifest.name;

    tile.append(img, label);

    tile.addEventListener('click', () => {
      // Only a launch bounces. Clicking a running app just brings it forward, and
      // the real Dock stays still for that. A link never gets a window to end
      // its bounce, so it would hop forever.
      const running = opts.wm.stack.some((w) => w.appId === manifest.id);
      if (!running && !isLinkApp(manifest)) beginBounce(manifest.id, img);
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
  /**
   * Measured on the real Dock: 56px icons separated by 8px gaps, so a 64px pitch.
   * The icons were 52px here, which is the Finder icon's blue *face* rather than
   * its box - the face is inset inside the artwork. Icons that fill their box
   * (QuickTime, Displays, System Preferences) measure 55-58px across, and every
   * gap between them measures 8.
   */
  const TILE = 56;
  const PITCH = 64;

  /**
   * Widen tiles rather than transform them, because the real Dock reflows: a
   * magnified tile pushes its neighbours aside and the shelf itself grows. A CSS
   * transform leaves layout alone, so the tile just overlaps the ones beside it.
   */
  const magnify = (clientX: number) => {
    if (!opts.prefs.get().dockMagnification) return;
    const rect = el.getBoundingClientRect();
    const n = tiles.length;
    /**
     * The Dock's centre *before* the slide below moves it.
     *
     * Reading the live rect includes last frame's shift, so the curve gets
     * evaluated against a centre it moved itself - the pointer never quite lands
     * where the maths thinks it does, and the row hunts. `left: 50%` with
     * `translateX(-50%)` keeps the resting centre fixed however wide the row
     * grows, so undoing the shift recovers it exactly.
     */
    const shifted = Number.parseFloat(el.style.getPropertyValue('--dock-shift')) || 0;
    const centre = rect.left + rect.width / 2 - shifted;

    const widths = tiles.map((tile, i) => {
      const scale = tileScale(clientX - (centre + baseCentre(i, n, PITCH)));
      // The whole 64px cell scales, not just the 52px icon inside it. The real
      // Dock's spacing grows to 123px between adjacent centres, which is only
      // reachable if the gap scales with the tiles - a fixed gap tops out at 112.
      tile.style.setProperty('--cell', `${(PITCH * scale).toFixed(2)}px`);
      tile.style.setProperty('--icon', `${(TILE * scale).toFixed(2)}px`);
      return PITCH * scale;
    });

    /**
     * Slide the row so whatever is under the pointer stays under the pointer.
     *
     * Without this the Dock grows symmetrically about its centre, which drags
     * tiles out from beneath the cursor - hover Doom and the tile that ends up
     * under the pointer is its neighbour, so the click opens the wrong app. It
     * looks like a rendering quirk and is really a hit-testing bug.
     */
    const restingLeft = centre - (n * PITCH) / 2;
    const fromLeft = clientX - restingLeft;
    const index = Math.floor(fromLeft / PITCH);
    const total = widths.reduce((a, b) => a + b, 0);

    // Where the point under the pointer ends up once the cells have grown.
    // Beyond either end the mapping has to keep going at 1:1 rather than stop at
    // the last cell: clamping there makes the offset lurch the moment the pointer
    // leaves the row - a 2px move produced a 226px jump just past the right edge.
    let ahead: number;
    if (index < 0) {
      ahead = fromLeft;
    } else if (index >= n) {
      ahead = total + (fromLeft - n * PITCH);
    } else {
      ahead = 0;
      for (let j = 0; j < index; j++) ahead += widths[j]!;
      ahead += widths[index]! * ((fromLeft - index * PITCH) / PITCH);
    }
    const grownLeft = centre - total / 2;
    el.style.setProperty('--dock-shift', `${(clientX - (grownLeft + ahead)).toFixed(2)}px`);
  };

  const resetMagnification = () => {
    el.style.removeProperty('--dock-shift');
    for (const tile of tiles) {
      tile.style.removeProperty('--cell');
      tile.style.removeProperty('--icon');
    }
  };

  el.addEventListener('pointermove', (e: PointerEvent) => magnify(e.clientX));
  el.addEventListener('pointerleave', resetMagnification);

  const syncRunning = () => {
    const running = new Set(opts.wm.stack.map((w) => w.appId));
    for (const tile of tiles) {
      const id = tile.dataset.appId!;
      tile.dataset.running = String(running.has(id));
      // The window exists, so the launch is over - but let the hop land first.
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
