import { h } from '../ui/aqua';

export type MenuItem =
  | {
      kind: 'item';
      label: string;
      shortcut?: string;
      enabled?: boolean;
      checked?: boolean;
      action?: () => void;
    }
  | { kind: 'separator' }
  | { kind: 'submenu'; label: string; items: MenuItem[] };

export interface MenuDefinition {
  title: string;
  items: MenuItem[];
}

export interface OpenMenuOptions {
  /** Viewport coordinates for the menu's top-left corner. */
  x: number;
  y: number;
  items: MenuItem[];
  /** Kept highlighted while the menu is open, and restored on close. */
  owner?: HTMLElement;
  onClose?(): void;
}

export interface OpenMenu {
  el: HTMLElement;
  close(): void;
}

/** Only one menu may be open at a time, matching the real thing. */
let current: OpenMenu | null = null;

export function closeMenu(): void {
  current?.close();
}

export function isMenuOpen(): boolean {
  return current !== null;
}

function renderItems(items: MenuItem[], dismiss: () => void): HTMLElement {
  const list = h('div', { className: 'menu', attrs: { role: 'menu' } });

  for (const item of items) {
    if (item.kind === 'separator') {
      list.append(h('div', { className: 'menu__sep', attrs: { role: 'separator' } }));
      continue;
    }

    if (item.kind === 'submenu') {
      const row = h('div', {
        className: 'menu__item menu__item--submenu',
        attrs: { role: 'menuitem', 'aria-haspopup': 'true', tabindex: '-1' },
      });
      row.append(
        h('span', { className: 'menu__check' }),
        h('span', { className: 'menu__label', text: item.label }),
        h('span', { className: 'menu__arrow', text: '▸' }),
      );

      // Submenus render nested and are revealed on hover, so no extra layer to manage.
      const panel = renderItems(item.items, dismiss);
      panel.classList.add('menu--sub');
      row.append(panel);
      list.append(row);
      continue;
    }

    const enabled = item.enabled !== false;
    const row = h('div', {
      className: 'menu__item',
      attrs: {
        role: 'menuitem',
        tabindex: '-1',
        'aria-disabled': String(!enabled),
        ...(item.checked ? { 'aria-checked': 'true' } : {}),
      },
    });
    row.append(
      h('span', { className: 'menu__check', text: item.checked ? '✓' : '' }),
      h('span', { className: 'menu__label', text: item.label }),
      h('span', { className: 'menu__shortcut', text: item.shortcut ?? '' }),
    );

    if (enabled) {
      row.addEventListener('click', (e) => {
        e.stopPropagation();
        dismiss();
        item.action?.();
      });
    }

    list.append(row);
  }

  return list;
}

export function openMenu(opts: OpenMenuOptions): OpenMenu {
  closeMenu();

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
  // open menu and immediately reopen it — so it would never close.
  const onPointerDown = (e: Event) => {
    const target = e.target as Node;
    if (panel.contains(target) || opts.owner?.contains(target)) return;
    dismiss();
  };

  const menu: OpenMenu = {
    el: panel,
    close() {
      if (current !== menu) return;
      current = null;
      layer.remove();
      opts.owner?.removeAttribute('data-menu-open');
      document.removeEventListener('keydown', onKeyDown, true);
      document.removeEventListener('pointerdown', onPointerDown, true);
      opts.onClose?.();
    },
  };

  document.body.append(layer);
  document.addEventListener('keydown', onKeyDown, true);
  document.addEventListener('pointerdown', onPointerDown, true);

  // Keep the panel on screen when it would run off the right or bottom edge.
  const rect = panel.getBoundingClientRect();
  if (rect.width && opts.x + rect.width > window.innerWidth) {
    panel.style.left = `${Math.max(0, window.innerWidth - rect.width - 4)}px`;
  }
  if (rect.height && opts.y + rect.height > window.innerHeight) {
    panel.style.top = `${Math.max(0, window.innerHeight - rect.height - 4)}px`;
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
