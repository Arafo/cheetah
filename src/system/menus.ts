import type { MenuDefinition, MenuItem } from './Menu';
import type { PrefsStore } from './prefs';
import type { WindowManager } from './WindowManager';
import { canFullscreen, isFullscreen, setFullscreen } from './fullscreen';

/**
 * Menu bar contents.
 *
 * The Apple menu follows the real 10.0 layout: About This Mac, the software and
 * preferences items, the Dock and Location submenus, Recent Items, Force Quit, the
 * power items, and Log Out with its shortcut.
 */

export interface MenuContext {
  prefs: PrefsStore;
  wm: WindowManager;
  openApp(appId: string): void;
  activeAppName(): string;
}

export function appleMenu(ctx: MenuContext): MenuItem[] {
  const p = ctx.prefs.get();

  return [
    { kind: 'item', label: 'About This Mac', action: () => ctx.openApp('sysprefs') },
    { kind: 'item', label: 'Get Mac OS X Software…', enabled: false },
    { kind: 'item', label: 'System Preferences…', action: () => ctx.openApp('sysprefs') },
    { kind: 'separator' },
    {
      kind: 'submenu',
      label: 'Dock',
      items: [
        {
          kind: 'item',
          label: p.dockMagnification ? 'Turn Magnification Off' : 'Turn Magnification On',
          action: () => ctx.prefs.set({ dockMagnification: !p.dockMagnification }),
        },
        {
          kind: 'submenu',
          label: 'Position on Screen',
          items: (['bottom', 'left', 'right'] as const).map((pos) => ({
            kind: 'item' as const,
            label: pos[0]!.toUpperCase() + pos.slice(1),
            checked: p.dockPosition === pos,
            action: () => ctx.prefs.set({ dockPosition: pos }),
          })),
        },
        { kind: 'separator' },
        { kind: 'item', label: 'Dock Preferences…', action: () => ctx.openApp('sysprefs') },
      ],
    },
    {
      kind: 'submenu',
      label: 'Location',
      items: [{ kind: 'item', label: 'Zaragoza, Spain', checked: true }],
    },
    { kind: 'separator' },
    {
      kind: 'submenu',
      label: 'Recent Items',
      items: recentItems(ctx),
    },
    { kind: 'separator' },
    { kind: 'item', label: 'Force Quit…', shortcut: '⌥⌘⎋', enabled: false },
    { kind: 'separator' },
    { kind: 'item', label: 'Sleep', enabled: false },
    { kind: 'item', label: 'Restart…', enabled: false },
    { kind: 'item', label: 'Shut Down…', enabled: false },
    { kind: 'separator' },
    { kind: 'item', label: 'Log Out…', shortcut: '⇧⌘Q', enabled: false },
  ];
}

function recentItems(ctx: MenuContext): MenuItem[] {
  const open = ctx.wm.stack;
  if (open.length === 0) return [{ kind: 'item', label: 'No Recent Items', enabled: false }];
  return open
    .slice(-5)
    .reverse()
    .map((w) => ({ kind: 'item' as const, label: w.title, action: () => ctx.wm.restore(w.id) }));
}

