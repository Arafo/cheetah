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

const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * Drawn rather than typed. The Apple logo lives at U+F8FF, a private-use codepoint
 * that only resolves on Apple platforms — everywhere else it renders as a blank box.
 */
function appleLogo(): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 814 1000');
  svg.setAttribute('width', '13');
  svg.setAttribute('height', '16');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');

  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('fill', 'currentColor');
  path.setAttribute(
    'd',
    'M788.1 340.9c-5.8 4.5-108.2 62.2-108.2 190.5 0 148.4 130.3 200.9 134.2 202.2-.6 3.2-20.7 ' +
      '71.9-68.7 141.9-42.8 61.6-87.5 123.1-155.5 123.1s-85.5-39.5-164-39.5c-76.5 0-103.7 40.8-165.9 ' +
      '40.8s-105.6-57-155.5-127C46.7 790.7 0 663 0 541.8c0-194.4 126.4-297.5 250.8-297.5 66.1 0 121.2 ' +
      '43.4 162.7 43.4 39.5 0 101.1-46 176.3-46 28.5 0 130.9 2.6 198.3 99.2zm-234-181.5c31.1-36.9 ' +
      '53.1-88.1 53.1-139.3 0-7.1-.6-14.3-1.9-20.1-50.6 1.9-110.8 33.7-147.1 75.8-28.5 32.4-55.1 ' +
      '83.6-55.1 135.5 0 7.8 1.3 15.6 1.9 18.1 3.2.6 8.4 1.3 13.6 1.3 45.4 0 102.5-30.4 135.5-71.3z',
  );

  svg.append(path);
  return svg;
}

export function createMenuBar(opts: MenuBarOptions): MenuBar {
  const el = document.createElement('div');
  el.className = 'menubar';
  el.setAttribute('role', 'menubar');

  const apple = document.createElement('button');
  apple.className = 'menubar__apple';
  apple.setAttribute('aria-label', 'Apple menu');
  apple.append(appleLogo());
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
