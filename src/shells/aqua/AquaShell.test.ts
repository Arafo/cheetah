import { describe, it, expect, beforeEach } from 'vitest';
import { createAquaShell } from './AquaShell';
import { createRegistry } from '../../apps/registry';
import { createPrefs } from '../../system/prefs';
import type { AppManifest } from '../../apps/types';

let mounted = 0;
let unmounted = 0;

const demo: AppManifest = {
  id: 'demo',
  name: 'Demo',
  icon: 'demo.png',
  defaultSize: { w: 400, h: 300 },
  minSize: { w: 200, h: 120 },
  resizable: true,
  shells: ['aqua'],
  inDock: true,
  load: async () => ({
    mount(container: HTMLElement) {
      mounted++;
      container.textContent = 'demo content';
      return { unmount() { unmounted++; } };
    },
  }),
};

let root: HTMLElement;

beforeEach(() => {
  localStorage.clear();
  document.body.innerHTML = '<div id="root"></div>';
  root = document.querySelector('#root')!;
  mounted = 0;
  unmounted = 0;
});

const boot = () =>
  createAquaShell({ root, registry: createRegistry([demo]), prefs: createPrefs() });

describe('createAquaShell', () => {
  it('renders desktop, menu bar and dock', () => {
    boot();
    expect(root.querySelector('.desktop')).not.toBeNull();
    expect(root.querySelector('.menubar')).not.toBeNull();
    expect(root.querySelector('.dock')).not.toBeNull();
  });

  it('opens a window and mounts the app into it', async () => {
    const shell = boot();
    await shell.openApp('demo');
    expect(mounted).toBe(1);
    expect(root.querySelector('.window__body')!.textContent).toBe('demo content');
  });

  it('unmounts the app when its window closes', async () => {
    const shell = boot();
    await shell.openApp('demo');
    root.querySelector<HTMLButtonElement>('.window__light--close')!.click();
    expect(unmounted).toBe(1);
    expect(root.querySelector('.window')).toBeNull();
  });

  it('sets the menu bar to the focused app name', async () => {
    const shell = boot();
    await shell.openApp('demo');
    expect(root.querySelector('.menubar__app')!.textContent).toBe('Demo');
  });

  it('returns the menu bar to Finder when the last window closes', async () => {
    const shell = boot();
    await shell.openApp('demo');
    root.querySelector<HTMLButtonElement>('.window__light--close')!.click();
    expect(root.querySelector('.menubar__app')!.textContent).toBe('Finder');
  });

  it('ignores an unknown app id', async () => {
    const shell = boot();
    await expect(shell.openApp('nope')).resolves.toBeUndefined();
    expect(root.querySelector('.window')).toBeNull();
  });

  it('applies the appearance preference to the document', () => {
    const prefs = createPrefs();
    prefs.set({ appearance: 'graphite' });
    createAquaShell({ root, registry: createRegistry([demo]), prefs });
    expect(document.documentElement.dataset.appearance).toBe('graphite');
  });

  it('opens a second window for a second launch', async () => {
    const shell = boot();
    await shell.openApp('demo');
    await shell.openApp('demo');
    expect(root.querySelectorAll('.window')).toHaveLength(2);
  });
});
