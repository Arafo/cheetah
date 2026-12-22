import { h } from '../ui/aqua';
import { prefersReducedMotion } from './effects';

export type MenuItem =
  | {
      kind: 'item';
      label: string;
      shortcut?: string;
      enabled?: boolean;
      checked?: boolean;
      /** The diamond beside a window that is in the Dock. */
      diamond?: boolean;
      /** A colour before the label, by its name in the style sheet. */
      swatch?: string;
      action?: () => void;
    }
  | { kind: 'separator' }
  | { kind: 'submenu'; label: string; enabled?: boolean; items: MenuItem[] };

export interface MenuDefinition {
  title: string;
  items: MenuItem[];
  /** The app's own menu: its title is bold. */
  isApp?: boolean;
}

export interface OpenMenuOptions {
  /** Viewport coordinates for the menu's top-left corner. */
  x: number;
  y: number;
  items: MenuItem[];
  /** Kept highlighted while the menu is open, and restored on close. */
  owner?: HTMLElement;
  /** Opened by a press that is still down: letting go over an item chooses it. */
  held?: boolean;
  /** Points down at this x, as the menu of a Dock icon does. `y` is then its foot. */
  callout?: number;
  onClose?(): void;
}

export interface OpenMenu {
  el: HTMLElement;
  close(): void;
}

/** A menu is gone once it has faded; measured off 10.0. */
export const MENU_FADE_MS = 180;
/** The blink of a chosen row: how long after the click, and how long it lasts. */
const BLINK_AFTER_MS = 70;
const BLINK_MS = 70;

/** The menu each title last opened. */
const ownerOf = new WeakMap<HTMLElement, OpenMenu>();
let replacing = false;

/** Only one menu may be open at a time, matching the real thing. */
let current: OpenMenu | null = null;

export function closeMenu(): void {
  current?.close();
}

export function isMenuOpen(): boolean {
  return current !== null;
}

/** "⇧⌘Q" is drawn as "⇧⌘" ending at a column where every key letter starts. */
const splitShortcut = (s: string) => /^([⌃⌥⇧⌘]*)(.*)$/u.exec(s)!.slice(1) as [string, string];

function renderItems(items: MenuItem[], dismiss: () => void): HTMLElement {
  const list = h('div', { className: 'menu', attrs: { role: 'menu' } });

  for (const item of items) {
    if (item.kind === 'separator') {
      list.append(h('div', { className: 'menu__sep', attrs: { role: 'separator' } }));
      continue;
    }

    const enabled = item.enabled !== false;

    if (item.kind === 'submenu') {
      const row = h('div', {
        className: 'menu__item menu__item--submenu',
        attrs: { role: 'menuitem', 'aria-haspopup': 'true', 'aria-disabled': String(!enabled), tabindex: '-1' },
      });
      row.append(h('span', { className: 'menu__label', text: item.label }), h('span', { className: 'menu__arrow' }));

      // Submenus render nested and are revealed on hover, so no extra layer to manage.
      if (enabled) {
        const panel = renderItems(item.items, dismiss);
        panel.classList.add('menu--sub');
        row.append(panel);
      }
      list.append(row);
      continue;
    }

    const row = h('div', {
      className: 'menu__item',
      attrs: {
        role: 'menuitem',
        tabindex: '-1',
        'aria-disabled': String(!enabled),
        ...(item.checked ? { 'aria-checked': 'true' } : {}),
        ...(item.diamond ? { 'data-diamond': '' } : {}),
      },
    });
    if (item.swatch) row.append(h('i', { className: 'swatch', attrs: { 'data-colour': item.swatch } }));
    row.append(h('span', { className: 'menu__label', text: item.label }));
    if (item.shortcut) {
      const [mods, key] = splitShortcut(item.shortcut);
      row.append(
        h('span', { className: 'menu__shortcut', text: mods }),
        h('span', { className: 'menu__key', text: key }),
      );
    }

    if (enabled) {
      row.addEventListener('click', (e) => {
        e.stopPropagation();
        if (list.closest('[data-chosen]')) return;
        const done = () => {
          dismiss();
          item.action?.();
        };
        if (typeof row.animate !== 'function' || prefersReducedMotion()) return done();
        // The row goes plain for a moment, comes back, and then the menu fades.
        row.closest('.menu-layer')?.setAttribute('data-chosen', 'true');
        setTimeout(() => (row.dataset.blink = 'true'), BLINK_AFTER_MS);
        setTimeout(() => delete row.dataset.blink, BLINK_AFTER_MS + BLINK_MS);
        setTimeout(done, BLINK_AFTER_MS + BLINK_MS);
      });
    }

    list.append(row);
  }

  return list;
}

