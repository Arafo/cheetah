import type { AppContext, AppInstance } from '../types';
import { h } from '../../ui/aqua';
import { openContextMenu } from '../../system/Menu';
import { icons, toolbarIcons, documentIcons } from '../../ui/icons';
import { cv } from '../../content/cv';
import { sortedProjects } from '../../content/projects';

/**
 * Finder, Mac OS X 10.0.
 *
 * Column view is the default because it was the headline addition in 10.0 and the
 * thing people remember. Deliberately no sidebar — that arrived in 10.3 Panther, and
 * putting one here would be the most common way to get this era wrong.
 */

type Kind = 'folder' | 'app' | 'document';

interface Node {
  id: string;
  name: string;
  kind: Kind;
  icon: string;
  appId?: string;
  size?: string;
  children?: Node[];
  detail?: string;
}

function tree(): Node {
  return {
    id: 'computer',
    name: 'Rafa’s Computer',
    kind: 'folder',
    icon: icons.finder,
    children: [
      {
        id: 'applications',
        name: 'Applications',
        kind: 'folder',
        icon: icons.projects,
        children: [
          { id: 'a-about', name: 'About Me', kind: 'app', icon: icons.about, appId: 'about', size: '1.2 MB' },
          { id: 'a-resume', name: 'Résumé', kind: 'app', icon: icons.resume, appId: 'resume', size: '2.4 MB' },
          { id: 'a-projects', name: 'Projects', kind: 'app', icon: icons.projects, appId: 'projects', size: '1.8 MB' },
          { id: 'a-contact', name: 'Contact', kind: 'app', icon: icons.contact, appId: 'contact', size: '900 KB' },
          { id: 'a-preview', name: 'Preview', kind: 'app', icon: icons.preview, appId: 'preview', size: '3.1 MB' },
          { id: 'a-safari', name: 'Safari', kind: 'app', icon: icons.safari, appId: 'safari', size: '4.6 MB' },
          { id: 'a-terminal', name: 'Terminal', kind: 'app', icon: icons.terminal, appId: 'terminal', size: '1.1 MB' },
          { id: 'a-itunes', name: 'iTunes', kind: 'app', icon: icons.itunes, appId: 'itunes', size: '5.2 MB' },
          { id: 'a-chess', name: 'Chess', kind: 'app', icon: icons.chess, appId: 'chess', size: '2.8 MB' },
          { id: 'a-mines', name: 'Minesweeper', kind: 'app', icon: icons.minesweeper, appId: 'minesweeper', size: '640 KB' },
          { id: 'a-doom', name: 'Doom', kind: 'app', icon: icons.doom, appId: 'doom', size: '6.8 MB' },
          { id: 'a-sysprefs', name: 'System Preferences', kind: 'app', icon: icons.sysprefs, appId: 'sysprefs', size: '2.0 MB' },
        ],
      },
      {
        id: 'documents',
        name: 'Documents',
        kind: 'folder',
        icon: icons.projects,
        children: [
          {
            id: 'd-cv',
            name: cv.pdfPath,
            kind: 'document',
            icon: documentIcons.pdf,
            appId: 'preview',
            size: '60 KB',
            detail: 'A PDF résumé, generated at build time from the same data this site renders.',
          },
          {
            id: 'd-about',
            name: 'about.txt',
            kind: 'document',
            icon: documentIcons.text,
            size: '2 KB',
            detail: cv.bio[0] ?? '',
          },
        ],
      },
      {
        id: 'projects',
        name: 'Projects',
        kind: 'folder',
        icon: icons.projects,
        children: sortedProjects().map((p) => ({
          id: `p-${p.id}`,
          name: p.name,
          kind: 'folder' as const,
          icon: icons.projects,
          detail: p.description,
        })),
      },
    ],
  };
}

const ROOT = tree();

