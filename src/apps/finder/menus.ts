import type { MenuDefinition, MenuItem } from '../../system/Menu';
import type { WindowManager } from '../../system/WindowManager';
import { fullscreenItems } from '../../system/menus';

export type View = 'column' | 'icon' | 'list';

/** What a Finder window lets its menus do to it. Without a window there is none. */
export interface FinderWindow {
  view: View;
  toolbar: boolean;
  status: boolean;
  /** Something is selected that can be opened. */
  canOpen: boolean;
  canGoUp: boolean;
  setView(view: View): void;
  toggleToolbar(): void;
  toggleStatus(): void;
  open(): void;
  selectAll(): void;
  goTo(): void;
}

export interface FinderMenuContext {
  openFolder(what: string): void;
  newWindow?(): void;
  close?(): void;
  wm?: WindowManager;
  window?: FinderWindow;
}

const item = (label: string, shortcut?: string, action?: () => void, checked = false): MenuItem => ({
  kind: 'item',
  label,
  ...(shortcut ? { shortcut } : {}),
  ...(action ? { action } : { enabled: false }),
  ...(checked ? { checked } : {}),
});
const line: MenuItem = { kind: 'separator' };

/** File, Edit, View and Go, word for word. What the site has nothing for is greyed out. */
export function finderMenus(ctx: FinderMenuContext): MenuDefinition[] {
  const w = ctx.window;
  const view = (label: string, v: View) => item(label, undefined, w && (() => w.setView(v)), w?.view === v);
  const go = (label: string, shortcut: string, what: string) => item(label, shortcut, () => ctx.openFolder(what));

  return [
    {
      title: 'File',
      items: [
        item('New Finder Window', '⌘N', ctx.newWindow ?? (() => ctx.openFolder('computer'))),
        item('New Folder', '⇧⌘N'),
        item('Open', '⌘O', w?.canOpen ? () => w.open() : undefined),
        item('Close Window', '⌘W', ctx.close),
        line,
        item('Show Info', '⌘I'),
        line,
        item('Duplicate', '⌘D'),
        item('Make Alias', '⌘L'),
        item('Show Original', '⌘R'),
        item('Add To Favorites', '⌘T'),
        line,
        item('Move To Trash', '⌘⌫'),
        item('Eject', '⌘E'),
        line,
        item('Find…', '⌘F'),
      ],
    },
    {
      title: 'Edit',
      items: [
        item('Can’t Undo', '⌘Z'),
        line,
        item('Cut', '⌘X'),
        item('Copy', '⌘C'),
        item('Paste', '⌘V'),
        item('Select All', '⌘A', w && (() => w.selectAll())),
        item('Show Clipboard'),
      ],
    },
    {
      title: 'View',
      items: [
        view('as Columns', 'column'),
        view('as Icons', 'icon'),
        view('as List', 'list'),
        line,
        item('Clean Up'),
        item('Arrange by Name'),
        line,
        item(w && !w.toolbar ? 'Show Toolbar' : 'Hide Toolbar', '⌘B', w && (() => w.toggleToolbar())),
        item('Customize Toolbar…'),
        item(w?.status ? 'Hide Status Bar' : 'Show Status Bar', undefined, w && (() => w.toggleStatus())),
        line,
        item('Show View Options', '⌘J'),
        ...fullscreenItems(),
      ],
    },
    {
      title: 'Go',
      items: [
        go('Computer', '⌥⌘C', 'computer'),
        go('Home', '⌥⌘H', 'home'),
        item('iDisk', '⌥⌘I'),
        { kind: 'submenu', label: 'Favorites', items: [item('Documents', undefined, () => ctx.openFolder('documents')), item('Projects', undefined, () => ctx.openFolder('projects'))] },
        go('Applications', '⌥⌘A', 'applications'),
        line,
        { kind: 'submenu', label: 'Recent Folders', items: [item('Clear Menu')] },
        item('Go To Folder…', '⌘~', w && (() => w.goTo())),
        line,
        item('Connect To Server…', '⌘K'),
      ],
    },
  ];
}
