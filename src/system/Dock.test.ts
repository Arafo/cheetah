import { describe, it, expect, beforeEach, vi } from 'vitest';
import { createDock } from './Dock';
import { createRegistry } from '../apps/registry';
import { WindowManager } from './WindowManager';
import { createPrefs } from './prefs';
import { closeMenu } from './Menu';
import type { AppManifest, WindowedAppManifest } from '../apps/types';

const app = (id: string, over: Partial<WindowedAppManifest> = {}): AppManifest => ({
  id,
  name: id,
  icon: `${id}.png`,
  defaultSize: { w: 400, h: 300 },
  minSize: { w: 200, h: 120 },
  resizable: true,
  shells: ['aqua'],
  inDock: true,
  load: async () => ({ mount: () => ({ unmount() {} }) }),
  ...over,
});

let wm: WindowManager;
beforeEach(() => {
  localStorage.clear();
  wm = new WindowManager({ desktop: { w: 1440, h: 900 }, menuBarHeight: 22 });
});

const make = (apps: AppManifest[], onOpen = vi.fn()) => ({
  onOpen,
  dock: createDock({
    registry: createRegistry(apps),
    wm,
    prefs: createPrefs(),
    shell: 'aqua',
    onOpen,
  }),
});

const names = (el: HTMLElement) =>
  [...el.querySelectorAll('.dock__tile')].map((t) => t.getAttribute('aria-label'));
const win = { appId: 'a', title: 'My window', size: { w: 400, h: 300 }, minSize: { w: 200, h: 120 } };

describe('createDock', () => {
  it('renders one tile per dock app', () => {
    const { dock } = make([app('a'), app('b')]);
    // And the Trash, always last.
    expect(names(dock.el)).toEqual(['a', 'b', 'Trash']);
  });

  it('omits apps flagged out of the dock', () => {
    const { dock } = make([app('a'), app('b', { inDock: false })]);
    expect(names(dock.el)).toEqual(['a', 'Trash']);
  });

  it('calls onOpen with the app id when a tile is clicked', () => {
    const { dock, onOpen } = make([app('resume')]);
    dock.el.querySelector<HTMLButtonElement>('.dock__tile')!.click();
    expect(onOpen).toHaveBeenCalledWith('resume');
  });

  it('shows the running triangle once a window for that app is open', () => {
    const { dock } = make([app('resume')]);
    wm.open({ appId: 'resume', title: 'R', size: { w: 400, h: 300 }, minSize: { w: 200, h: 120 } });
    expect(dock.el.querySelector<HTMLElement>('.dock__tile')!.dataset.running).toBe('true');
  });

  it('clears the running triangle when the last window closes', () => {
    const { dock } = make([app('resume')]);
    const id = wm.open({ appId: 'resume', title: 'R', size: { w: 400, h: 300 }, minSize: { w: 200, h: 120 } });
    wm.close(id);
    expect(dock.el.querySelector<HTMLElement>('.dock__tile')!.dataset.running).toBe('false');
  });

  it('names each tile for assistive tech', () => {
    const { dock } = make([app('resume')]);
    expect(dock.el.querySelector('.dock__tile')!.getAttribute('aria-label')).toBe('resume');
  });

  it('keeps a minimised window between the line and the Trash until it is wanted', () => {
    const { dock } = make([app('a')]);
    const id = wm.open(win);
    wm.minimize(id);
    expect(names(dock.el)).toEqual(['a', 'My window', 'Trash']);

    dock.el.querySelector<HTMLButtonElement>('.dock__tile--window')!.click();
    expect(wm.get(id)!.minimized).toBe(false);
    expect(names(dock.el)).toEqual(['a', 'Trash']);
  });

  it('is as large as the preference says, until it runs out of screen', () => {
    const prefs = createPrefs();
    const width = (n: number) => {
      const dock = createDock({ registry: createRegistry(Array.from({ length: n }, (_, i) => app(`x${i}`))), wm, prefs, shell: 'aqua', onOpen: vi.fn() });
      return parseFloat(dock.el.querySelector<HTMLElement>('.dock__tile')!.style.width);
    };
    prefs.set({ dockSize: 48 });
    expect(width(3)).toBe(48);
    expect(width(60)).toBeLessThan(48);
  });

  it('opens its menu when a tile is held, and does not then open the app', () => {
    vi.useFakeTimers();
    const onOpen = vi.fn();
    const dock = createDock({
      registry: createRegistry([app('a')]), wm, prefs: createPrefs(), shell: 'aqua', onOpen,
      menuFor: () => [{ kind: 'item', label: 'Show In Finder' }],
    });
    document.body.append(dock.el);
    const tile = dock.el.querySelector<HTMLButtonElement>('.dock__tile')!;
    tile.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }));
    vi.advanceTimersByTime(600);
    tile.click();
    expect(document.querySelector('.menu')!.textContent).toContain('Show In Finder');
    expect(onOpen).not.toHaveBeenCalled();
    closeMenu();
    vi.useRealTimers();
  });
});
