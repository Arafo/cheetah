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

export interface AppManifest {
  id: string;
  name: string;
  icon: string;
  /**
   * Springboard artwork, when the app has any. Apps still know nothing about
   * which shell mounted them - they declare both renditions and each shell takes
   * the one it wants, the same way a bundle carries several icon sizes.
   */
  iconIOS?: string;
  defaultSize: Size;
  minSize: Size;
  resizable: boolean;
  shells: ShellId[];
  inDock: boolean;
  load(): Promise<{ mount(container: HTMLElement, ctx: AppContext): AppInstance }>;
}
