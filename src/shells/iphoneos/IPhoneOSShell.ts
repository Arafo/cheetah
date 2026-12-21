import { h } from '../../ui/aqua';
import { createStatusBar } from './StatusBar';
import { createSpringboard } from './Springboard';
import { wallpaperUrl } from './wallpapers';
import { createLockScreen } from './LockScreen';
import { alertPopup } from './uikit';
import { clockText, everyMinute } from './clock';
import { screenScale, SCREEN_W } from './geometry';
import { animate, canAnimate, LAUNCH_MS, SUSPEND_MS, ZOOM_FROM } from './motion';
import { createTypesetter } from './text/typeset';
import type { Registry } from '../../apps/registry';
import { isLinkApp, openLink } from '../../apps/types';
import type { AppInstance } from '../../apps/types';
import type { PrefsStore } from '../../system/prefs';
import type { IOSAppContext } from './types';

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
 * iPhone OS 1.x on an iPhone: a 320x480 screen, always whole and always 3:2, on
 * the phone's black face with its Home button below. Everything inside the screen
 * is laid out in the original's points and scaled once, here.
 *
 * One app runs at a time and Home is the only way out of it, as it was. The
 * browser's Back does the same job, since that is the button a visitor has.
 */
export function createIPhoneOSShell(opts: IPhoneOSShellOptions): IPhoneOSShell {
  const { root, registry, prefs } = opts;
  root.innerHTML = '';

  const statusBar = createStatusBar(prefs);
  const springboard = createSpringboard(registry, (id) => void openApp(id));
  const dimmer = h('div', { className: 'ios-dimmer' });
  const screen = h('div', { className: 'ios-screen' }, [springboard.el, statusBar.el, dimmer]);
  const bay = h('div', { className: 'ios-bay' }, [screen]);
  const homeButton = h('button', {
    className: 'ios-home',
    attrs: { type: 'button', 'aria-label': 'Home' },
  }, [h('i')]);
  const device = h('div', { className: 'ios' }, [bay, h('div', { className: 'ios-chin' }, [homeButton])]);
  root.append(device);

  let current: { id: string; view: HTMLElement; app: AppInstance } | null = null;
  /** Guards against a second tap landing while an app's code is still loading. */
  let launch = 0;

  let lastWidth = 0;
  const layout = () => {
    const width = window.innerWidth;
    // An on-screen keyboard shortens the window. The phone must not shrink with it.
    const typing = document.activeElement?.matches?.('input, textarea') ?? false;
    if (typing && width === lastWidth) return;
    lastWidth = width;
    // The padding is what the real phone keeps for its own status bar and swipe bar.
    const edge = getComputedStyle(device);
    const px = (v: string) => parseFloat(v) || 0;
    const scale = screenScale(
      width - px(edge.paddingLeft) - px(edge.paddingRight),
      window.innerHeight - px(edge.paddingTop) - px(edge.paddingBottom),
    );
    device.style.setProperty('--ios-scale', String(scale));
    device.style.setProperty('--ios-width', `${SCREEN_W * scale}px`);
  };
  layout();
  const typesetter = createTypesetter(screen);
  const onResize = () => {
    layout();
    typesetter.sync();
  };
  window.addEventListener('resize', onResize);

  const syncPrefs = () => {
    springboard.setWallpaper(wallpaperUrl(prefs.get().iosWallpaper));
    // Never fully dark: Settings has to stay legible enough to undo it.
    dimmer.style.opacity = String((1 - prefs.get().iosBrightness) * 0.7);
  };
  syncPrefs();
  const offPrefs = prefs.subscribe(syncPrefs);

  function goHome(): void {
    launch++;
    if (!current) return;
    const { view, app } = current;
    current = null;
    springboard.el.inert = false;
    statusBar.setStyle('black');
    const finish = () => {
      app.unmount();
      view.remove();
    };
    if (!canAnimate(view)) return finish();
    view.classList.add('ios-appview--leaving');
    springboard.unscatter();
    void animate(
      view,
      [{ transform: 'none', opacity: 1 }, { transform: `scale(${ZOOM_FROM})`, opacity: 0 }],
      SUSPEND_MS,
    ).then(finish);
  }

  async function openApp(appId: string): Promise<void> {
    const manifest = registry.get(appId);
    if (!manifest) return;
    // Leaves the home screen as it is, so coming back to the tab finds it there.
    if (isLinkApp(manifest)) return openLink(manifest.href);

    const ticket = ++launch;
    const mod = await (manifest.ios?.load ?? manifest.load)();
    if (ticket !== launch) return;

    // App to app: the old one is simply replaced, with no trip home in between.
    if (current) {
      current.app.unmount();
      current.view.remove();
      current = null;
    }

    const view = h('div', { className: 'ios-appview' });
    view.dataset.appId = appId;
    screen.insertBefore(view, statusBar.el);
    statusBar.setStyle(manifest.ios?.statusBar ?? 'default');

    const ctx: IOSAppContext = {
      openApp: (next) => void openApp(next),
      closeSelf: goHome,
      prefs,
      setStatusBar: (style) => {
        if (current?.view === view || ticket === launch) statusBar.setStyle(style);
      },
    };
    current = { id: appId, view, app: mod.mount(view, ctx) };

    // One history entry for "in an app", so Back leaves the app and not the site.
    if (history.state?.ios !== 'app') history.pushState({ ios: 'app' }, '');

    springboard.scatter();
    springboard.el.inert = true;
    void animate(
      view,
      [{ transform: `scale(${ZOOM_FROM})`, opacity: 0 }, { transform: 'none', opacity: 1 }],
      LAUNCH_MS,
    );
  }

  const onPopState = () => {
    if (current?.app.back?.()) {
      // Back went up a level inside the app; the app keeps its history entry.
      history.pushState({ ios: 'app' }, '');
      return;
    }
    if (current) return goHome();
    // Already home, on the entry left behind by an app closed with the button.
    if (history.state?.ios !== 'app') history.back();
  };
  window.addEventListener('popstate', onPopState);

  homeButton.addEventListener('click', goHome);
  const onKey = (e: KeyboardEvent) => {
    const typing = (e.target as HTMLElement | null)?.matches?.('input, textarea');
    if (e.key === 'Home' && !typing) {
      e.preventDefault();
      goHome();
    }
  };
  window.addEventListener('keydown', onKey);

  const stopAlarms = everyMinute(() => {
    const now = new Date();
    for (const alarm of prefs.get().iosAlarms) {
      if (alarm.on && alarm.hour === now.getHours() && alarm.minute === now.getMinutes()) {
        alertPopup('Alarm', clockText(now, prefs.get()));
      }
    }
  });

  // Slide-to-unlock is a first-visit flourish, not a toll booth on every return.
  let removeLock: (() => void) | null = null;
  if (!prefs.get().hasBooted) {
    statusBar.setLocked(true);
    springboard.el.inert = true;
    const lock = createLockScreen(prefs, () => {
      prefs.set({ hasBooted: true });
      statusBar.setLocked(false);
      springboard.el.inert = false;
      springboard.unscatter();
      if (canAnimate(lock.el)) setTimeout(lock.destroy, 300);
      else lock.destroy();
    });
    removeLock = lock.destroy;
    screen.insertBefore(lock.el, statusBar.el);
  }

  return {
    openApp,
    goHome,
    destroy() {
      launch++;
      current?.app.unmount();
      current = null;
      removeLock?.();
      offPrefs();
      stopAlarms();
      statusBar.destroy();
      springboard.destroy();
      window.removeEventListener('resize', onResize);
      typesetter.destroy();
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('keydown', onKey);
      root.innerHTML = '';
    },
  };
}
