import { WindowManager } from '../../system/WindowManager';
import { createWindowElement, getWindowBody } from '../../system/Window';
import type { WindowElementOptions } from '../../system/Window';
import { createMenuBar } from '../../system/MenuBar';
import { createDock } from '../../system/Dock';
import { attachWindowCycling } from '../../system/keyboard';
import { wallpaperCss } from '../../ui/wallpapers';
import { h } from '../../ui/aqua';
import { openContextMenu, closeMenu } from '../../system/Menu';
import { appleMenu, desktopContextMenu, dockMenu, menusFor, quit } from '../../system/menus';
import type { MenuContext } from '../../system/menus';
import { keepSnapped } from '../../system/snap';
import { askModal, askSheet } from '../../system/dialogs';
import type { Registry } from '../../apps/registry';
import { isLinkApp, openLink } from '../../apps/types';
import type { AppInstance, AppWindow } from '../../apps/types';
import type { PrefsStore } from '../../system/prefs';
import type { Size } from '../../system/geometry';
import { aboutApp, aboutThisMac, finderPreferences, forceQuit } from './panels';
import type { Panel, RunningApp } from './panels';

const MENU_BAR_HEIGHT = 22;

const RECENTS = 5;

export interface AquaShellOptions {
  root: HTMLElement;
  registry: Registry;
  prefs: PrefsStore;
}

export interface AquaShell {
  openApp(appId: string, what?: string): Promise<void>;
  destroy(): void;
}

