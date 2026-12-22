import type { PrefsStore } from './prefs';
import { openMenu, closeMenu, isMenuOpen } from './Menu';
import type { MenuDefinition, MenuItem } from './Menu';

export interface MenuBarOptions {
  prefs: PrefsStore;
  /** Rebuilt on every open, so item state reflects the moment it is shown. */
  appleItems(): MenuItem[];
  appMenus(): MenuDefinition[];
}

export interface MenuBar {
  el: HTMLElement;
  /** Names the app in front. Its menus are asked for again. */
  setActiveApp(name: string): void;
  destroy(): void;
}

const MENU_BAR_HEIGHT = 22;
/** Clicking the clock shows the date for this long. */
const DATE_MS = 3000;

export function createMenuBar(opts: MenuBarOptions): MenuBar {
  const el = document.createElement('div');
  el.className = 'menubar';
  el.setAttribute('role', 'menubar');

  const apple = document.createElement('button');
  apple.className = 'menubar__apple';
  apple.setAttribute('aria-label', 'Apple menu');
  apple.setAttribute('aria-haspopup', 'true');

  const titles = document.createElement('span');
  titles.className = 'menubar__titles';

  const clock = document.createElement('span');
  clock.className = 'menubar__clock';

  el.append(apple, titles, clock);

  /**
   * Once a menu is open, sliding across the bar switches menus without another
   * click - the behaviour that makes a real menu bar feel right.
   */
  function attach(button: HTMLElement, items: () => MenuItem[]): void {
    const show = (held: boolean) => {
      const rect = button.getBoundingClientRect();
      openMenu({ x: rect.left, y: MENU_BAR_HEIGHT, items: items(), owner: button, held });
    };

    button.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (isMenuOpen() && button.hasAttribute('data-menu-open')) {
        closeMenu();
        return;
      }
      show(true);
    });

    button.addEventListener('pointerenter', (e) => {
      if (isMenuOpen() && !button.hasAttribute('data-menu-open')) show(e.buttons === 1);
    });

    button.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      show(false);
    });
  }

  attach(apple, opts.appleItems);

  let drawn = '';
  function renderTitles(name: string): void {
    const menus = opts.appMenus();
    const key = [name, ...menus.map((m) => m.title)].join('|');
    // Left alone when nothing changed: this runs on every window event, and replacing
    // a title under the pointer would lose the press.
    if (key === drawn) return;
    drawn = key;
    titles.replaceChildren();
    for (const menu of menus) {
      const button = document.createElement('span');
      button.className = `menubar__item${menu.isApp ? ' menubar__app' : ''}`;
      button.setAttribute('role', 'menuitem');
      button.setAttribute('aria-haspopup', 'true');
      button.tabIndex = 0;
      button.textContent = menu.title;
      // Asked for again on opening: ticks and labels change without the app changing.
      attach(button, () => opts.appMenus().find((m) => m.title === menu.title)?.items ?? []);
      titles.append(button);
    }
    fit();
  }

  /** Titles are a whole number of pixels wide, so that each starts on one. */
  function fit(): void {
    const buttons = [...titles.children] as HTMLElement[];
    for (const b of buttons) b.style.width = '';
    const widths = buttons.map((b) => b.getBoundingClientRect().width);
    buttons.forEach((b, i) => { if (widths[i]) b.style.width = `${Math.round(widths[i]!)}px`; });
  }
  // It cannot be measured before it is on the page.
  const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(fit);
  observer?.observe(el);
  renderTitles('');

  let showDate: ReturnType<typeof setTimeout> | undefined;
  const tick = () => {
    const now = new Date();
    const day = now.toLocaleDateString('en-US', { weekday: 'short' });
    clock.textContent = showDate
      ? `${day} ${now.toLocaleDateString('en-US', { month: 'numeric', day: 'numeric', year: '2-digit' })}`
      : `${day} ${now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`;
  };
  tick();
  const timer = setInterval(tick, 1000);
  clock.addEventListener('click', () => {
    clearTimeout(showDate);
    showDate = setTimeout(() => {
      showDate = undefined;
      tick();
    }, DATE_MS);
    tick();
  });

  const syncPrefs = () => {
    el.dataset.appleCentered = String(opts.prefs.get().centeredAppleMenu);
  };
  syncPrefs();
  const offPrefs = opts.prefs.subscribe(syncPrefs);

  return {
    el,
    setActiveApp: renderTitles,
    destroy() {
      clearInterval(timer);
      clearTimeout(showDate);
      offPrefs();
      observer?.disconnect();
      closeMenu();
    },
  };
}
