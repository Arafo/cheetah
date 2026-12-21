import type { AppContext, AppInstance } from '../types';
import { aquaButton, h } from '../../ui/aqua';
import { openContextMenu } from '../../system/Menu';
import { smallIcon, toolbarIcons } from '../../ui/icons';
import { KINDS, PLACES, placeAt } from './disk';
import type { Item } from './disk';
import { finderMenus } from './menus';
import type { View } from './menus';

/**
 * Finder, Mac OS X 10.0.
 *
 * One window that browses: a folder opened in it takes the place of the one before, and
 * Back returns. Deliberately no sidebar - that arrived in 10.3 Panther, and putting one
 * here would be the most common way to get this era wrong.
 */

type SortKey = 'name' | 'modified' | 'size' | 'kind';

/** A column of the browser is about this wide; as many as fit share the window. */
const COLUMN_WIDTH = 271;

const bytes = (size?: string) => {
  const [n = '0', unit = ''] = (size ?? '').split(' ');
  return Number(n) * ({ KB: 1e3, MB: 1e6, GB: 1e9 }[unit] ?? 0);
};

export function mount(container: HTMLElement, ctx: AppContext): AppInstance {
  container.classList.add('finder');
  container.style.padding = '0';

  let view: View = 'icon';
  /** The way down from the top: the last is the folder shown. */
  let path: Item[] = PLACES[ctx.what ?? 'computer'] ?? PLACES['computer']!;
  let selected = new Set<string>();
  let sort: { key: SortKey; down: boolean } = { key: 'name', down: false };
  const opened = new Set<string>();
  const history: Item[][] = [];
  let status = false;

  const folder = () => path.at(-1)!;
  const chosen = () => all(folder()).find((i) => selected.has(i.id));
  const all = (i: Item): Item[] => (i.children ?? []).flatMap((c) => [c, ...all(c)]);

  function goTo(next: Item[], remember = true): void {
    if (remember) history.push(path);
    path = next;
    selected = new Set();
    paint();
  }

  function open(item: Item | undefined): void {
    if (!item) return;
    if (item.children) goTo([...path, ...between(folder(), item)]);
    else if (item.appId) ctx.openApp(item.appId);
    else if (item.id.startsWith('p-')) ctx.openApp('projects', item.id.slice(2));
  }

  /** From just below `from` down to `to`: a list can open folders several levels in. */
  function between(from: Item, to: Item): Item[] {
    for (const c of from.children ?? []) {
      if (c === to) return [c];
      const rest = between(c, to);
      if (rest.length) return [c, ...rest];
    }
    return [];
  }

  /* ----------------------------------------------------------------- toolbar */

  const back = h('button', { className: 'finder__back', attrs: { type: 'button', 'aria-label': 'Back' } });
  back.addEventListener('click', () => {
    const last = history.pop();
    if (last) goTo(last, false);
  });

  const views = h('div', { className: 'finder__views', attrs: { role: 'group', 'aria-label': 'View' } },
    (['icon', 'list', 'column'] as const).map((mode) => {
      const label = { icon: 'Icon view', list: 'List view', column: 'Column view' }[mode];
      const b = h('button', { className: 'finder__view', attrs: { type: 'button', 'aria-label': label } });
      b.dataset.view = mode;
      b.addEventListener('click', () => setView(mode));
      return b;
    }));

  function place(label: string, what: string, icon: string): HTMLElement {
    const b = h('button', { className: 'finder__place', attrs: { type: 'button' } }, [
      h('img', { attrs: { src: icon, alt: '', width: '32', height: '32' } }),
      h('span', { text: label }),
    ]);
    b.dataset.place = what;
    b.addEventListener('click', () => goTo(PLACES[what]!));
    return b;
  }

  const toolbar = h('div', { className: 'finder__toolbar toolbar' }, [
    back, h('span', { className: 'finder__toollabel finder__toollabel--back', text: 'Back' }),
    views, h('span', { className: 'finder__toollabel finder__toollabel--view', text: 'View' }),
    h('i', { className: 'finder__divider' }),
    h('div', { className: 'finder__places' }, [
      place('Computer', 'computer', toolbarIcons.computer),
      place('Home', 'home', toolbarIcons.home),
      place('Favorites', 'favorites', toolbarIcons.favorites),
      place('Applications', 'applications', toolbarIcons.applications),
    ]),
  ]);

  const statusBar = h('div', { className: 'finder__status statusbar' });
  const body = h('div', { className: 'finder__body' });

  /* ------------------------------------------------------------------- items */

  function setView(next: View): void {
    view = next;
    paint();
  }

  /** What every item does in icon and list view. */
  function live(el: HTMLElement, item: Item): HTMLElement {
    el.dataset.itemId = item.id;
    el.setAttribute('aria-selected', String(selected.has(item.id)));
    el.addEventListener('click', (e) => {
      if (!e.shiftKey && !e.metaKey) selected.clear();
      if (e.metaKey && selected.has(item.id)) selected.delete(item.id);
      else selected.add(item.id);
      mark();
    });
    el.addEventListener('dblclick', () => open(item));
    el.addEventListener('contextmenu', (e) => menuOn(e, item));
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') open(item);
    });
    return el;
  }

  /** Selecting must not rebuild the row that is about to get the second click. */
  function mark(): void {
    for (const el of body.querySelectorAll<HTMLElement>('[data-item-id]')) {
      el.setAttribute('aria-selected', String(selected.has(el.dataset.itemId!)));
    }
  }

  function menuOn(e: MouseEvent, item: Item): void {
    if (!selected.has(item.id)) {
      selected = new Set([item.id]);
      mark();
    }
    openContextMenu(e, [
      { kind: 'item', label: 'Help', action: () => ctx.openApp('resume') },
      { kind: 'separator' },
      { kind: 'item', label: 'Open', enabled: Boolean(item.appId || item.children || item.id.startsWith('p-')), action: () => open(item) },
      { kind: 'item', label: 'Show Info', enabled: false },
      { kind: 'separator' },
      { kind: 'item', label: 'Duplicate', enabled: false },
      { kind: 'item', label: 'Make Alias', enabled: false },
      { kind: 'item', label: 'Move To Trash', enabled: false },
    ]);
  }

  function paintIcons(): HTMLElement {
    // The top of the disk is shown large, folders at half that.
    const large = folder().id === 'computer';
    const grid = h('div', { className: 'finder__icons' }, (folder().children ?? []).map((item) =>
      live(h('button', { className: 'finder__icon', attrs: { type: 'button' } }, [
        h('img', { attrs: { src: item.icon, alt: '', draggable: 'false' } }),
        h('span', { text: item.name }),
      ]), item)));
    grid.dataset.size = large ? '64' : '32';
    grid.addEventListener('pointerdown', (e) => {
      if (e.target !== grid) return;
      selected.clear();
      mark();
    });
    return grid;
  }

  const COLUMNS: { key: SortKey; label: string }[] = [
    { key: 'name', label: 'Name' },
    { key: 'modified', label: 'Date Modified' },
    { key: 'size', label: 'Size' },
    { key: 'kind', label: 'Kind' },
  ];

  function sorted(items: Item[]): Item[] {
    const by: Record<SortKey, (a: Item, b: Item) => number> = {
      name: (a, b) => a.name.localeCompare(b.name),
      modified: (a, b) => (Date.parse(a.modified) || 0) - (Date.parse(b.modified) || 0),
      size: (a, b) => bytes(a.size) - bytes(b.size),
      kind: (a, b) => KINDS[a.kind].localeCompare(KINDS[b.kind]),
    };
    const list = [...items].sort((a, b) => by[sort.key](a, b) || by.name(a, b));
    return sort.down ? list.reverse() : list;
  }

  function paintList(): HTMLElement {
    const head = h('div', { className: 'finder__listhead' }, COLUMNS.map(({ key, label }) => {
      const on = sort.key === key;
      const b = h('button', { className: `finder__col finder__col--${key}`, text: label, attrs: { type: 'button', 'aria-pressed': String(on) } });
      if (on) b.dataset.down = String(sort.down);
      b.addEventListener('click', () => {
        sort = { key, down: on ? !sort.down : false };
        paint();
      });
      return b;
    }));

    const rows: HTMLElement[] = [];
    const add = (items: Item[], depth: number) => {
      for (const item of sorted(items)) {
        const isOpen = opened.has(item.id);
        const arrow = item.children
          ? h('button', { className: 'finder__arrow', attrs: { type: 'button', 'aria-label': isOpen ? 'Close' : 'Open', 'aria-expanded': String(isOpen) } })
          : null;
        arrow?.addEventListener('click', (e) => {
          e.stopPropagation();
          if (isOpen) opened.delete(item.id);
          else opened.add(item.id);
          paint();
        });
        rows.push(live(h('div', { className: 'finder__listrow', attrs: { role: 'row', tabindex: '0' } }, [
          h('span', { className: 'finder__col--name', style: { paddingLeft: `${32 + depth * 20}px` } }, [
            arrow,
            h('img', { attrs: { src: smallIcon(item.icon), alt: '', width: '16', height: '16', draggable: 'false' } }),
            h('span', { className: 'finder__name', text: item.name }),
          ]),
          h('span', { className: 'finder__col--modified', text: item.modified }),
          h('span', { className: 'finder__col--size', text: item.size ?? '--' }),
          h('span', { className: 'finder__col--kind', text: KINDS[item.kind] }),
        ]), item));
        if (isOpen && item.children) add(item.children, depth + 1);
      }
    };
    add(folder().children ?? [], 0);
    const list = h('div', { className: 'finder__rows' }, rows);
    list.addEventListener('scroll', () => { head.style.transform = `translateX(${-list.scrollLeft}px)`; });
    return h('div', { className: 'finder__list' }, [head, list]);
  }

  function paintColumns(): HTMLElement {
    // The way down, and what is chosen at the end of it.
    const leaf = chosen();
    const columns: HTMLElement[] = path.map((item, depth) =>
      h('div', { className: 'finder__column', attrs: { role: 'listbox', 'aria-label': item.name } }, sortedByName(item).map((child) => {
        const row = h('button', {
          className: 'finder__row',
          attrs: { type: 'button', role: 'option', 'aria-selected': String(path[depth + 1] === child || (depth === path.length - 1 && leaf === child)) },
        }, [
          h('img', { attrs: { src: smallIcon(child.icon), alt: '', width: '16', height: '16', draggable: 'false' } }),
          h('span', { className: 'finder__name', text: child.name }),
        ]);
        row.dataset.nodeId = child.id;
        const choose = () => {
          const above = path.slice(0, depth + 1);
          path = child.children ? [...above, child] : above;
          selected = new Set(child.children ? [] : [child.id]);
          paint();
        };
        row.addEventListener('click', (e) => {
          // The first click rebuilt the row, so the browser's own dblclick is lost.
          if (e.detail === 2 && !child.children) open(child);
          else choose();
        });
        row.addEventListener('contextmenu', (e) => {
          choose();
          menuOn(e, child);
        });
        row.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' && !child.children) {
            e.preventDefault();
            open(child);
          }
        });
        return row;
      })));
    if (leaf) columns.push(preview(leaf));
    const el = h('div', { className: 'finder__columns' }, columns);
    return el;
  }

  const sortedByName = (item: Item) => [...(item.children ?? [])].sort((a, b) => a.name.localeCompare(b.name));

  /** What the last column says about something that is not a folder. */
  function preview(item: Item): HTMLElement {
    const day = item.modified.split(',')[0];
    const lines = [
      `Kind:  ${KINDS[item.kind]}`,
      item.size && `Size:  ${item.size}`,
      `Created:  ${day}`,
      `Modified:  ${day}`,
    ].filter(Boolean) as string[];
    return h('div', { className: 'finder__column finder__preview' }, [
      h('img', { className: 'finder__previewicon', attrs: { src: item.icon, alt: '', width: '128', height: '128' } }),
      h('div', { className: 'finder__facts' }, [
        ...lines.map((text) => h('div', { text })),
        item.detail ? h('p', { text: item.detail }) : null,
      ]),
    ]);
  }

  /** Columns share the window evenly, as many as are at least their usual width. */
  function fitColumns(): void {
    const width = body.clientWidth;
    if (!width) return;
    body.style.setProperty('--column', `${width / Math.max(1, Math.round(width / COLUMN_WIDTH))}px`);
  }

  function paint(): void {
    back.disabled = history.length === 0;
    for (const b of views.children) b.setAttribute('aria-pressed', String((b as HTMLElement).dataset.view === view));
    body.dataset.view = view;
    body.replaceChildren(view === 'icon' ? paintIcons() : view === 'list' ? paintList() : paintColumns());
    if (view === 'column') {
      fitColumns();
      body.firstElementChild!.scrollLeft = 1e6;
    }
    const count = folder().children?.length ?? 0;
    statusBar.textContent = `${count} item${count === 1 ? '' : 's'}, 21.7 GB available`;
    statusBar.hidden = !status;
    ctx.window?.setTitle(folder().name, smallIcon(folder().icon));
  }

  /* ------------------------------------------------------------ Go To Folder */

  function askFolder(): void {
    container.querySelector('.goto')?.remove();
    const field = h('input', { attrs: { type: 'text', 'aria-label': 'Go to the folder:' } });
    const shut = () => sheet.remove();
    const go = () => {
      const found = placeAt(field.value);
      if (!found) return field.select();
      shut();
      goTo(found);
    };
    const goButton = aquaButton('Go', go, { isDefault: true });
    const sheet = h('div', { className: 'goto', attrs: { role: 'dialog', 'aria-label': 'Go To Folder' } }, [
      h('label', { text: 'Go to the folder:' }),
      field,
      h('div', { className: 'goto__buttons' }, [aquaButton('Cancel', shut), goButton]),
    ]);
    sheet.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') go();
      if (e.key === 'Escape') shut();
      e.stopPropagation();
    });
    container.append(sheet);
    field.focus({ preventScroll: true });
  }

  container.append(toolbar, statusBar, body);
  paint();
  const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(fitColumns);
  observer?.observe(body);

  const frame = () => container.closest<HTMLElement>('.window');

  return {
    open(what) {
      const next = PLACES[what];
      if (!next) return false;
      goTo(next);
      return true;
    },
    menus: () =>
      finderMenus({
        openFolder: (what) => ctx.openApp('finder', what),
        close: ctx.closeSelf,
        window: {
          view,
          toolbar: frame()?.dataset.toolbarHidden !== 'true',
          status,
          canOpen: selected.size > 0,
          canGoUp: path.length > 1,
          setView,
          toggleToolbar: () => frame()?.querySelector<HTMLButtonElement>('.window__lozenge')?.click(),
          toggleStatus: () => {
            status = !status;
            paint();
          },
          open: () => open(chosen()),
          selectAll: () => {
            selected = new Set((folder().children ?? []).map((i) => i.id));
            if (view === 'column') paint();
            else mark();
          },
          goTo: askFolder,
        },
      }),
    unmount() {
      observer?.disconnect();
      container.innerHTML = '';
      container.classList.remove('finder');
      container.removeAttribute('style');
    },
  };
}
