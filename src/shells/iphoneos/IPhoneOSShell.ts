import { h } from '../../ui/aqua';
import { createStatusBar } from './StatusBar';
import { createSpringboard } from './Springboard';
import { createLockScreen } from './LockScreen';
import type { Registry } from '../../apps/registry';
import { isLinkApp, openLink } from '../../apps/types';
import type { AppInstance } from '../../apps/types';
import type { PrefsStore } from '../../system/prefs';

export interface IPhoneOSShellOptions {
  root: HTMLElement;
  registry: Registry;
  prefs: PrefsStore;
}

export interface IPhoneOSShell {
  openApp(appId: string): Promise<void>;
  goHome(): void;
  destroy(): void;
}

/**
 * iPhone OS 1.0. Runs the same apps as the Aqua shell - an app never learns which
 * shell mounted it. One app is visible at a time; Home unmounts it.
 */
export function createIPhoneOSShell(opts: IPhoneOSShellOptions): IPhoneOSShell {
  const { root, registry, prefs } = opts;
  root.innerHTML = '';

  const screen = h('div', { className: 'ios' });
  const statusBar = createStatusBar();
  const springboard = createSpringboard(registry, (id) => void openApp(id));

  screen.append(statusBar.el, springboard.el);
  root.append(screen);

  let current: { view: HTMLElement; app: AppInstance } | null = null;

  function goHome(): void {
    if (!current) return;
    current.app.unmount();
    current.view.remove();
    current = null;
  }

  async function openApp(appId: string): Promise<void> {
    const manifest = registry.get(appId);
    if (!manifest) return;
    // Leaves the Springboard as it is, so coming back to the tab finds Home.
    if (isLinkApp(manifest)) return openLink(manifest.href);

    goHome();

    const body = h('div', { className: 'ios-appview__body' });
    const back = h('button', {
      className: 'ios-navbar__back',
      text: '‹ Home',
      attrs: { type: 'button' },
    });
    back.addEventListener('click', goHome);

    const view = h('div', { className: 'ios-appview' }, [
      h('div', { className: 'ios-navbar' }, [
        back,
        h('span', { className: 'ios-navbar__title', text: manifest.name }),
      ]),
      body,
    ]);

    screen.append(view);

    const mod = await manifest.load();
    const app = mod.mount(body, {
      openApp: (next) => void openApp(next),
      closeSelf: goHome,
      prefs,
    });

    current = { view, app };
  }

  // Slide-to-unlock is a first-visit flourish, not a toll booth on every return.
  if (!prefs.get().hasBooted) {
    const lock = createLockScreen(() => {
      lock.destroy();
      prefs.set({ hasBooted: true });
    });
    screen.append(lock.el);
  }

  return {
    openApp,
    goHome,
    destroy() {
      goHome();
      statusBar.destroy();
      root.innerHTML = '';
    },
  };
}
