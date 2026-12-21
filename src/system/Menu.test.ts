import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { openMenu, closeMenu, isMenuOpen, openContextMenu } from './Menu';
import type { MenuItem } from './Menu';

beforeEach(() => {
  document.body.innerHTML = '';
});

afterEach(() => closeMenu());

const items = (over: MenuItem[] = []): MenuItem[] => [
  { kind: 'item', label: 'About This Mac' },
  { kind: 'separator' },
  { kind: 'item', label: 'Sleep', shortcut: '⌥⌘S' },
  ...over,
];

const open = (extra: MenuItem[] = []) => openMenu({ x: 10, y: 22, items: items(extra) });

describe('openMenu', () => {
  it('renders one row per item', () => {
    open();
    expect(document.querySelectorAll('.menu--root > .menu__item')).toHaveLength(2);
  });

  it('renders separators', () => {
    open();
    expect(document.querySelectorAll('.menu__sep')).toHaveLength(1);
  });

  it('shows keyboard shortcuts', () => {
    open();
    // In two parts, because the letters line up under each other.
    const shortcuts = [...document.querySelectorAll('.menu__shortcut')].map((s) => `${s.textContent}${s.nextElementSibling!.textContent}`);
    expect(shortcuts).toContain('⌥⌘S');
  });

  it('positions itself where asked', () => {
    const menu = open();
    expect(menu.el.style.left).toBe('10px');
    expect(menu.el.style.top).toBe('22px');
  });

  it('exposes itself as a menu to assistive tech', () => {
    const menu = open();
    expect(menu.el.getAttribute('role')).toBe('menu');
    expect(menu.el.querySelector('[role="menuitem"]')).not.toBeNull();
  });

  it('runs an item action and closes', () => {
    const action = vi.fn();
    openMenu({ x: 0, y: 0, items: [{ kind: 'item', label: 'Go', action }] });
    document.querySelector<HTMLElement>('.menu__item')!.click();
    expect(action).toHaveBeenCalled();
    expect(isMenuOpen()).toBe(false);
  });

  it('ignores clicks on a disabled item', () => {
    const action = vi.fn();
    openMenu({ x: 0, y: 0, items: [{ kind: 'item', label: 'Go', enabled: false, action }] });
    document.querySelector<HTMLElement>('.menu__item')!.click();
    expect(action).not.toHaveBeenCalled();
    expect(isMenuOpen()).toBe(true);
  });

  it('marks disabled items for assistive tech', () => {
    openMenu({ x: 0, y: 0, items: [{ kind: 'item', label: 'Go', enabled: false }] });
    expect(document.querySelector('.menu__item')!.getAttribute('aria-disabled')).toBe('true');
  });

  it('ticks a checked item', () => {
    openMenu({ x: 0, y: 0, items: [{ kind: 'item', label: 'Magnification', checked: true }] });
    expect(document.querySelector('.menu__item')!.getAttribute('aria-checked')).toBe('true');
  });

  it('nests a submenu', () => {
    open([{ kind: 'submenu', label: 'Dock', items: [{ kind: 'item', label: 'Turn Hiding On' }] }]);
    const sub = document.querySelector('.menu--sub')!;
    expect(sub).not.toBeNull();
    expect(sub.textContent).toContain('Turn Hiding On');
  });

  it('flags a submenu parent as having a popup', () => {
    open([{ kind: 'submenu', label: 'Dock', items: [{ kind: 'item', label: 'X' }] }]);
    expect(document.querySelector('.menu__item--submenu')!.getAttribute('aria-haspopup')).toBe('true');
  });

  it('runs a submenu item action', () => {
    const action = vi.fn();
    open([{ kind: 'submenu', label: 'Dock', items: [{ kind: 'item', label: 'Hide', action }] }]);
    document.querySelector<HTMLElement>('.menu--sub .menu__item')!.click();
    expect(action).toHaveBeenCalled();
  });

  it('replaces an already-open menu rather than stacking', () => {
    open();
    open();
    expect(document.querySelectorAll('.menu--root')).toHaveLength(1);
  });

  it('closes on Escape', () => {
    open();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(isMenuOpen()).toBe(false);
  });

  it('closes on a pointerdown outside', () => {
    open();
    document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    expect(isMenuOpen()).toBe(false);
  });

  it('stays open on a pointerdown inside', () => {
    const menu = open();
    menu.el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    expect(isMenuOpen()).toBe(true);
  });

  it('marks and unmarks its owner', () => {
    const owner = document.createElement('button');
    document.body.append(owner);
    const menu = openMenu({ x: 0, y: 0, items: items(), owner });
    expect(owner.getAttribute('data-menu-open')).toBe('true');
    menu.close();
    expect(owner.hasAttribute('data-menu-open')).toBe(false);
  });

  it('reports closure through onClose', () => {
    const onClose = vi.fn();
    openMenu({ x: 0, y: 0, items: items(), onClose }).close();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('does not fire onClose twice', () => {
    const onClose = vi.fn();
    const menu = openMenu({ x: 0, y: 0, items: items(), onClose });
    menu.close();
    menu.close();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('leaves no layer behind after closing', () => {
    open();
    closeMenu();
    expect(document.querySelector('.menu-layer')).toBeNull();
  });
});

describe('openContextMenu', () => {
  const rightClick = () =>
    new MouseEvent('contextmenu', { clientX: 40, clientY: 60, bubbles: true, cancelable: true });

  it('opens at the pointer', () => {
    const menu = openContextMenu(rightClick(), items())!;
    expect(menu.el.style.left).toBe('40px');
    expect(menu.el.style.top).toBe('60px');
  });

  it('suppresses the browser menu', () => {
    const event = rightClick();
    openContextMenu(event, items());
    expect(event.defaultPrevented).toBe(true);
  });

  it('does nothing when there is nothing to show', () => {
    const event = rightClick();
    expect(openContextMenu(event, [])).toBeNull();
    expect(event.defaultPrevented).toBe(false);
    expect(isMenuOpen()).toBe(false);
  });
});