export function openMenu(opts: OpenMenuOptions): OpenMenu {
  // Going straight from one menu to another is instant; only the last one fades.
  replacing = true;
  closeMenu();
  replacing = false;

  const layer = h('div', { className: 'menu-layer' });
  const dismiss = () => menu.close();
  const panel = renderItems(opts.items, dismiss);

  panel.style.left = `${opts.x}px`;
  panel.style.top = `${opts.y}px`;
  panel.classList.add('menu--root');
  layer.append(panel);

  opts.owner?.setAttribute('data-menu-open', 'true');

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      dismiss();
    }
  };

  // Pointerdown rather than click: the menu should be gone before whatever was
  // clicked underneath reacts to it.
  //
  // The owner is treated as part of the menu. Without that, pressing an already-open
  // title would dismiss here first, and the title's own handler would then see no
  // open menu and immediately reopen it - so it would never close.
  const onPointerDown = (e: Event) => {
    const target = e.target as Node;
    if (panel.contains(target) || opts.owner?.contains(target)) return;
    dismiss();
  };

  // Press, drag and let go chooses; a plain click on the title leaves the menu open.
  let held = opts.held ?? false;
  let strayed = false;
  const onPointerMove = (e: Event) => {
    if (held && !opts.owner?.contains(e.target as Node)) strayed = true;
  };
  const onPointerUp = (e: Event) => {
    if (!held) return;
    held = false;
    if (!strayed) return;
    const target = e.target as Element;
    const row = target.closest?.<HTMLElement>('.menu__item');
    if (row && panel.contains(row)) row.click();
    else if (!opts.owner?.contains(target)) dismiss();
  };

  const menu: OpenMenu = {
    el: panel,
    close() {
      if (current !== menu) return;
      current = null;
      document.removeEventListener('keydown', onKeyDown, true);
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('pointermove', onPointerMove, true);
      document.removeEventListener('pointerup', onPointerUp, true);
      const gone = () => {
        layer.remove();
        // Unless it was opened again while this one faded.
        if (opts.owner && ownerOf.get(opts.owner) === menu) opts.owner.removeAttribute('data-menu-open');
      };
      layer.dataset.closing = 'true';
      if (typeof panel.animate !== 'function' || prefersReducedMotion() || replacing) gone();
      else {
        panel.animate([{ opacity: 1 }, { opacity: 0 }], { duration: MENU_FADE_MS, fill: 'forwards' })
          .finished.catch(() => undefined).then(gone);
      }
      opts.onClose?.();
    },
  };
  if (opts.owner) ownerOf.set(opts.owner, menu);

  document.body.append(layer);
  document.addEventListener('keydown', onKeyDown, true);
  document.addEventListener('pointerdown', onPointerDown, true);
  document.addEventListener('pointermove', onPointerMove, true);
  document.addEventListener('pointerup', onPointerUp, true);

  const rect = panel.getBoundingClientRect();
  if (opts.callout !== undefined) {
    // Centred over the icon, with the tail where the icon is even at a screen edge.
    const left = Math.round(Math.min(window.innerWidth - rect.width, Math.max(0, opts.callout - rect.width / 2)));
    panel.style.left = `${left}px`;
    panel.style.top = `${opts.y - rect.height}px`;
    panel.classList.add('menu--callout');
    panel.style.setProperty('--tail', `${Math.round(opts.callout - left - 13)}px`);
  } else {
    // Keep the panel on screen when it would run off the right or bottom edge.
    if (rect.width && opts.x + rect.width > window.innerWidth) {
      panel.style.left = `${Math.max(0, window.innerWidth - rect.width)}px`;
    }
    if (rect.height && opts.y + rect.height > window.innerHeight) {
      panel.style.top = `${Math.max(0, window.innerHeight - rect.height)}px`;
    }
  }

  current = menu;
  return menu;
}

/** Convenience for right-click menus. */
export function openContextMenu(event: MouseEvent, items: MenuItem[]): OpenMenu | null {
  if (items.length === 0) return null;
  event.preventDefault();
  return openMenu({ x: event.clientX, y: event.clientY, items });
}
