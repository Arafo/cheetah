import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { createMenuBar } from './MenuBar';
import { createPrefs } from './prefs';
import { closeMenu, isMenuOpen } from './Menu';
import type { MenuDefinition, MenuItem } from './Menu';

const APPLE: MenuItem[] = [
  { kind: 'item', label: 'About This Mac' },
  { kind: 'separator' },
  { kind: 'item', label: 'Sleep' },
];

const APP_MENUS: MenuDefinition[] = [
  { title: 'Finder', isApp: true, items: [{ kind: 'item', label: 'Hide Finder' }] },
  { title: 'File', items: [{ kind: 'item', label: 'Close Window', shortcut: '⌘W' }] },
  { title: 'Edit', items: [{ kind: 'item', label: 'Copy', shortcut: '⌘C' }] },
];

beforeEach(() => {
  localStorage.clear();
  document.body.innerHTML = '';
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-08-12T09:41:00'));
});

afterEach(() => {
  closeMenu();
  vi.useRealTimers();
});

const build = (over: Partial<Parameters<typeof createMenuBar>[0]> = {}) => {
  const bar = createMenuBar({
    prefs: createPrefs(),
    appleItems: () => APPLE,
    appMenus: () => APP_MENUS,
    ...over,
  });
  document.body.append(bar.el);
  return bar;
};

const press = (el: Element) =>
  el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));

describe('createMenuBar', () => {
  it('shows the active application name', () => {
    const bar = build();
    expect(bar.el.querySelector('.menubar__app')!.textContent).toBe('Finder');
  });

  it('renders the clock', () => {
    const bar = build();
    expect(bar.el.querySelector('.menubar__clock')!.textContent).toMatch(/9:41/);
  });

  it('left-aligns the Apple menu by default, matching 10.0', () => {
    expect(build().el.dataset.appleCentered).toBe('false');
  });

  it('centers the Apple logo when the Public Beta preference is on', () => {
    const prefs = createPrefs();
    prefs.set({ centeredAppleMenu: true });
    expect(build({ prefs }).el.dataset.appleCentered).toBe('true');
  });

  it('reacts to the preference changing at runtime', () => {
    const prefs = createPrefs();
    const bar = build({ prefs });
    prefs.set({ centeredAppleMenu: true });
    expect(bar.el.dataset.appleCentered).toBe('true');
  });

  it('shows the date for a while when the clock is clicked', () => {
    const clock = build().el.querySelector<HTMLElement>('.menubar__clock')!;
    clock.click();
    expect(clock.textContent).toBe('Wed 8/12/26');
    vi.advanceTimersByTime(5000);
    expect(clock.textContent).toMatch(/9:41/);
  });

  it('exposes itself as a menubar to assistive tech', () => {
    expect(build().el.getAttribute('role')).toBe('menubar');
  });

  it('renders one title per app menu', () => {
    const bar = build();
    const titles = [...bar.el.querySelectorAll('.menubar__item')].map((t) => t.textContent);
    expect(titles).toEqual(['Finder', 'File', 'Edit']);
  });
});

describe('menu bar dropdowns', () => {
  it('opens the Apple menu on press', () => {
    const bar = build();
    press(bar.el.querySelector('.menubar__apple')!);
    expect(isMenuOpen()).toBe(true);
    expect(document.querySelector('.menu--root')!.textContent).toContain('About This Mac');
  });

  it('marks the open title', () => {
    const bar = build();
    const apple = bar.el.querySelector('.menubar__apple')!;
    press(apple);
    expect(apple.getAttribute('data-menu-open')).toBe('true');
  });

  it('closes when the same title is pressed again', () => {
    const bar = build();
    const apple = bar.el.querySelector('.menubar__apple')!;
    press(apple);
    press(apple);
    expect(isMenuOpen()).toBe(false);
  });

  it('opens an app menu', () => {
    const bar = build();
    press(bar.el.querySelectorAll('.menubar__item')[1]!);
    expect(document.querySelector('.menu--root')!.textContent).toContain('Close Window');
  });

  it('switches menus on hover once one is open', () => {
    const bar = build();
    press(bar.el.querySelector('.menubar__apple')!);
    bar.el.querySelectorAll('.menubar__item')[2]!
      .dispatchEvent(new PointerEvent('pointerenter', { bubbles: true }));
    expect(document.querySelector('.menu--root')!.textContent).toContain('Copy');
  });

  it('does not open on hover when nothing is open yet', () => {
    const bar = build();
    bar.el.querySelectorAll('.menubar__item')[0]!
      .dispatchEvent(new PointerEvent('pointerenter', { bubbles: true }));
    expect(isMenuOpen()).toBe(false);
  });

  it('rebuilds menu contents on each open so state is current', () => {
    let label = 'First';
    const bar = build({ appleItems: () => [{ kind: 'item', label }] });
    const apple = bar.el.querySelector('.menubar__apple')!;

    press(apple);
    expect(document.querySelector('.menu--root')!.textContent).toContain('First');
    press(apple);

    label = 'Second';
    press(apple);
    expect(document.querySelector('.menu--root')!.textContent).toContain('Second');
  });

  it('closes any open menu on destroy', () => {
    const bar = build();
    press(bar.el.querySelector('.menubar__apple')!);
    bar.destroy();
    expect(isMenuOpen()).toBe(false);
  });
});
