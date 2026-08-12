import { WindowManager } from '../../system/WindowManager';
import { createWindowElement, getWindowBody } from '../../system/Window';
import { createMenuBar } from '../../system/MenuBar';
import { createDock } from '../../system/Dock';
import type { Registry } from '../../apps/registry';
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

  const menuBar = createMenuBar({ prefs, onAppleMenu: () => {} });
  const dock = createDock({
    registry,
    wm,
    prefs,
    shell: 'aqua',
    onOpen: (id) => void openApp(id),
  });

  desktop.append(menuBar.el, dock.el);
  root.append(desktop);

  const instances = new Map<string, { el: HTMLElement; app: AppInstance }>();

  async function openApp(appId: string): Promise<void> {
    const manifest = registry.get(appId);
    if (!manifest) return;

    const id = wm.open({
      appId,
      title: manifest.name,
      size: manifest.defaultSize,
      minSize: manifest.minSize,
    });

    const el = createWindowElement(wm, id, { resizable: manifest.resizable });
    desktop.append(el);

    const mod = await manifest.load();
    const app = mod.mount(getWindowBody(el), {
      openApp: (next) => void openApp(next),
      closeSelf: () => wm.close(id),
    });

    instances.set(id, { el, app });
    el.focus();
  }

  const syncWindows = () => {
    for (const [id, inst] of instances) {
      if (!wm.get(id)) {
        inst.app.unmount();
        (inst.el as HTMLElement & { destroy?(): void }).destroy?.();
        inst.el.remove();
        instances.delete(id);
      }
    }
    const focused = wm.focused;
    const name = focused ? registry.get(focused.appId)?.name : undefined;
    menuBar.setActiveApp(name ?? 'Finder');
  };

  const syncAppearance = () => {
    document.documentElement.dataset.appearance = prefs.get().appearance;
  };

  const onResize = () => wm.setDesktop({ w: window.innerWidth, h: window.innerHeight });

  syncAppearance();
  const offWm = wm.subscribe(syncWindows);
  const offPrefs = prefs.subscribe(syncAppearance);
  window.addEventListener('resize', onResize);

  return {
    openApp,
    destroy() {
      offWm();
      offPrefs();
      window.removeEventListener('resize', onResize);
      menuBar.destroy();
      dock.destroy();
      for (const inst of instances.values()) inst.app.unmount();
      instances.clear();
      root.innerHTML = '';
    },
  };
}
