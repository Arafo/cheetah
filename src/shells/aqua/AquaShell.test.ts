import { describe, it, expect, beforeEach, vi } from 'vitest';
import { createAquaShell } from './AquaShell';
import { createRegistry } from '../../apps/registry';
import { createPrefs } from '../../system/prefs';
import type { AppManifest, LinkAppManifest } from '../../apps/types';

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

const link: LinkAppManifest = {
  id: 'link',
  name: 'Link',
  icon: 'link.png',
  href: 'https://example.com/app',
  shells: ['aqua'],
  inDock: true,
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
  createAquaShell({ root, registry: createRegistry([demo, link]), prefs: createPrefs() });

/** Chooses from the menu that is open. */
const pick = (label: string) =>
  [...document.querySelectorAll<HTMLElement>('.menu__item')].find((i) => i.textContent!.startsWith(label))!.click();
const choose = (menu: string, label: string) => {
  [...root.querySelectorAll('.menubar__item')].find((i) => i.textContent === menu)!
    .dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
  pick(label);
};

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

    // Teardown waits for the close animation, so it lands a microtask later.
    await Promise.resolve();
    await Promise.resolve();

    expect(unmounted).toBe(1);
    expect(root.querySelector('.window')).toBeNull();
  });

  it('opens a link app in a new tab instead of a window', async () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null);
    const shell = boot();
    await shell.openApp('link');
    expect(open).toHaveBeenCalledWith('https://example.com/app', '_blank', 'noopener,noreferrer');
    expect(root.querySelector('.window')).toBeNull();
    open.mockRestore();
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

  it('keeps a minimizing window on screen while the genie plays', async () => {
    const shell = boot();
    await shell.openApp('demo');
    root.querySelector<HTMLButtonElement>('.window__light--min')!.click();

    const win = root.querySelector<HTMLElement>('.window')!;
    expect(win.dataset.minimized).toBe('true');
    // Without this, CSS display:none would cut the animation off instantly.
    expect(win.dataset.animating).toBe('genie');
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

  it('brings a running application forward instead of opening it twice', async () => {
    const shell = boot();
    await shell.openApp('demo');
    root.querySelector<HTMLButtonElement>('.window__light--min')!.click();
    await shell.openApp('demo');
    expect(root.querySelectorAll('.window')).toHaveLength(1);
    expect(root.querySelector<HTMLElement>('.window')!.dataset.minimized).toBe('false');
  });

  it('hides an application, windows and all, and shows it again', async () => {
    const shell = boot();
    await shell.openApp('demo');
    choose('Demo', 'Hide Demo');
    expect(root.querySelector<HTMLElement>('.window')!.dataset.hidden).toBe('true');
    await shell.openApp('demo');
    expect(root.querySelector<HTMLElement>('.window')!.dataset.hidden).toBe('false');
  });

  it('asks before logging out, and Cancel leaves everything as it was', async () => {
    const shell = boot();
    await shell.openApp('demo');
    root.querySelector('.menubar__apple')!.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    pick('Log Out…');
    const dialog = root.querySelector('.dialog')!;
    expect(dialog.textContent).toContain('Are you sure you want to quit all applications and log out now?');
    [...dialog.querySelectorAll('button')].find((b) => b.textContent === 'Cancel')!.click();
    expect(root.querySelector('.dialog')).toBeNull();
    expect(root.querySelectorAll('.window')).toHaveLength(1);
  });
});
