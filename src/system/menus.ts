import type { MenuDefinition, MenuItem } from './Menu';
import type { PrefsStore } from './prefs';
import type { ManagedWindow, WindowManager } from './WindowManager';
import { canFullscreen, isFullscreen, setFullscreen } from './fullscreen';

/**
 * What the menus hold.
 *
 * The Apple menu, the app menu and Window follow the real 10.0 word for word. What the
 * original offered and a page cannot do stays in its place, greyed out.
 */

export interface MenuContext {
  prefs: PrefsStore;
  wm: WindowManager;
  openApp(appId: string, what?: string): void;
  /** Always a new window, where `openApp` brings the one that is open forward. */
  newWindow(appId: string): void;
  /** The app in front: the Finder when no window is. */
  activeApp(): { id: string; name: string };
  /** Menus the app in front supplies itself. */
  ownMenus(): MenuDefinition[] | null;
  recentApps(): { id: string; name: string }[];
  clearRecents(): void;
  aboutThisMac(): void;
  about(appId: string): void;
  finderPreferences(): void;
  forceQuit(): void;
  sleep(): void;
  leave(how: 'Restart' | 'Shut Down' | 'Log Out'): void;
}

const item = (label: string, action?: () => void, rest: Partial<Extract<MenuItem, { kind: 'item' }>> = {}): MenuItem => ({
  kind: 'item',
  label,
  ...(action ? { action } : { enabled: false }),
  ...rest,
});
const line: MenuItem = { kind: 'separator' };

export function appleMenu(ctx: MenuContext): MenuItem[] {
  const p = ctx.prefs.get();
  const recents = ctx.recentApps();

  return [
    item('About This Mac', () => ctx.aboutThisMac()),
    item('Get Mac OS X Software…', () => ctx.openApp('safari')),
    line,
    item('System Preferences…', () => ctx.openApp('sysprefs')),
    {
      kind: 'submenu',
      label: 'Dock',
      items: [
        item(`Turn Magnification ${p.dockMagnification ? 'Off' : 'On'}`, () =>
          ctx.prefs.set({ dockMagnification: !p.dockMagnification })),
        item(`Turn Hiding ${p.dockHiding ? 'Off' : 'On'}`, () => ctx.prefs.set({ dockHiding: !p.dockHiding }), {
          shortcut: '⌥⌘D',
        }),
        line,
        item('Dock Preferences…', () => ctx.openApp('sysprefs', 'dock')),
      ],
    },
    {
      kind: 'submenu',
      label: 'Location',
      items: [item('Zaragoza, Spain', () => undefined, { checked: true })],
    },
    line,
    {
      kind: 'submenu',
      label: 'Recent Items',
      items: recents.length
        ? [...recents.map((a) => item(a.name, () => ctx.openApp(a.id))), line, item('Clear Menu', () => ctx.clearRecents())]
        : [item('Clear Menu')],
    },
    line,
    item('Force Quit…', () => ctx.forceQuit()),
    line,
    item('Sleep', () => ctx.sleep()),
    item('Restart', () => ctx.leave('Restart')),
    item('Shut Down', () => ctx.leave('Shut Down')),
    line,
    item('Log Out…', () => ctx.leave('Log Out'), { shortcut: '⇧⌘Q' }),
  ];
}

/** Every title after the apple: the app's own, then what it brings, then Window and Help. */
export function menusFor(ctx: MenuContext): MenuDefinition[] {
  return [
    appMenu(ctx),
    ...(ctx.ownMenus() ?? [fileMenu(ctx), editMenu(), viewMenu()]),
    windowMenu(ctx),
    { title: 'Help', items: [helpItem(ctx)] },
  ];
}

function appMenu(ctx: MenuContext): MenuDefinition {
  const { id, name } = ctx.activeApp();
  const finder = id === 'finder';
  const windows = ctx.wm.stack;
  const mine = (w: ManagedWindow) => w.appId === id;
  const others = windows.some((w) => !mine(w) && !w.hidden);

  return {
    title: name,
    isApp: true,
    items: [
      item(finder ? 'About The Finder' : `About ${name}`, () => ctx.about(id)),
      line,
      ...(finder ? [item('Preferences…', () => ctx.finderPreferences()), line, item('Empty Trash…', undefined, { shortcut: '⇧⌘⌫' }), line] : []),
      item(`Hide ${name}`, windows.some(mine) ? () => ctx.wm.setHidden(true, mine) : undefined, { shortcut: '⌘H' }),
      item('Hide Others', others ? () => ctx.wm.setHidden(true, (w) => !mine(w)) : undefined),
      item('Show All', () => ctx.wm.setHidden(false)),
      ...(finder ? [] : [line, item(`Quit ${name}`, () => quit(ctx, id), { shortcut: '⌘Q' })]),
    ],
  };
}

