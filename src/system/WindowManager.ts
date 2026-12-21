import { cascadePosition, clampToDesktop } from './geometry';
import type { Rect, Size } from './geometry';

export interface ManagedWindow {
  id: string;
  appId: string;
  title: string;
  rect: Rect;
  minSize: Size;
  minimized: boolean;
  /** Its app was hidden from the app menu: gone from the screen, not from the Dock. */
  hidden: boolean;
  /** The 16px picture beside the title of a Finder window. */
  icon?: string;
}

export interface OpenOptions {
  appId: string;
  title: string;
  icon?: string;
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

/** A zoomed window leaves this much around it, and clears the Dock. */
const ZOOM_MARGIN = 4;
const DOCK_HEIGHT = 74;

const isShown = (w: ManagedWindow): boolean => !w.minimized && !w.hidden;
const isUsable = (s: Size): boolean => s.w >= 1 && s.h >= 1;

export class WindowManager {
  private windows = new Map<string, ManagedWindow>();
  private order: string[] = [];
  private subscribers = new Set<() => void>();
  /** Where each zoomed window goes back to. */
  private userRects = new Map<string, Rect>();
  /** True once the desktop itself was clicked: the Finder is in front, no window is. */
  private onDesktop = false;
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
    return this.onDesktop ? null : this.front;
  }

  /** The topmost window on screen, whether or not it has the focus. */
  get front(): ManagedWindow | null {
    for (let i = this.order.length - 1; i >= 0; i--) {
      const w = this.windows.get(this.order[i]!)!;
      if (isShown(w)) return w;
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
      hidden: false,
      ...(o.icon ? { icon: o.icon } : {}),
    });
    this.order.push(id);
    this.onDesktop = false;
    this.emit();
    return id;
  }

  close(id: string): void {
    if (!this.windows.delete(id)) return;
    this.order = this.order.filter((x) => x !== id);
    this.userRects.delete(id);
    this.emit();
  }

  /** Clicking the desktop: every window goes to the background, none is closed. */
  focusDesktop(): void {
    if (this.onDesktop) return;
    this.onDesktop = true;
    this.emit();
  }

  focus(id: string): void {
    const w = this.windows.get(id);
    if (!w || !isShown(w)) return;
    if (this.order.at(-1) === id && !this.onDesktop) return;
    this.onDesktop = false;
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
    w.hidden = false;
    this.onDesktop = false;
    this.order = this.order.filter((x) => x !== id);
    this.order.push(id);
    this.emit();
  }

  /**
   * Sends the focused window to the back, bringing the next one forward -
   * the behaviour of Cmd+` in Aqua. Minimized windows are not candidates.
   */
  cycle(): void {
    const visible = this.order.filter((id) => isShown(this.windows.get(id)!));
    if (visible.length < 2) return;
    const top = visible.at(-1)!;
    this.order = [top, ...this.order.filter((id) => id !== top)];
    this.emit();
  }

  setRect(id: string, rect: Rect): void {
    const w = this.windows.get(id);
    if (!w) return;
    // Resizing a zoomed window by hand makes that the size it was given.
    if (rect.w !== w.rect.w || rect.h !== w.rect.h) this.userRects.delete(id);
    w.rect = clampToDesktop(rect, this.opts.desktop, this.opts.menuBarHeight);
    this.emit();
  }

  /** Hides or shows windows; `match` says which. */
  setHidden(hidden: boolean, match: (w: ManagedWindow) => boolean = () => true): void {
    for (const w of this.windows.values()) if (match(w)) w.hidden = hidden;
    if (!hidden) this.onDesktop = false;
    this.emit();
  }

  /** The green button goes between the size the person chose and the standard one. */
  toggleZoom(id: string): void {
    const w = this.windows.get(id);
    if (!w) return;
    const back = this.userRects.get(id);
    if (back) {
      this.userRects.delete(id);
      this.setRect(id, back);
      return;
    }
    const { desktop, menuBarHeight } = this.opts;
    this.userRects.set(id, { ...w.rect });
    w.rect = {
      x: ZOOM_MARGIN,
      y: menuBarHeight + ZOOM_MARGIN,
      w: Math.max(w.minSize.w, desktop.w - ZOOM_MARGIN * 2),
      h: Math.max(w.minSize.h, desktop.h - menuBarHeight - DOCK_HEIGHT - ZOOM_MARGIN * 2),
    };
    this.emit();
  }

  setTitle(id: string, title: string, icon?: string): void {
    const w = this.windows.get(id);
    if (!w || (w.title === title && w.icon === icon)) return;
    w.title = title;
    if (icon) w.icon = icon;
    else delete w.icon;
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
