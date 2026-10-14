import { describe, it, expect, beforeEach, vi } from 'vitest';
import { createDock } from './Dock';
import { createRegistry } from '../apps/registry';
import { WindowManager } from './WindowManager';
import { createPrefs } from './prefs';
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

describe('createDock', () => {
  it('renders one tile per dock app', () => {
    const { dock } = make([app('a'), app('b')]);
    expect(dock.el.querySelectorAll('.dock__tile')).toHaveLength(2);
  });

  it('omits apps flagged out of the dock', () => {
    const { dock } = make([app('a'), app('b', { inDock: false })]);
    expect(dock.el.querySelectorAll('.dock__tile')).toHaveLength(1);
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

  it('reflects the dock position preference', () => {
    const prefs = createPrefs();
    prefs.set({ dockPosition: 'left' });
    const dock = createDock({
      registry: createRegistry([app('a')]),
      wm,
      prefs,
      shell: 'aqua',
      onOpen: vi.fn(),
    });
    expect(dock.el.dataset.position).toBe('left');
  });
});
