import { h } from '../../ui/aqua';
import { animate, BUTTON_BAR_FADE_MS, LAUNCH_MS, UNSCATTER_MS } from './motion';
import { dockOrigin, iconOrigin, scatterOffset } from './geometry';
import type { Registry } from '../../apps/registry';
import type { AppManifest } from '../../apps/types';

export interface Springboard {
  el: HTMLElement;
  /** Icons fly outward and the Dock fades: an app is opening. */
  scatter(): void;
  unscatter(): void;
  setWallpaper(url: string): void;
  destroy(): void;
}

/** What sits in the Dock. The rest fill the grid in registry order. */
export const DOCK_IDS = ['resume', 'projects', 'contact', 'safari'];

/** Order on the grid, following the iPhone's own where the apps coincide. */
export const GRID_IDS = [
  'calendar', 'photos', 'youtube', 'clock',
  'calculator', 'itunes', 'sysprefs', 'palabro',
  'laptimes',
];

/** Calendar's icon is a blank page; SpringBoard writes today on it. */
function calendarFace(): HTMLElement {
  const now = new Date();
  return h('span', { className: 'ios-app__date', attrs: { 'aria-hidden': 'true' } }, [
    h('b', { text: now.toLocaleDateString('en-US', { weekday: 'long' }) }),
    h('i', { text: String(now.getDate()) }),
  ]);
}

function appButton(manifest: AppManifest, onOpen: (id: string) => void): HTMLButtonElement {
  const name = manifest.ios?.name ?? manifest.name;
  const btn = h('button', { className: 'ios-app', attrs: { type: 'button', 'aria-label': name } });
  btn.dataset.appId = manifest.id;
  btn.append(
    // Falls back to the desktop icon so a new app is never iconless.
    h('img', { attrs: { src: manifest.iconIOS ?? manifest.icon, alt: '', draggable: 'false' } }),
    h('span', { className: 'ios-app__label', text: name }),
  );
  if (manifest.id === 'calendar') btn.append(calendarFace());
  btn.addEventListener('click', () => onOpen(manifest.id));
  return btn;
}

/** The iPhone OS 1.x home screen: one fixed page, no folders, no page dots. */
export function createSpringboard(registry: Registry, onOpen: (appId: string) => void): Springboard {
  const available = registry.forShell('iphoneos');
  const pick = (ids: string[]) =>
    ids.flatMap((id) => available.find((m) => m.id === id) ?? []);
  const dockApps = pick(DOCK_IDS);
  const placed = new Set([...DOCK_IDS, ...GRID_IDS]);
  const gridApps = [...pick(GRID_IDS), ...available.filter((m) => !placed.has(m.id))];

  const place = (btn: HTMLElement, at: { x: number; y: number }) => {
    btn.style.left = `${at.x}px`;
    btn.style.top = `${at.y}px`;
    return btn;
  };

  const icons = gridApps.map((m, i) => place(appButton(m, onOpen), iconOrigin(i)));
  const dock = h(
    'div',
    { className: 'ios-dock', attrs: { role: 'group', 'aria-label': 'Dock' } },
    dockApps.map((m, i) => {
      const at = dockOrigin(i, dockApps.length);
      return place(appButton(m, onOpen), { x: at.x, y: 11 });
    }),
  );

  const grid = h('div', { className: 'ios-grid', attrs: { role: 'group', 'aria-label': 'Applications' } }, icons);
  const el = h('div', { className: 'ios-springboard' }, [grid, dock]);

  const fly = (out: boolean) => {
    icons.forEach((icon, i) => {
      const { x, y } = scatterOffset(i, icons.length);
      const away = { transform: `translate(${x}px, ${y}px)` };
      const home = { transform: 'none' };
      void animate(icon, out ? [home, away] : [away, home], out ? LAUNCH_MS : UNSCATTER_MS);
    });
    void animate(grid, out ? [{ opacity: 1 }, { opacity: 0 }] : [{ opacity: 0 }, { opacity: 1 }], out ? LAUNCH_MS : UNSCATTER_MS);
    // Gone after 200ms, and it has to stay gone until the app covers it.
    void animate(
      dock,
      out
        ? [{ opacity: 1 }, { opacity: 0, offset: BUTTON_BAR_FADE_MS / LAUNCH_MS }, { opacity: 0 }]
        : [{ opacity: 0 }, { opacity: 1 }],
      out ? LAUNCH_MS : UNSCATTER_MS,
    );
  };

  // The date on the icon turns over at midnight like everything else on the phone.
  const timer = setInterval(() => {
    const face = el.querySelector('.ios-app__date');
    face?.replaceWith(calendarFace());
  }, 60_000);

  return {
    el,
    scatter: () => fly(true),
    unscatter: () => fly(false),
    setWallpaper(url) {
      el.dataset.wallpaper = 'true';
      el.style.backgroundImage = `url("${url}")`;
    },
    destroy: () => clearInterval(timer),
  };
}
