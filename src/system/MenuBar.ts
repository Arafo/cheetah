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
  setActiveApp(name: string): void;
  destroy(): void;
}

const SVG_NS = 'http://www.w3.org/2000/svg';
const MENU_BAR_HEIGHT = 22;
let logoSeq = 0;

/**
 * Drawn rather than typed. The Apple logo lives at U+F8FF, a private-use codepoint
 * that only resolves on Apple platforms - everywhere else it renders as a blank box.
 *
 * It is blue, not black. Sampled down the middle of the real logo under QEMU: a
 * vivid #0d33ec core with a near-white specular band across the upper third, going
 * lighter at the very top and slightly deeper at the base. A flat black apple is one
 * of the most visible things a 10.0 recreation can get wrong.
 */
function appleLogo(): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 814 1000');
  svg.setAttribute('width', '14');
  svg.setAttribute('height', '17');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.classList.add('menubar__applelogo');

  const gradientId = `apple-gloss-${++logoSeq}`;
  const defs = document.createElementNS(SVG_NS, 'defs');
  const gradient = document.createElementNS(SVG_NS, 'linearGradient');
  gradient.setAttribute('id', gradientId);
  gradient.setAttribute('x1', '0');
  gradient.setAttribute('y1', '0');
  gradient.setAttribute('x2', '0');
  gradient.setAttribute('y2', '1');

  // Measured stops, top to bottom.
  for (const [offset, colour] of [
    ['0%', '#1c65e4'],
    ['7%', '#0052e1'],
    ['19%', '#e7edf7'],
    ['31%', '#6695f6'],
    ['44%', '#3c56f1'],
    ['56%', '#0d33ec'],
    ['82%', '#0e33ec'],
    ['94%', '#0051e6'],
    ['100%', '#004de8'],
  ] as const) {
    const stop = document.createElementNS(SVG_NS, 'stop');
    stop.setAttribute('offset', offset);
    stop.setAttribute('stop-color', colour);
    gradient.append(stop);
  }
  defs.append(gradient);

  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('fill', `url(#${gradientId})`);
  path.setAttribute(
    'd',
    'M788.1 340.9c-5.8 4.5-108.2 62.2-108.2 190.5 0 148.4 130.3 200.9 134.2 202.2-.6 3.2-20.7 ' +
      '71.9-68.7 141.9-42.8 61.6-87.5 123.1-155.5 123.1s-85.5-39.5-164-39.5c-76.5 0-103.7 40.8-165.9 ' +
      '40.8s-105.6-57-155.5-127C46.7 790.7 0 663 0 541.8c0-194.4 126.4-297.5 250.8-297.5 66.1 0 121.2 ' +
      '43.4 162.7 43.4 39.5 0 101.1-46 176.3-46 28.5 0 130.9 2.6 198.3 99.2zm-234-181.5c31.1-36.9 ' +
      '53.1-88.1 53.1-139.3 0-7.1-.6-14.3-1.9-20.1-50.6 1.9-110.8 33.7-147.1 75.8-28.5 32.4-55.1 ' +
      '83.6-55.1 135.5 0 7.8 1.3 15.6 1.9 18.1 3.2.6 8.4 1.3 13.6 1.3 45.4 0 102.5-30.4 135.5-71.3z',
  );

  svg.append(defs, path);
  return svg;
}

export function createMenuBar(opts: MenuBarOptions): MenuBar {
  const el = document.createElement('div');
  el.className = 'menubar';
  el.setAttribute('role', 'menubar');

  const apple = document.createElement('button');
  apple.className = 'menubar__apple';
  apple.setAttribute('aria-label', 'Apple menu');
  apple.setAttribute('aria-haspopup', 'true');
  apple.append(appleLogo());

  const app = document.createElement('span');
  app.className = 'menubar__app';
  app.textContent = 'Finder';

  const clock = document.createElement('span');
  clock.className = 'menubar__clock';

  const titles = document.createElement('span');
  titles.className = 'menubar__titles';

  el.append(apple, app, titles, clock);

  /**
   * Once a menu is open, sliding across the bar switches menus without another
   * click - the behaviour that makes a real menu bar feel right.
   */
  function attach(button: HTMLElement, items: () => MenuItem[]): void {
    const show = () => {
      const rect = button.getBoundingClientRect();
      openMenu({ x: rect.left, y: MENU_BAR_HEIGHT, items: items(), owner: button });
    };

    button.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (button.hasAttribute('data-menu-open')) {
        closeMenu();
        return;
      }
      show();
    });

    button.addEventListener('pointerenter', () => {
      if (isMenuOpen() && !button.hasAttribute('data-menu-open')) show();
    });
  }

  attach(apple, opts.appleItems);

  function renderTitles(): void {
    titles.replaceChildren();
    for (const menu of opts.appMenus()) {
      const button = document.createElement('span');
      button.className = 'menubar__item';
      button.setAttribute('role', 'menuitem');
      button.setAttribute('aria-haspopup', 'true');
      button.tabIndex = 0;
      button.textContent = menu.title;
      // Asked for again on opening: ticks and labels change without the app changing.
      attach(button, () => opts.appMenus().find((m) => m.title === menu.title)?.items ?? []);
      titles.append(button);
    }
  }
  renderTitles();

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
    setActiveApp(name) {
      app.textContent = name;
      // Menu contents depend on the focused app, so rebuild the titles with it.
      renderTitles();
    },
    destroy() {
      clearInterval(timer);
      offPrefs();
      closeMenu();
    },
  };
}
