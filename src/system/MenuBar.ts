import type { PrefsStore } from './prefs';

export interface MenuBarOptions {
  prefs: PrefsStore;
  onAppleMenu(): void;
}

export interface MenuBar {
  el: HTMLElement;
  setActiveApp(name: string): void;
  destroy(): void;
}

export function createMenuBar(opts: MenuBarOptions): MenuBar {
  const el = document.createElement('div');
  el.className = 'menubar';
  el.setAttribute('role', 'menubar');

  const apple = document.createElement('button');
  apple.className = 'menubar__apple';
  apple.setAttribute('aria-label', 'Apple menu');
  apple.textContent = '';
  apple.addEventListener('click', opts.onAppleMenu);

  const app = document.createElement('span');
  app.className = 'menubar__app';
  app.textContent = 'Finder';

  const clock = document.createElement('span');
  clock.className = 'menubar__clock';

  const items = ['File', 'Edit', 'View', 'Window', 'Help'].map((label) => {
    const s = document.createElement('span');
    s.className = 'menubar__item';
    s.setAttribute('role', 'menuitem');
    s.tabIndex = 0;
    s.textContent = label;
    return s;
  });

  el.append(apple, app, ...items, clock);

  const tick = () => {
    clock.textContent = new Date().toLocaleTimeString([], {
      weekday: 'short',
      hour: 'numeric',
      minute: '2-digit',
    });
  };
  tick();
  const timer = setInterval(tick, 10_000);

  const syncPrefs = () => {
    el.dataset.appleCentered = String(opts.prefs.get().centeredAppleMenu);
  };
  syncPrefs();
  const offPrefs = opts.prefs.subscribe(syncPrefs);

  return {
    el,
    setActiveApp: (name) => { app.textContent = name; },
    destroy() {
      clearInterval(timer);
      offPrefs();
    },
  };
}
