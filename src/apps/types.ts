import type { Size } from '../system/geometry';
import type { MenuDefinition } from '../system/Menu';
import type { PrefsStore } from '../system/prefs';
import type { IOSAppContext, StatusBarStyle } from '../shells/iphoneos/types';

export type ShellId = 'aqua' | 'iphoneos';

/**
 * Everything an app is allowed to reach for. Apps never touch the WindowManager,
 * document.body, or each other - so a third shell costs one shell, not N app rewrites.
 */
export interface AppContext {
  /** `what` names something inside the app: a folder, a preference pane. */
  openApp(appId: string, what?: string): void;
  closeSelf(): void;
  prefs: PrefsStore;
  /** The desktop window it is in. The phone has none. */
  window?: AppWindow;
  /** What `openApp` was asked to open, when it was asked for something. */
  what?: string;
}

export interface AppWindow {
  setTitle(title: string, icon?: string): void;
  setSize(size: Size): void;
  /** Slides a message out of the title bar. Resolves with the button pressed. */
  sheet(message: SheetSpec): Promise<string>;
}

export interface SheetSpec {
  text: string;
  /** The smaller line under it. */
  info?: string;
  icon?: string;
  /** Left to right. The last is the default one. */
  buttons: string[];
}

export interface AppInstance {
  unmount(): void;
  onResize?(w: number, h: number): void;
  /** Goes up one level inside the app. False when it is already at its root. */
  back?(): boolean;
  /** Its own menus, between the app menu and Window. Asked for each time one opens. */
  menus?(): MenuDefinition[];
  /** Shows something else in the window that is open already. False to get a new one. */
  open?(what: string): boolean;
}

/**
 * How an app presents itself on the iPhone when the desktop version will not do.
 * `mount` gets the whole screen below the status bar and draws its own nav bar.
 */
export interface IOSRendition {
  /** The name under the icon, where the iPhone called it something else. */
  name?: string;
  statusBar?: StatusBarStyle;
  load?(): Promise<{ mount(container: HTMLElement, ctx: IOSAppContext): AppInstance }>;
}

interface ManifestBase {
  id: string;
  name: string;
  icon: string;
  /**
   * Springboard artwork, when the app has any. Apps still know nothing about
   * which shell mounted them - they declare both renditions and each shell takes
   * the one it wants, the same way a bundle carries several icon sizes.
   */
  iconIOS?: string;
  ios?: IOSRendition;
  shells: ShellId[];
  inDock: boolean;
  /** What the desktop's menu bar calls it, when that is not its name. */
  menuName?: string;
  /** Its desktop window has a toolbar, and so the lozenge that hides it. */
  toolbar?: boolean;
}

/** An app that runs here, in a window or a Springboard view. */
export interface WindowedAppManifest extends ManifestBase {
  defaultSize: Size;
  minSize: Size;
  resizable: boolean;
  load(): Promise<{ mount(container: HTMLElement, ctx: AppContext): AppInstance }>;
}

/**
 * An app that lives somewhere else. Launching it opens `href` in a new tab and
 * nothing more: no window, no Dock indicator, nothing to quit.
 */
export interface LinkAppManifest extends ManifestBase {
  href: string;
}

export type AppManifest = WindowedAppManifest | LinkAppManifest;

export const isLinkApp = (m: AppManifest): m is LinkAppManifest => 'href' in m;

/** Leaves the site without handing the new tab a handle back to this one. */
export function openLink(href: string): void {
  window.open(href, '_blank', 'noopener,noreferrer');
}