export function mount(container: HTMLElement, ctx: AppContext): AppInstance {
  container.style.padding = '0';

  // Path of selected nodes, one per visible column.
  let path: Node[] = [ROOT];
  let view: 'icon' | 'list' | 'column' = 'column';
  const history: Node[][] = [];

  const columns = h('div', { className: 'finder__columns' });
  const statusBar = h('div', { className: 'finder__status' });

  const back = h('button', {
    className: 'finder__tool',
    attrs: { type: 'button', 'aria-label': 'Back', title: 'Back' },
    text: '◀',
  });
  back.addEventListener('click', () => {
    const previous = history.pop();
    if (previous) {
      path = previous;
      paint(false);
    }
  });

  function viewButton(mode: typeof view, glyph: string, label: string): HTMLButtonElement {
    const b = h('button', {
      className: 'finder__view',
      text: glyph,
      attrs: { type: 'button', 'aria-label': label, title: label, 'aria-pressed': 'false' },
    });
    b.dataset.view = mode;
    b.addEventListener('click', () => {
      view = mode;
      paint(false);
    });
    return b;
  }

  const viewSwitch = h('div', { className: 'finder__viewswitch', attrs: { role: 'group', 'aria-label': 'View' } }, [
    viewButton('icon', '▦', 'Icon view'),
    viewButton('list', '▤', 'List view'),
    viewButton('column', '▥', 'Column view'),
  ]);

  function shortcut(node: Node, label: string, glyph: string): HTMLButtonElement {
    const b = h('button', { className: 'finder__place', attrs: { type: 'button' } });
    b.append(
      h('img', { attrs: { src: glyph, alt: '' } }),
      h('span', { text: label }),
    );
    b.addEventListener('click', () => {
      history.push([...path]);
      path = node === ROOT ? [ROOT] : [ROOT, node];
      paint(false);
    });
    return b;
  }

  const toolbar = h('div', { className: 'finder__toolbar' }, [
    h('div', { className: 'finder__toolitem' }, [back, h('span', { text: 'Back' })]),
    h('div', { className: 'finder__toolitem' }, [viewSwitch, h('span', { text: 'View' })]),
    h('div', { className: 'finder__places' }, [
      shortcut(ROOT, 'Computer', toolbarIcons.computer),
      shortcut(ROOT, 'Home', toolbarIcons.home),
      shortcut(ROOT.children![2]!, 'Favorites', toolbarIcons.favorites),
      shortcut(ROOT.children![0]!, 'Applications', toolbarIcons.applications),
    ]),
  ]);

  function open(node: Node): void {
    if (node.appId) ctx.openApp(node.appId);
  }

  function select(depth: number, node: Node): void {
    history.push([...path]);
    path = [...path.slice(0, depth + 1), node];
    paint(false);
  }

  function columnFor(parent: Node, depth: number): HTMLElement {
    const selected = path[depth + 1];
    const rows = (parent.children ?? []).map((child) => {
      const row = h('button', {
        className: 'finder__row',
        attrs: {
          type: 'button',
          'aria-selected': String(selected?.id === child.id),
          role: 'option',
        },
      });
      row.dataset.nodeId = child.id;
      row.append(
        h('img', { attrs: { src: child.icon, alt: '' } }),
        h('span', { className: 'finder__name', text: child.name }),
      );
      // A chevron marks a folder you can drill into — only folders get one.
      if (child.children) {
        row.append(h('span', { className: 'finder__chevron', text: '▶' }));
      }
      row.addEventListener('click', () => select(depth, child));
      row.addEventListener('dblclick', () => open(child));
      row.addEventListener('contextmenu', (e) => {
        select(depth, child);
        openContextMenu(e, [
          { kind: 'item', label: 'Open', enabled: Boolean(child.appId), action: () => open(child) },
          { kind: 'separator' },
          { kind: 'item', label: 'Get Info', enabled: false },
          { kind: 'item', label: 'Duplicate', enabled: false },
          { kind: 'item', label: 'Move to Trash', enabled: false },
        ]);
      });
      row.addEventListener('keydown', (e: KeyboardEvent) => {
        if (e.key === 'Enter') open(child);
      });
      return row;
    });

    return h('div', { className: 'finder__column', attrs: { role: 'listbox' } }, rows);
  }

  /** The rightmost column becomes a preview pane when the selection is a leaf. */
  function previewPane(node: Node): HTMLElement {
    return h('div', { className: 'finder__preview' }, [
      h('img', { attrs: { src: node.icon, alt: '' }, className: 'finder__preview-icon' }),
      h('div', { className: 'finder__preview-name', text: node.name }),
      h('div', {
        className: 'finder__preview-kind',
        text: node.kind === 'app' ? 'Application' : node.kind === 'folder' ? 'Folder' : 'Document',
      }),
      node.size ? h('div', { className: 'finder__preview-kind', text: node.size }) : null,
      node.detail ? h('p', { className: 'finder__preview-detail', text: node.detail }) : null,
      node.appId
        ? (() => {
            const b = h('button', { className: 'btn-aqua', text: 'Open', attrs: { type: 'button' } });
            b.addEventListener('click', () => open(node));
            return b;
          })()
        : null,
    ]);
  }

  function paintIcons(parent: Node): HTMLElement {
    return h(
      'div',
      { className: 'finder__icons' },
      (parent.children ?? []).map((child) => {
        const tile = h('button', { className: 'finder__tile', attrs: { type: 'button' } });
        tile.dataset.nodeId = child.id;
        tile.append(
          h('img', { attrs: { src: child.icon, alt: '' } }),
          h('span', { text: child.name }),
        );
        tile.addEventListener('dblclick', () => (child.children ? select(path.length - 1, child) : open(child)));
        tile.addEventListener('click', () => tile.focus());
        return tile;
      }),
    );
  }

  function paintList(parent: Node): HTMLElement {
    const header = h('div', { className: 'finder__listhead' }, [
      h('span', { text: 'Name' }),
      h('span', { text: 'Size' }),
      h('span', { text: 'Kind' }),
    ]);
    const rows = (parent.children ?? []).map((child) => {
      const row = h('button', { className: 'finder__listrow', attrs: { type: 'button' } });
      row.dataset.nodeId = child.id;
      row.append(
        h('span', { className: 'finder__name' }, [
          h('img', { attrs: { src: child.icon, alt: '' } }),
          h('span', { text: child.name }),
        ]),
        h('span', { text: child.size ?? '--' }),
        h('span', { text: child.kind === 'app' ? 'Application' : child.kind === 'folder' ? 'Folder' : 'Document' }),
      );
      row.addEventListener('dblclick', () => (child.children ? select(path.length - 1, child) : open(child)));
      return row;
    });
    return h('div', { className: 'finder__list' }, [header, ...rows]);
  }

  function paint(record = true): void {
    if (record) history.push([...path]);

    back.disabled = history.length === 0;
    for (const b of viewSwitch.querySelectorAll<HTMLButtonElement>('.finder__view')) {
      b.setAttribute('aria-pressed', String(b.dataset.view === view));
    }

    const current = path[path.length - 1]!;
    columns.dataset.view = view;

    if (view === 'column') {
      const panes: HTMLElement[] = [];
      for (let depth = 0; depth < path.length; depth++) {
        const node = path[depth]!;
        if (node.children) panes.push(columnFor(node, depth));
      }
      const leaf = path[path.length - 1]!;
      if (!leaf.children) panes.push(previewPane(leaf));
      columns.replaceChildren(...panes);
      columns.scrollLeft = columns.scrollWidth;
    } else if (view === 'icon') {
      const folder = current.children ? current : path[path.length - 2] ?? ROOT;
      columns.replaceChildren(paintIcons(folder));
    } else {
      const folder = current.children ? current : path[path.length - 2] ?? ROOT;
      columns.replaceChildren(paintList(folder));
    }

    const folder = current.children ? current : path[path.length - 2] ?? ROOT;
    const count = folder.children?.length ?? 0;
    statusBar.textContent = `${count} item${count === 1 ? '' : 's'}, 21.7 GB available`;
  }

  container.append(h('div', { className: 'finder' }, [toolbar, columns, statusBar]));
  paint(false);

  return {
    unmount() {
      container.innerHTML = '';
      container.removeAttribute('style');
    },
  };
}
