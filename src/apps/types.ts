import type { Size } from '../system/geometry';

export type ShellId = 'aqua' | 'iphoneos';

export interface AppContext {
  openApp(appId: string): void;
  closeSelf(): void;
}

export interface AppInstance {
  unmount(): void;
  onResize?(w: number, h: number): void;
}

export interface AppManifest {
  id: string;
  name: string;
  icon: string;
  defaultSize: Size;
  minSize: Size;
  resizable: boolean;
  shells: ShellId[];
  inDock: boolean;
  load(): Promise<{ mount(container: HTMLElement, ctx: AppContext): AppInstance }>;
}