export function quit(ctx: Pick<MenuContext, 'wm'>, appId: string): void {
  for (const w of ctx.wm.stack.filter((x) => x.appId === appId)) ctx.wm.close(w.id);
}

function fileMenu(ctx: MenuContext): MenuDefinition {
  return {
    title: 'File',
    items: [
      item('New', () => ctx.newWindow(ctx.activeApp().id), { shortcut: '⌘N' }),
      item('Open…', undefined, { shortcut: '⌘O' }),
      line,
      closeItem(ctx, 'Close'),
      line,
      item('Print…', undefined, { shortcut: '⌘P' }),
    ],
  };
}

export function closeItem(ctx: Pick<MenuContext, 'wm'>, label = 'Close Window'): MenuItem {
  const focused = ctx.wm.focused;
  return item(label, focused ? () => ctx.wm.close(focused.id) : undefined, { shortcut: '⌘W' });
}

/** Text fields take the keys themselves; from here only what a page is allowed to do. */
export function editMenu(): MenuDefinition {
  const run = (command: string) => (document.queryCommandEnabled?.(command) ? () => void document.execCommand(command) : undefined);
  return {
    title: 'Edit',
    items: [
      item('Undo', run('undo'), { shortcut: '⌘Z' }),
      item('Redo', run('redo'), { shortcut: '⇧⌘Z' }),
      line,
      item('Cut', run('cut'), { shortcut: '⌘X' }),
      item('Copy', run('copy'), { shortcut: '⌘C' }),
      item('Paste', undefined, { shortcut: '⌘V' }),
      item('Clear', run('delete')),
      item('Select All', run('selectAll'), { shortcut: '⌘A' }),
    ],
  };
}

const viewMenu = (): MenuDefinition => ({ title: 'View', items: fullscreenItems().slice(1) });

/** Not a 10.0 command: it hides the browser, which 10.0 had no reason to. */
export function fullscreenItems(): MenuItem[] {
  const on = isFullscreen();
  return [
    line,
    item(on ? 'Exit Full Screen' : 'Enter Full Screen', canFullscreen() ? () => void setFullscreen(!on) : undefined),
  ];
}

function windowMenu(ctx: MenuContext): MenuDefinition {
  const { wm } = ctx;
  const { focused } = wm;
  const { id } = ctx.activeApp();
  const mine = wm.stack.filter((w) => w.appId === id);

  return {
    title: 'Window',
    items: [
      item('Minimize Window', focused ? () => wm.minimize(focused.id) : undefined, { shortcut: '⌘M' }),
      line,
      item('Bring All To Front', mine.length ? () => mine.forEach((w) => wm.focus(w.id)) : undefined),
      ...(mine.length ? [line, ...windowList(ctx, mine)] : []),
    ],
  };
}

function windowList(ctx: MenuContext, windows: ManagedWindow[]): MenuItem[] {
  return windows.map((w) =>
    item(w.title, () => ctx.wm.restore(w.id), { checked: ctx.wm.focused?.id === w.id, diamond: w.minimized }));
}

function helpItem(ctx: MenuContext): MenuItem {
  const { id, name } = ctx.activeApp();
  return item(id === 'finder' ? 'Mac Help' : `${name} Help`, () => ctx.openApp('resume'), { shortcut: '⌘?' });
}

/** Control-click on the desktop. */
export function desktopContextMenu(ctx: MenuContext): MenuItem[] {
  return [item('Help', () => ctx.openApp('resume')), line, item('New Folder')];
}

/** What a Dock icon offers when it is held, or control-clicked. */
export function dockMenu(ctx: MenuContext, appId: string, isRunning: boolean): MenuItem[] {
  const windows = ctx.wm.stack.filter((w) => w.appId === appId);
  const show = item('Show In Finder', () => ctx.openApp('finder', 'applications'));

  if (appId === 'trash') return [item('Open', () => ctx.openApp('finder', 'trash'))];
  if (!isRunning) return [show];
  return [
    ...(windows.length ? [...windowList(ctx, windows), line] : []),
    ...(appId === 'finder' ? [item('New Finder Window', () => ctx.newWindow('finder'))] : [show, item('Quit', () => quit(ctx, appId))]),
  ];
}
