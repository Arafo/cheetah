import { describe, it, expect, beforeEach, vi } from 'vitest';
import { createIPhoneOSShell } from './IPhoneOSShell';
import { createRegistry } from '../../apps/registry';
import { createPrefs } from '../../system/prefs';
import { coreApps } from '../../apps/manifests';
import { cv } from '../../content/cv';
import { isLinkApp } from '../../apps/types';

let root: HTMLElement;
const title = () => root.querySelector('.ios-navbar__title')!.textContent;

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

  it('mounts an app full screen with its own nav bar', async () => {
    const shell = boot({ unlocked: true });
    await shell.openApp('resume');
    expect(root.querySelector('.ios-appview')).not.toBeNull();
    expect(title()).toBe('Résumé');
    // iPhone OS had no way Home in the nav bar, so a root screen has no back button.
    expect(root.querySelector('.ios-navbar__back')).toBeNull();
  });

  it('draws its content from the same CV as the desktop', async () => {
    const shell = boot({ unlocked: true });
    await shell.openApp('resume');
    const text = root.querySelector('.ios-appview')!.textContent;
    expect(text).toContain(cv.name);
    for (const role of cv.roles) expect(text).toContain(role.title);
  });

  it('returns to the Springboard from the Home button', async () => {
    const shell = boot({ unlocked: true });
    await shell.openApp('resume');
    root.querySelector<HTMLButtonElement>('.ios-home')!.click();
    expect(root.querySelector('.ios-appview')).toBeNull();
  });

  it('goes up a level on browser Back, and Home from the root', async () => {
    const shell = boot({ unlocked: true });
    await shell.openApp('resume');
    root.querySelector<HTMLButtonElement>('button.ios-cell')!.click();
    expect(title()).toBe('About');
    window.dispatchEvent(new PopStateEvent('popstate'));
    expect(title()).toBe('Résumé');
    window.dispatchEvent(new PopStateEvent('popstate'));
    expect(root.querySelector('.ios-appview')).toBeNull();
  });

  it('opens and closes every app without leaving anything behind', async () => {
    const shell = boot({ unlocked: true });
    for (const app of createRegistry(coreApps).forShell('iphoneos').filter((m) => !isLinkApp(m))) {
      await shell.openApp(app.id);
      expect(root.querySelector('.ios-appview')!.childElementCount, app.id).toBeGreaterThan(0);
      shell.goHome();
      expect(root.querySelector('.ios-appview'), app.id).toBeNull();
    }
  });

  it('styles the status bar the way each app asks', async () => {
    const shell = boot({ unlocked: true });
    const style = () => root.querySelector<HTMLElement>('.ios-status')!.dataset.style;
    expect(style()).toBe('black');
    await shell.openApp('sysprefs');
    expect(style()).toBe('default');
    await shell.openApp('photos');
    expect(style()).toBe('translucent');
    shell.goHome();
    expect(style()).toBe('black');
  });

  it('never puts more than four apps in the Dock or sixteen on the page', () => {
    boot({ unlocked: true });
    expect(root.querySelectorAll('.ios-dock .ios-app')).toHaveLength(4);
    expect(root.querySelectorAll('.ios-grid .ios-app').length).toBeLessThanOrEqual(16);
  });

  it('shows one app at a time', async () => {
    const shell = boot({ unlocked: true });
    await shell.openApp('resume');
    await shell.openApp('contact');
    expect(root.querySelectorAll('.ios-appview')).toHaveLength(1);
    expect(title()).toBe('All Contacts');
  });

  it('opens an app when its Springboard icon is tapped', async () => {
    boot({ unlocked: true });
    const icon = root.querySelector<HTMLButtonElement>('.ios-app[data-app-id="contact"]')!;
    icon.click();
    await vi.waitFor(() => expect(root.querySelector('.ios-navbar__title')).not.toBeNull());
    expect(title()).toBe('All Contacts');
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
