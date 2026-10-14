import { describe, it, expect, beforeEach, vi } from 'vitest';
import { createIPhoneOSShell } from './IPhoneOSShell';
import { createRegistry } from '../../apps/registry';
import { createPrefs } from '../../system/prefs';
import { coreApps } from '../../apps/manifests';
import { cv } from '../../content/cv';

let root: HTMLElement;

beforeEach(() => {
  localStorage.clear();
  document.body.innerHTML = '<div id="root"></div>';
  root = document.querySelector('#root')!;
});

const boot = (opts: { unlocked?: boolean } = {}) => {
  const prefs = createPrefs();
  if (opts.unlocked) prefs.set({ hasBooted: true });
  return createIPhoneOSShell({ root, registry: createRegistry(coreApps), prefs });
};

describe('createIPhoneOSShell', () => {
  it('renders the status bar and Springboard', () => {
    boot({ unlocked: true });
    expect(root.querySelector('.ios-status')).not.toBeNull();
    expect(root.querySelector('.ios-springboard')).not.toBeNull();
  });

  it('sends Lap Times to the App Store and stays on the Springboard', async () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null);
    const shell = boot({ unlocked: true });
    await shell.openApp('laptimes');
    expect(open).toHaveBeenCalledWith(
      expect.stringMatching(/^https:\/\/apps\.apple\.com\/.*id6757886837$/),
      '_blank',
      'noopener,noreferrer',
    );
    expect(root.querySelector('.ios-appview')).toBeNull();
    open.mockRestore();
  });

  it('shows the lock screen on a first visit', () => {
    boot();
    expect(root.querySelector('.ios-lock')).not.toBeNull();
  });

  it('skips the lock screen once the visitor has booted before', () => {
    boot({ unlocked: true });
    expect(root.querySelector('.ios-lock')).toBeNull();
  });

  it('dismisses the lock screen and remembers it', () => {
    boot();
    root.querySelector<HTMLButtonElement>('.ios-slider__knob')!.click();
    expect(root.querySelector('.ios-lock')).toBeNull();
    expect(createPrefs().get().hasBooted).toBe(true);
  });

  it('excludes Finder, which has no iPhone OS equivalent', () => {
    boot({ unlocked: true });
    const labels = [...root.querySelectorAll('.ios-app')].map((b) => b.getAttribute('aria-label'));
    expect(labels).not.toContain('Finder');
  });

  it('renders every app registered for this shell', () => {
    boot({ unlocked: true });
    const registry = createRegistry(coreApps);
    expect(root.querySelectorAll('.ios-app')).toHaveLength(registry.forShell('iphoneos').length);
  });

  it('mounts an app full screen with a nav bar', async () => {
    const shell = boot({ unlocked: true });
    await shell.openApp('resume');
    expect(root.querySelector('.ios-appview')).not.toBeNull();
    expect(root.querySelector('.ios-navbar__title')!.textContent).toBe('Résumé');
  });

  it('renders the very same app content the desktop shows', async () => {
    const shell = boot({ unlocked: true });
    await shell.openApp('resume');
    expect(root.querySelector('.ios-appview__body')!.textContent).toContain(cv.name);
  });

  it('returns to the Springboard from Home', async () => {
    const shell = boot({ unlocked: true });
    await shell.openApp('resume');
    root.querySelector<HTMLButtonElement>('.ios-navbar__back')!.click();
    expect(root.querySelector('.ios-appview')).toBeNull();
  });

  it('shows one app at a time', async () => {
    const shell = boot({ unlocked: true });
    await shell.openApp('resume');
    await shell.openApp('contact');
    expect(root.querySelectorAll('.ios-appview')).toHaveLength(1);
    expect(root.querySelector('.ios-navbar__title')!.textContent).toBe('Contact');
  });

  it('opens an app when its Springboard icon is tapped', async () => {
    boot({ unlocked: true });
    const icon = root.querySelector<HTMLButtonElement>('.ios-app[data-app-id="contact"]')!;
    icon.click();
    await Promise.resolve();
    await Promise.resolve();
    expect(root.querySelector('.ios-navbar__title')!.textContent).toBe('Contact');
  });

  it('ignores an unknown app id', async () => {
    const shell = boot({ unlocked: true });
    await expect(shell.openApp('nope')).resolves.toBeUndefined();
    expect(root.querySelector('.ios-appview')).toBeNull();
  });

  it('tears everything down on destroy', async () => {
    const shell = boot({ unlocked: true });
    await shell.openApp('resume');
    shell.destroy();
    expect(root.innerHTML).toBe('');
  });
});
