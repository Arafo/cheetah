import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { createMenuBar } from './MenuBar';
import { createPrefs } from './prefs';

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-08-12T09:41:00'));
});

afterEach(() => vi.useRealTimers());

describe('createMenuBar', () => {
  it('shows the active application name in bold position', () => {
    const bar = createMenuBar({ prefs: createPrefs(), onAppleMenu: () => {} });
    bar.setActiveApp('Finder');
    expect(bar.el.querySelector('.menubar__app')!.textContent).toBe('Finder');
  });

  it('renders the clock', () => {
    const bar = createMenuBar({ prefs: createPrefs(), onAppleMenu: () => {} });
    expect(bar.el.querySelector('.menubar__clock')!.textContent).toMatch(/9:41/);
  });

  it('left-aligns the Apple menu by default, matching 10.0', () => {
    const bar = createMenuBar({ prefs: createPrefs(), onAppleMenu: () => {} });
    expect(bar.el.dataset.appleCentered).toBe('false');
  });

  it('centers the Apple logo when the Public Beta preference is on', () => {
    const prefs = createPrefs();
    prefs.set({ centeredAppleMenu: true });
    const bar = createMenuBar({ prefs, onAppleMenu: () => {} });
    expect(bar.el.dataset.appleCentered).toBe('true');
  });

  it('reacts to the preference changing at runtime', () => {
    const prefs = createPrefs();
    const bar = createMenuBar({ prefs, onAppleMenu: () => {} });
    prefs.set({ centeredAppleMenu: true });
    expect(bar.el.dataset.appleCentered).toBe('true');
  });

  it('calls the Apple menu handler on click', () => {
    const onAppleMenu = vi.fn();
    const bar = createMenuBar({ prefs: createPrefs(), onAppleMenu });
    bar.el.querySelector<HTMLButtonElement>('.menubar__apple')!.click();
    expect(onAppleMenu).toHaveBeenCalled();
  });

  it('draws the Apple logo as SVG so it renders off Apple platforms', () => {
    const bar = createMenuBar({ prefs: createPrefs(), onAppleMenu: () => {} });
    const apple = bar.el.querySelector('.menubar__apple')!;
    expect(apple.querySelector('svg')).not.toBeNull();
    expect(apple.textContent).toBe('');
  });

  it('exposes itself as a menubar to assistive tech', () => {
    const bar = createMenuBar({ prefs: createPrefs(), onAppleMenu: () => {} });
    expect(bar.el.getAttribute('role')).toBe('menubar');
  });
});
