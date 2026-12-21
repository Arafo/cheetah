import type { AppContext, AppInstance } from '../types';
import { h } from '../../ui/aqua';
import { PANES } from './panes';
import type { Pane } from './panes';

/**
 * System Preferences, Mac OS X 10.0.
 *
 * One window that is either the grid of every pane or one of them, and changes its height
 * and its title to suit. The toolbar keeps Show All and four favourites at hand.
 */

const GRID_HEIGHT = 333;
const WIDTH = 595;
const FAVOURITES = ['displays', 'sound', 'network', 'startup'];

export function mount(container: HTMLElement, ctx: AppContext): AppInstance {
  container.classList.add('pref');
  container.style.padding = '0';

  const body = h('div', { className: 'pref__body' });
  const paneIcon = (pane: Pane) => `icons/prefs/${pane.id}.png`;

  function button(className: string, label: string, icon: string, go: () => void): HTMLButtonElement {
    const b = h('button', { className, attrs: { type: 'button', 'aria-label': label } }, [
      h('img', { attrs: { src: icon, alt: '', width: '32', height: '32', draggable: 'false' } }),
      h('span', { text: label }),
    ]);
    b.addEventListener('click', go);
    return b;
  }

  const showAll = button('pref__tool', 'Show All', 'icons/prefs/showall.png', showGrid);
  const favourites = FAVOURITES.map((id) => {
    const pane = PANES.find((p) => p.id === id)!;
    const b = button('pref__tool', pane.name, paneIcon(pane), () => showPane(pane));
    b.dataset.tool = id;
    return b;
  });

  function set(title: string, height: number, tool: string | null, content: HTMLElement[]): void {
    ctx.window?.setTitle(title);
    ctx.window?.setSize({ w: WIDTH, h: height });
    showAll.setAttribute('aria-pressed', String(tool === null));
    for (const b of favourites) b.setAttribute('aria-pressed', String(b.dataset.tool === tool));
    body.replaceChildren(...content);
  }

  function showGrid(): void {
    set('System Preferences', GRID_HEIGHT, null, [
      h('p', { className: 'pref__drag', text: 'Drag your favorite preferences to the toolbar above.' }),
      h('div', { className: 'pref__grid' }, PANES.map((pane) => {
        const b = button('pref__pane', pane.name, paneIcon(pane), () => showPane(pane));
        b.dataset.pane = pane.id;
        return b;
      })),
    ]);
  }

  function showPane(pane: Pane): void {
    set(pane.name, pane.height, pane.id, pane.render(ctx));
  }

  function open(what: string | undefined): boolean {
    const pane = PANES.find((p) => p.id === what);
    if (pane) showPane(pane);
    else showGrid();
    return true;
  }

  container.append(h('div', { className: 'pref__toolbar' }, [showAll, ...favourites]), body);
  open(ctx.what);

  return {
    open,
    menus: () => [
      {
        title: 'Pane',
        items: [
          { kind: 'item', label: 'Show All Preferences', shortcut: '⌘L', action: showGrid },
          { kind: 'separator' },
          ...PANES.map((pane) => ({ kind: 'item' as const, label: pane.name, action: () => showPane(pane) })),
        ],
      },
    ],
    unmount() {
      container.innerHTML = '';
      container.classList.remove('pref');
      container.removeAttribute('style');
    },
  };
}