/** File/Edit/View/Window/Help, shared by every app unless it overrides them. */
export function defaultAppMenus(ctx: MenuContext, appId: string | null): MenuDefinition[] {
  const focused = ctx.wm.focused;
  const hasWindow = focused !== null;

  return [
    {
      title: 'File',
      items: [
        { kind: 'item', label: 'New Finder Window', shortcut: '⌘N', action: () => ctx.openApp('finder') },
        { kind: 'separator' },
        {
          kind: 'item',
          label: 'Close Window',
          shortcut: '⌘W',
          enabled: hasWindow,
          action: () => focused && ctx.wm.close(focused.id),
        },
      ],
    },
    {
      title: 'Edit',
      items: [
        { kind: 'item', label: 'Undo', shortcut: '⌘Z', enabled: false },
        { kind: 'item', label: 'Redo', shortcut: '⇧⌘Z', enabled: false },
        { kind: 'separator' },
        { kind: 'item', label: 'Cut', shortcut: '⌘X', enabled: false },
        { kind: 'item', label: 'Copy', shortcut: '⌘C', enabled: false },
        { kind: 'item', label: 'Paste', shortcut: '⌘V', enabled: false },
        { kind: 'separator' },
        { kind: 'item', label: 'Select All', shortcut: '⌘A', enabled: false },
      ],
    },
    {
      title: 'View',
      items: [
        {
          kind: 'item',
          label: 'Show Toolbar',
          enabled: hasWindow,
          action: () => toggleToolbar(focused?.id),
        },
        { kind: 'separator' },
        {
          kind: 'submenu',
          label: 'Appearance',
          items: (['blue', 'graphite'] as const).map((a) => ({
            kind: 'item' as const,
            label: a === 'blue' ? 'Blue' : 'Graphite',
            checked: ctx.prefs.get().appearance === a,
            action: () => ctx.prefs.set({ appearance: a }),
          })),
        },
        // Not a 10.0 command: it hides the browser, which 10.0 had no reason to.
        ...fullscreenItem(),
      ],
    },
    {
      title: 'Window',
      items: [
        {
          kind: 'item',
          label: 'Minimize',
          shortcut: '⌘M',
          enabled: hasWindow,
          action: () => focused && ctx.wm.minimize(focused.id),
        },
        {
          kind: 'item',
          label: 'Cycle Through Windows',
          shortcut: '⌘`',
          enabled: ctx.wm.stack.length > 1,
          action: () => ctx.wm.cycle(),
        },
        { kind: 'separator' },
        ...windowList(ctx),
      ],
    },
    {
      title: 'Help',
      items: [
        {
          kind: 'item',
          label: `${appId ? titleCase(appId) : 'Mac OS X'} Help`,
          action: () => ctx.openApp('resume'),
        },
        { kind: 'separator' },
        { kind: 'item', label: 'Open the Terminal', action: () => ctx.openApp('terminal') },
      ],
    },
  ];
}

function fullscreenItem(): MenuItem[] {
  if (!canFullscreen()) return [];
  const on = isFullscreen();
  return [
    { kind: 'separator' },
    {
      kind: 'item',
      label: on ? 'Exit Full Screen' : 'Enter Full Screen',
      action: () => void setFullscreen(!on),
    },
  ];
}

function windowList(ctx: MenuContext): MenuItem[] {
  const open = ctx.wm.stack;
  if (open.length === 0) return [{ kind: 'item', label: 'No Windows Open', enabled: false }];
  return open.map((w) => ({
    kind: 'item' as const,
    label: w.title,
    checked: ctx.wm.focused?.id === w.id,
    action: () => (w.minimized ? ctx.wm.restore(w.id) : ctx.wm.focus(w.id)),
  }));
}

function toggleToolbar(windowId: string | undefined): void {
  if (!windowId) return;
  const el = document.querySelector<HTMLElement>(`[data-window-id="${windowId}"]`);
  if (!el) return;
  el.dataset.toolbarHidden = String(el.dataset.toolbarHidden !== 'true');
}

const titleCase = (s: string) => s[0]!.toUpperCase() + s.slice(1);

/** Right-click menu for the desktop itself. */
export function desktopContextMenu(ctx: MenuContext): MenuItem[] {
  return [
    { kind: 'item', label: 'New Finder Window', action: () => ctx.openApp('finder') },
    { kind: 'separator' },
    {
      kind: 'submenu',
      label: 'Change Desktop Background',
      items: [{ kind: 'item', label: 'Open Desktop Preferences…', action: () => ctx.openApp('sysprefs') }],
    },
    { kind: 'separator' },
    { kind: 'item', label: 'Show Résumé', action: () => ctx.openApp('resume') },
  ];
}

/** Right-click menu for a Dock tile. */
export function dockContextMenu(
  ctx: MenuContext,
  appId: string,
  appName: string,
): MenuItem[] {
  const windows = ctx.wm.stack.filter((w) => w.appId === appId);

  return [
    ...(windows.length > 0
      ? [
          ...windows.map((w) => ({
            kind: 'item' as const,
            label: w.title,
            checked: ctx.wm.focused?.id === w.id,
            action: () => (w.minimized ? ctx.wm.restore(w.id) : ctx.wm.focus(w.id)),
          })),
          { kind: 'separator' as const },
        ]
      : []),
    { kind: 'item', label: windows.length ? 'New Window' : `Open ${appName}`, action: () => ctx.openApp(appId) },
    ...(windows.length > 0
      ? [
          { kind: 'separator' as const },
          {
            kind: 'item' as const,
            label: 'Quit',
            action: () => windows.forEach((w) => ctx.wm.close(w.id)),
          },
        ]
      : []),
  ];
}
