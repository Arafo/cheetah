import { cascadePosition, clampToDesktop } from './geometry';
import type { Rect, Size } from './geometry';

export interface ManagedWindow {
  id: string;
  appId: string;
  title: string;
  rect: Rect;
  minSize: Size;
  minimized: boolean;
}

export interface OpenOptions {
  appId: string;
  title: string;
  size: Size;
  minSize: Size;
}

interface ManagerOptions {
  desktop: Size;
  menuBarHeight: number;
}

/**
 * Clamping is lossy: a window squeezed against a bogus desktop cannot be restored
 * when the real size arrives. Browsers can report a zero-size viewport while the
 * first module script runs, so a degenerate desktop is never trusted.
 */
const FALLBACK_DESKTOP: Size = { w: 1024, h: 768 };

const isUsable = (s: Size): boolean => s.w >= 1 && s.h >= 1;

export class WindowManager {
  private windows = new Map<string, ManagedWindow>();
  private order: string[] = [];
  private subscribers = new Set<() => void>();
  private seq = 0;
  private opened = 0;

  private opts: ManagerOptions;

  constructor(opts: ManagerOptions) {
    this.opts = {
      ...opts,
      desktop: isUsable(opts.desktop) ? opts.desktop : FALLBACK_DESKTOP,
    };
  }

  get stack(): ManagedWindow[] {
    return this.order.map((id) => this.windows.get(id)!);
  }

  get focused(): ManagedWindow | null {
    for (let i = this.order.length - 1; i >= 0; i--) {
      const w = this.windows.get(this.order[i]!)!;
      if (!w.minimized) return w;
    }
    return null;
  }

  get(id: string): ManagedWindow | undefined {
    return this.windows.get(id);
  }

  setDesktop(desktop: Size): void {
    if (!isUsable(desktop)) return;
    this.opts = { ...this.opts, desktop };
    for (const w of this.windows.values()) {
      w.rect = clampToDesktop(w.rect, desktop, this.opts.menuBarHeight);
    }
    this.emit();
  }

  open(o: OpenOptions): string {
    const id = `win-${++this.seq}`;
    const pos = cascadePosition(this.opened++, o.size, this.opts.desktop, this.opts.menuBarHeight);
    const rect = clampToDesktop(
      { ...pos, w: o.size.w, h: o.size.h },
      this.opts.desktop,
      this.opts.menuBarHeight,
    );
    this.windows.set(id, {
      id,
      appId: o.appId,
      title: o.title,
      rect,
      minSize: o.minSize,
      minimized: false,
    });
    this.order.push(id);
    this.emit();
    return id;
  }

  close(id: string): void {
    if (!this.windows.delete(id)) return;
    this.order = this.order.filter((x) => x !== id);
    this.emit();
  }

  focus(id: string): void {
    const w = this.windows.get(id);
    if (!w || w.minimized) return;
    if (this.order.at(-1) === id) return;
    this.order = this.order.filter((x) => x !== id);
    this.order.push(id);
    this.emit();
  }

  minimize(id: string): void {
    const w = this.windows.get(id);
    if (!w || w.minimized) return;
    w.minimized = true;
    this.emit();
  }

  restore(id: string): void {
    const w = this.windows.get(id);
    if (!w) return;
    w.minimized = false;
    this.order = this.order.filter((x) => x !== id);
    this.order.push(id);
    this.emit();
  }

  /**
   * Sends the focused window to the back, bringing the next one forward -
   * the behaviour of Cmd+` in Aqua. Minimized windows are not candidates.
   */
  cycle(): void {
    const visible = this.order.filter((id) => !this.windows.get(id)!.minimized);
    if (visible.length < 2) return;
    const top = visible.at(-1)!;
    this.order = [top, ...this.order.filter((id) => id !== top)];
    this.emit();
  }

  setRect(id: string, rect: Rect): void {
    const w = this.windows.get(id);
    if (!w) return;
    w.rect = clampToDesktop(rect, this.opts.desktop, this.opts.menuBarHeight);
    this.emit();
  }

  setTitle(id: string, title: string): void {
    const w = this.windows.get(id);
    if (!w) return;
    w.title = title;
    this.emit();
  }

  subscribe(fn: () => void): () => void {
    this.subscribers.add(fn);
    return () => {
      this.subscribers.delete(fn);
    };
  }

  private emit(): void {
    for (const fn of this.subscribers) fn();
  }
}
