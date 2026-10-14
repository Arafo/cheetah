import type { Size } from '../system/geometry';
import type { PrefsStore } from '../system/prefs';

export type ShellId = 'aqua' | 'iphoneos';

/**
 * Everything an app is allowed to reach for. Apps never touch the WindowManager,
 * document.body, or each other - so a third shell costs one shell, not N app rewrites.
 */
export interface AppContext {
  openApp(appId: string): void;
  closeSelf(): void;
  prefs: PrefsStore;
}

export interface AppInstance {
  unmount(): void;
  onResize?(w: number, h: number): void;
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
  shells: ShellId[];
  inDock: boolean;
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