export function createAquaShell(opts: AquaShellOptions): AquaShell {
  const { root, registry, prefs } = opts;
  root.innerHTML = '';

  const desktop = document.createElement('div');
  desktop.className = 'desktop';

  const wm = new WindowManager({
    desktop: { w: window.innerWidth, h: window.innerHeight },
    menuBarHeight: MENU_BAR_HEIGHT,
  });

  const nameOf = (id: string) => registry.get(id)?.menuName ?? registry.get(id)?.name ?? 'Finder';
  const instances = new Map<string, { el: HTMLElement; app: AppInstance }>();
  /** Windows the system opened for itself, by what they are. */
  const panels = new Map<string, string>();
  let recents: string[] = [];

  const running = (): RunningApp[] => {
    const ids = new Set([...wm.stack].reverse().map((w) => w.appId));
    ids.delete('finder');
    return [...[...ids].map((id) => ({ id, name: nameOf(id), icon: registry.get(id)?.icon ?? '' })),
      { id: 'finder', name: 'Finder', icon: 'icons/finder.png' }];
  };

  const menuCtx: MenuContext = {
    prefs,
    wm,
    openApp: (id, what) => void openApp(id, what),
    newWindow: (id) => void newWindow(id),
    activeApp: () => {
      const id = wm.focused?.appId ?? 'finder';
      return { id, name: nameOf(id) };
    },
    ownMenus: () => {
      const front = wm.focused;
      if (front && !instances.get(front.id)?.app.menus && front.appId !== 'finder') return null;
      return instances.get(front?.id ?? '')?.app.menus?.() ?? finderMenus?.() ?? null;
    },
    recentApps: () => recents.map((id) => ({ id, name: nameOf(id) })),
    clearRecents: () => { recents = []; },
    aboutThisMac: () => openPanel(aboutThisMac),
    about: (id) => openPanel(aboutApp(registry, id)),
    finderPreferences: () => openPanel(finderPreferences(prefs)),
    forceQuit: () => openPanel(forceQuit(running, (id) => quit({ wm }, id), () => quit({ wm }, 'finder'), (fn) => wm.subscribe(fn))),
    sleep: () => dark(() => undefined),
    leave: (how) => void leave(how),
  };

  /** The Finder's menus are up whenever nothing else is, so they cannot wait for a window. */
  let finderMenus: (() => ReturnType<NonNullable<AppInstance['menus']>>) | undefined;
  if (registry.get('finder')) {
    void import('../../apps/finder/menus').then((m) => {
      finderMenus = () => m.finderMenus({ openFolder: (what) => void openApp('finder', what), wm });
      syncMenus();
    });
  }

  const menuBar = createMenuBar({
    prefs,
    appleItems: () => appleMenu(menuCtx),
    appMenus: () => menusFor(menuCtx),
  });

  const dock = createDock({
    registry,
    wm,
    prefs,
    shell: 'aqua',
    onOpen: (id) => void openApp(id),
    menuFor: (id) => dockMenu(menuCtx, id, id === 'finder' || wm.stack.some((w) => w.appId === id)),
    onTrash: () => void openApp('finder', 'trash'),
  });

  /* ----------------------------------------------------------------- desktop */

  const disk = h('button', { className: 'deskicon', attrs: { type: 'button', 'aria-label': 'Macintosh HD' } }, [
    h('img', { attrs: { src: 'icons/disk.png', alt: '', draggable: 'false' } }),
    h('span', { text: 'Macintosh HD' }),
  ]);
  const selectDisk = (on: boolean) => { disk.dataset.selected = String(on); };
  disk.addEventListener('click', () => selectDisk(true));
  disk.addEventListener('dblclick', () => void openApp('finder', 'disk'));
  disk.addEventListener('keydown', (e) => { if (e.key === 'Enter') void openApp('finder', 'disk'); });
  disk.addEventListener('contextmenu', (e) => {
    selectDisk(true);
    openContextMenu(e, [
      { kind: 'item', label: 'Help', action: () => void openApp('resume') },
      { kind: 'separator' },
      { kind: 'item', label: 'Open', action: () => void openApp('finder', 'disk') },
    ]);
  });

  desktop.addEventListener('pointerdown', (e) => {
    const onDisk = disk.contains(e.target as Node);
    if (!onDisk) selectDisk(false);
    if (onDisk || e.target === desktop) wm.focusDesktop();
  });
  // Right-clicking bare desktop, not a window sitting on it.
  desktop.addEventListener('contextmenu', (event) => {
    if (event.target === desktop) openContextMenu(event, desktopContextMenu(menuCtx));
  });

  desktop.append(disk, menuBar.el, dock.el);
  root.append(desktop);
  const labels = keepSnapped(desktop);

  /* ----------------------------------------------------------------- windows */

  interface WindowSpec {
    appId: string;
    title: string;
    size: Size;
    minSize: Size;
    options: WindowElementOptions;
    /** Centred, and this share of the spare height down the screen. */
    drop?: number;
  }

  function addWindow(spec: WindowSpec): { id: string; el: HTMLElement; win: AppWindow } {
    const id = wm.open({ appId: spec.appId, title: spec.title, size: spec.size, minSize: spec.minSize });
    if (spec.drop !== undefined) {
      const w = wm.get(id)!;
      wm.setRect(id, {
        ...w.rect,
        x: Math.round((desktop.clientWidth - w.rect.w) / 2),
        y: Math.max(MENU_BAR_HEIGHT, Math.round((desktop.clientHeight - w.rect.h) * spec.drop)),
      });
    }
    const el = createWindowElement(wm, id, {
      ...spec.options,
      dockTarget: () => dock.windowRect(id),
      onPicture: (picture) => dock.setPicture(id, picture),
    });
    desktop.append(el);
    const win: AppWindow = {
      setTitle: (title, icon) => wm.setTitle(id, title, icon),
      setSize: (size) => {
        const now = wm.get(id);
        if (now) wm.setRect(id, { ...now.rect, ...size });
      },
      sheet: (message) => askSheet(el, message),
    };
    return { id, el, win };
  }

  function openPanel(panel: Panel): void {
    const open = panels.get(panel.key);
    if (open && wm.get(open)) return wm.restore(open);
    const { id, el, win } = addWindow({
      appId: panel.appId,
      title: panel.title,
      size: panel.size,
      minSize: panel.size,
      drop: panel.drop,
      options: { resizable: panel.resizable ?? false, small: panel.small ?? false, noMinimize: panel.buttons === 'close' },
    });
    panels.set(panel.key, id);
    const stop = panel.mount(getWindowBody(el), win, () => wm.close(id));
    instances.set(id, { el, app: { unmount: () => stop?.() } });
    el.focus({ preventScroll: true });
  }

  /** Brings the app forward if it is open, or starts it. */
  async function openApp(appId: string, what?: string): Promise<void> {
    const manifest = registry.get(appId);
    if (!manifest) return;
    if (isLinkApp(manifest)) return openLink(manifest.href);

    const mine = wm.stack.filter((w) => w.appId === appId && ![...panels.values()].includes(w.id));
    const front = mine.filter((w) => !w.minimized).at(-1) ?? mine.at(-1);
    if (front && (what === undefined || instances.get(front.id)?.app.open?.(what))) {
      return wm.restore(front.id);
    }
    return newWindow(appId, what);
  }

  async function newWindow(appId: string, what?: string): Promise<void> {
    const manifest = registry.get(appId);
    if (!manifest || isLinkApp(manifest)) return;
    if (appId !== 'finder') recents = [appId, ...recents.filter((x) => x !== appId)].slice(0, RECENTS);

    const { id, el, win } = addWindow({
      appId,
      title: manifest.name,
      size: manifest.defaultSize,
      minSize: manifest.minSize,
      options: { resizable: manifest.resizable, toolbar: manifest.toolbar ?? false },
    });

    const mod = await manifest.load();
    if (!wm.get(id)) return el.remove();
    const app = mod.mount(getWindowBody(el), {
      openApp: (next, thing) => void openApp(next, thing),
      closeSelf: () => wm.close(id),
      prefs,
      window: win,
      ...(what === undefined ? {} : { what }),
    });

    instances.set(id, { el, app });
    syncMenus();
    // preventScroll: focusing the window otherwise scrolls its body to the first
    // focusable child, so apps opened mid-content rather than at the top.
    el.focus({ preventScroll: true });
  }

  const syncMenus = () => menuBar.setActiveApp(menuCtx.activeApp().name);

  // Windows in 10.0 open and close at once: nothing to wait for.
  const syncWindows = () => {
    for (const [id, { el, app }] of instances) {
      if (wm.get(id)) continue;
      instances.delete(id);
      app.unmount();
      (el as HTMLElement & { destroy?(): void }).destroy?.();
      el.remove();
    }
    syncMenus();
    labels.again();
  };

  /* ------------------------------------------------------- sleep, and leaving */

  /** A dark screen, until something is touched. */
  function dark(then: () => void): void {
    const cover = h('div', { className: 'dark', attrs: { role: 'button', 'aria-label': 'Wake' } });
    const wake = (e: Event) => {
      e.preventDefault();
      document.removeEventListener('keydown', wake, true);
      cover.remove();
      then();
    };
    cover.addEventListener('pointerdown', wake);
    document.addEventListener('keydown', wake, true);
    document.body.append(cover);
  }

  async function leave(how: 'Restart' | 'Shut Down' | 'Log Out'): Promise<void> {
    const text = {
      'Restart': 'Are you sure you want to restart your computer now?',
      'Shut Down': 'Are you sure you want to shut down your computer now?',
      'Log Out': 'Are you sure you want to quit all applications and log out now?',
    }[how];
    if (await askModal(desktop, { text, buttons: ['Cancel', how] }) !== how) return;
    for (const w of wm.stack) wm.close(w.id);
    if (how === 'Shut Down') dark(() => location.reload());
    else location.reload();
  }

  /* -------------------------------------------------------------------- prefs */

  const syncAppearance = () => {
    const p = prefs.get();
    document.documentElement.dataset.appearance = p.appearance;
    desktop.style.backgroundImage = wallpaperCss(p.wallpaper);
    desktop.style.setProperty('--highlight', HIGHLIGHTS[p.highlight] ?? HIGHLIGHTS['graphite']!);
    disk.hidden = !p.desktopDisks;
    disk.style.setProperty('--size', `${p.desktopIconSize}px`);
  };

  // Observe the desktop element rather than the window: ResizeObserver reports the
  // real laid-out size on its first callback, which corrects the boot-time case where
  // the browser still reports a zero-size viewport.
  const onResize = () =>
    wm.setDesktop({ w: desktop.clientWidth, h: desktop.clientHeight });

  syncAppearance();
  const offWm = wm.subscribe(syncWindows);
  const offPrefs = prefs.subscribe(syncAppearance);

  const observer =
    typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(onResize);
  observer?.observe(desktop);
  window.addEventListener('resize', onResize);
  const offCycling = attachWindowCycling(wm);

  return {
    openApp,
    destroy() {
      offWm();
      offPrefs();
      offCycling();
      labels.stop();
      observer?.disconnect();
      window.removeEventListener('resize', onResize);
      closeMenu();
      menuBar.destroy();
      dock.destroy();
      for (const inst of instances.values()) inst.app.unmount();
      instances.clear();
      root.innerHTML = '';
    },
  };
}

/** What the General pane calls each highlight colour, and what it is behind text. */
export const HIGHLIGHTS: Record<string, string> = {
  graphite: '#c2c2c2',
  silver: '#dedede',
  blue: '#b5d5ff',
  gold: '#fbed9e',
  red: '#ffb6b6',
  orange: '#ffd4a1',
  green: '#c3f991',
  purple: '#d3bef9',
};
