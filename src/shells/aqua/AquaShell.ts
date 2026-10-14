import { WindowManager } from '../../system/WindowManager';
import { createWindowElement, getWindowBody } from '../../system/Window';
import { createMenuBar } from '../../system/MenuBar';
import { createDock } from '../../system/Dock';
import { attachWindowCycling } from '../../system/keyboard';
import { animateClose } from '../../system/effects';
import { wallpaperCss } from '../../ui/wallpapers';
import { openContextMenu, closeMenu } from '../../system/Menu';
import { appleMenu, defaultAppMenus, desktopContextMenu, dockContextMenu } from '../../system/menus';
import type { MenuContext } from '../../system/menus';
import type { Registry } from '../../apps/registry';
import { isLinkApp, openLink } from '../../apps/types';
import type { AppInstance } from '../../apps/types';
import type { PrefsStore } from '../../system/prefs';

const MENU_BAR_HEIGHT = 22;

export interface AquaShellOptions {
  root: HTMLElement;
  registry: Registry;
  prefs: PrefsStore;
}

export interface AquaShell {
  openApp(appId: string): Promise<void>;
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

  const menuCtx: MenuContext = {
    prefs,
    wm,
    openApp: (id) => void openApp(id),
    activeAppName: () => registry.get(wm.focused?.appId ?? '')?.name ?? 'Finder',
  };

  const menuBar = createMenuBar({
    prefs,
    appleItems: () => appleMenu(menuCtx),
    appMenus: () => defaultAppMenus(menuCtx, wm.focused?.appId ?? null),
  });

  const dock = createDock({
    registry,
    wm,
    prefs,
    shell: 'aqua',
    onOpen: (id) => void openApp(id),
    onContextMenu: (event, manifest) =>
      openContextMenu(event, dockContextMenu(menuCtx, manifest.id, manifest.name)),
  });

  // Right-clicking bare desktop, not a window sitting on it.
  desktop.addEventListener('contextmenu', (event) => {
    if (event.target !== desktop) return;
    openContextMenu(event, desktopContextMenu(menuCtx));
  });

  desktop.append(menuBar.el, dock.el);
  root.append(desktop);

  const instances = new Map<string, { el: HTMLElement; app: AppInstance }>();

  async function openApp(appId: string): Promise<void> {
    const manifest = registry.get(appId);
    if (!manifest) return;
    if (isLinkApp(manifest)) return openLink(manifest.href);

    const id = wm.open({
      appId,
      title: manifest.name,
      size: manifest.defaultSize,
      minSize: manifest.minSize,
    });

    const el = createWindowElement(wm, id, {
      resizable: manifest.resizable,
      dockTarget: () => dock.tileRect(appId),
    });
    desktop.append(el);

    const mod = await manifest.load();
    const app = mod.mount(getWindowBody(el), {
      openApp: (next) => void openApp(next),
      closeSelf: () => wm.close(id),
      prefs,
    });

    instances.set(id, { el, app });
    // preventScroll: focusing the window otherwise scrolls its body to the first
    // focusable child, so apps opened mid-content rather than at the top.
    el.focus({ preventScroll: true });
  }

  const syncWindows = () => {
    for (const [id, inst] of instances) {
      if (!wm.get(id)) {
        const { el, app } = inst;
        instances.delete(id);
        // Let the window shrink away before tearing it down.
        void animateClose(el).then(() => {
          app.unmount();
          (el as HTMLElement & { destroy?(): void }).destroy?.();
          el.remove();
        });
      }
    }
    const focused = wm.focused;
    const name = focused ? registry.get(focused.appId)?.name : undefined;
    menuBar.setActiveApp(name ?? 'Finder');
  };

  const syncAppearance = () => {
    document.documentElement.dataset.appearance = prefs.get().appearance;
    desktop.style.backgroundImage = wallpaperCss(prefs.get().wallpaper);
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
