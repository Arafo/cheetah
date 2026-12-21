import { describe, it, expect, beforeEach, vi } from 'vitest';
import { mount as mountResume } from './resume/index';
import { mount as mountProjects } from './projects/index';
import { mount as mountContact } from './contact/index';
import { mount as mountPreview } from './preview/index';
import { mount as mountFinder } from './finder/index';
import { mount as mountTerminal } from './terminal/index';
import { mount as mountSysprefs } from './sysprefs/index';
import { mount as mountSafari, frameUrl, resolveInput } from './safari/index';
import { mount as mountItunes } from './itunes/index';
import { mount as mountDoom } from './doom/index';
import { coreApps } from './manifests';
import { createRegistry } from './registry';
import { cv } from '../content/cv';
import { projects } from '../content/projects';
import type { AppContext } from './types';
import { isLinkApp } from './types';
import { createPrefs } from '../system/prefs';

let container: HTMLElement;
let ctx: AppContext;

beforeEach(() => {
  localStorage.clear();
  container = document.createElement('div');
  document.body.replaceChildren(container);
  ctx = { openApp: vi.fn(), closeSelf: vi.fn(), prefs: createPrefs() };
});

describe('Résumé', () => {
  it('renders one block per role', () => {
    mountResume(container, ctx);
    expect(container.querySelectorAll('.cv-role__title')).toHaveLength(
      cv.roles.length + cv.talks.length + cv.education.length + cv.skills.length,
    );
  });

  it('names the current employer', () => {
    mountResume(container, ctx);
    expect(container.textContent).toContain('adidas');
  });

  it('dates every role', () => {
    mountResume(container, ctx);
    // The layout tolerates an undated role - formatDateRange returns '' and the
    // separator goes with it - but the timeline is known now, so none should be.
    for (const role of cv.roles) expect(role.start).toBeTruthy();
    const meta = container.querySelector('.cv-role__meta')!.textContent!;
    expect(meta).toContain('Jan 2024 – Present');
  });

  it('offers the PDF as a download', () => {
    mountResume(container, ctx);
    const link = container.querySelector<HTMLAnchorElement>('a[download]')!;
    expect(link.getAttribute('href')).toBe(cv.pdfPath);
  });

  it('renders every skill group', () => {
    mountResume(container, ctx);
    for (const group of cv.skills) {
      expect(container.textContent).toContain(group.name);
    }
  });
});

describe('Projects', () => {
  it('renders a tile per project', () => {
    mountProjects(container, ctx);
    expect(container.querySelectorAll('.proj-tile')).toHaveLength(projects.length);
  });

  it('selects the featured project first', () => {
    mountProjects(container, ctx);
    expect(container.querySelector('.proj-detail__name')!.textContent).toBe('Lap Times');
  });

  it('shows a project detail when its tile is clicked', () => {
    mountProjects(container, ctx);
    const tiles = container.querySelectorAll<HTMLButtonElement>('.proj-tile');
    tiles[4]!.click();
    expect(container.querySelector('.proj-detail__name')!.textContent).toBe('Card Flip');
  });

  it('marks only the selected tile as pressed', () => {
    mountProjects(container, ctx);
    container.querySelectorAll<HTMLButtonElement>('.proj-tile')[2]!.click();
    const pressed = container.querySelectorAll('.proj-tile[aria-pressed="true"]');
    expect(pressed).toHaveLength(1);
  });

  it('hardens outbound project links', () => {
    mountProjects(container, ctx);
    const a = container.querySelector<HTMLAnchorElement>('.proj-detail a')!;
    expect(a.getAttribute('rel')).toBe('noopener noreferrer');
  });
});

describe('Contact', () => {
  it('assembles the email address at runtime', () => {
    mountContact(container, ctx);
    expect(container.textContent).toContain('rafa.marcen@gmail.com');
  });

  it('links the address as mailto', () => {
    mountContact(container, ctx);
    expect(container.querySelector('a[href^="mailto:"]')).not.toBeNull();
  });

  it('renders every external profile', () => {
    mountContact(container, ctx);
    for (const link of cv.links) {
      expect(container.querySelector(`a[href="${link.href}"]`)).not.toBeNull();
    }
  });

  it('publishes no phone number', () => {
    mountContact(container, ctx);
    expect(container.textContent).not.toMatch(/\+?\d[\d\s]{7,}/);
  });
});

describe('Preview', () => {
  it('embeds the generated PDF', () => {
    mountPreview(container, ctx);
    expect(container.querySelector('object')!.getAttribute('data')).toBe(cv.pdfPath);
  });

  it('offers a download alongside the embed', () => {
    mountPreview(container, ctx);
    expect(container.querySelector('a[download]')).not.toBeNull();
  });

  it('degrades to a readable fallback where PDFs cannot render inline', () => {
    mountPreview(container, ctx);
    const fallback = container.querySelector('object')!;
    expect(fallback.textContent).toContain('cannot display');
    expect(fallback.querySelector('a[download]')).not.toBeNull();
  });
});

describe('Finder', () => {
  const view = (name: string) => container.querySelector<HTMLButtonElement>(`[data-view="${name}"][type="button"]`)!.click();
  const named = (name: string, selector = '.finder__icon') =>
    [...container.querySelectorAll<HTMLElement>(selector)].find((r) => r.textContent?.includes(name))!;
  const twice = (el: HTMLElement) => el.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
  const names = (selector: string) => [...container.querySelectorAll(selector)].map((e) => e.textContent);

  it('opens on the Computer, in icon view, as 10.0 did', () => {
    mountFinder(container, ctx);
    expect(names('.finder__icon')).toEqual(['Macintosh HD', 'Network']);
    expect(container.querySelector('[data-view="icon"][aria-pressed="true"]')).not.toBeNull();
  });

  it('has no sidebar, which did not exist until Panther', () => {
    mountFinder(container, ctx);
    expect(container.querySelector('.finder__sidebar')).toBeNull();
  });

  it('opens a folder in the same window, and goes back', () => {
    mountFinder(container, ctx);
    const back = container.querySelector<HTMLButtonElement>('.finder__back')!;
    expect(back.disabled).toBe(true);
    twice(named('Macintosh HD'));
    twice(named('Applications'));
    expect(named('Terminal')).toBeDefined();
    back.click();
    expect(names('.finder__icon')).toEqual(['Applications', 'Users']);
    back.click();
    expect(back.disabled).toBe(true);
  });

  it('launches an app on double click', () => {
    ctx.what = 'applications';
    mountFinder(container, ctx);
    twice(named('Terminal'));
    expect(ctx.openApp).toHaveBeenCalledWith('terminal');
  });

  it('adds a column for a folder and a preview for anything else', () => {
    ctx.what = 'disk';
    mountFinder(container, ctx);
    view('column');
    const before = container.querySelectorAll('.finder__column').length;
    named('Applications', '.finder__row').click();
    expect(container.querySelectorAll('.finder__column')).toHaveLength(before + 1);
    named('Terminal', '.finder__row').click();
    expect(container.querySelector('.finder__preview')!.textContent).toContain('Application');
  });

  it('sorts the list by the column that is clicked, and the other way on a second click', () => {
    ctx.what = 'applications';
    mountFinder(container, ctx);
    view('list');
    const sizes = () => names('.finder__listrow .finder__col--size');
    container.querySelector<HTMLButtonElement>('button.finder__col--size')!.click();
    const up = sizes();
    expect(up[0]).toMatch(/KB/);
    container.querySelector<HTMLButtonElement>('button.finder__col--size')!.click();
    expect(sizes()).toEqual([...up].reverse());
  });

  it('opens a folder in place in the list with its triangle', () => {
    ctx.what = 'disk';
    mountFinder(container, ctx);
    view('list');
    expect(names('.finder__name')).toEqual(['Applications', 'Users']);
    container.querySelector<HTMLButtonElement>('.finder__listrow:last-child .finder__arrow')!.click();
    expect(names('.finder__name')).toEqual(['Applications', 'Users', 'rafa']);
  });

  it('counts the items in the status bar once it is shown', () => {
    const finder = mountFinder(container, ctx);
    const bar = container.querySelector<HTMLElement>('.finder__status')!;
    expect(bar.hidden).toBe(true);
    const show = finder.menus!().find((m) => m.title === 'View')!.items
      .find((i) => i.kind === 'item' && i.label === 'Show Status Bar');
    if (show?.kind === 'item') show.action!();
    expect(bar.hidden).toBe(false);
    expect(bar.textContent).toMatch(/^2 items/);
  });

  it('goes to a folder that is typed in', () => {
    const finder = mountFinder(container, ctx);
    const go = finder.menus!().find((m) => m.title === 'Go')!.items
      .find((i) => i.kind === 'item' && i.label === 'Go To Folder…');
    if (go?.kind === 'item') go.action!();
    container.querySelector<HTMLInputElement>('.goto input')!.value = '~/Documents';
    [...container.querySelectorAll<HTMLButtonElement>('.goto button')].find((b) => b.textContent === 'Go')!.click();
    expect(names('.finder__icon')).toContain('about.txt');
  });
});

describe('Terminal', () => {
  const type = (value: string) => {
    const input = container.querySelector<HTMLInputElement>('.term__input')!;
    input.value = value;
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  };

  it('prints command output', () => {
    mountTerminal(container, ctx);
    type('whoami');
    expect(container.querySelector('.term__output')!.textContent).toContain('arafo');
  });

  it('echoes the command that was run', () => {
    mountTerminal(container, ctx);
    type('whoami');
    expect(container.querySelector('.term__row--echo')!.textContent).toContain('whoami');
  });

  it('clears the scrollback', () => {
    mountTerminal(container, ctx);
    type('whoami');
    type('clear');
    expect(container.querySelector('.term__output')!.textContent).toBe('');
  });

  it('opens an app through the shell', () => {
    mountTerminal(container, ctx);
    type('open projects');
    expect(ctx.openApp).toHaveBeenCalledWith('projects');
  });

  it('recalls history with the up arrow', () => {
    mountTerminal(container, ctx);
    type('whoami');
    const input = container.querySelector<HTMLInputElement>('.term__input')!;
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
    expect(input.value).toBe('whoami');
  });
});

describe('System Preferences', () => {
  const openPane = (id: string) =>
    container.querySelector<HTMLButtonElement>(`.pref__pane[data-pane="${id}"]`)!.click();
  const field = <E extends HTMLElement>(pref: string) => container.querySelector<E>(`[data-pref="${pref}"]`)!;
  const showAll = () => container.querySelector<HTMLButtonElement>('.pref__tool[aria-label="Show All"]')!;

  it('opens on every pane 10.0 had, in alphabetical order and without categories', () => {
    mountSysprefs(container, ctx);
    const names = [...container.querySelectorAll('.pref__pane')].map((p) => p.textContent!);
    expect(names).toHaveLength(21);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
  });

  it('gives every pane something to show, and comes back with Show All', () => {
    mountSysprefs(container, ctx);
    for (const id of [...container.querySelectorAll<HTMLElement>('.pref__pane')].map((p) => p.dataset.pane!)) {
      openPane(id);
      expect(container.querySelector('.pref__body')!.textContent, id).not.toBe('');
      showAll().click();
      expect(container.querySelectorAll('.pref__pane')).toHaveLength(21);
    }
  });

  it('opens straight on a pane when asked for one', () => {
    ctx.what = 'dock';
    mountSysprefs(container, ctx);
    expect(field('dockSize')).not.toBeNull();
  });

  it('writes the appearance back to preferences', () => {
    mountSysprefs(container, ctx);
    openPane('general');
    const el = field<HTMLSelectElement>('appearance');
    el.value = 'graphite';
    el.dispatchEvent(new Event('change'));
    expect(ctx.prefs.get().appearance).toBe('graphite');
  });

  it('sizes the Dock from its slider', () => {
    mountSysprefs(container, ctx);
    openPane('dock');
    const el = field<HTMLInputElement>('dockSize');
    el.value = '40';
    el.dispatchEvent(new Event('input'));
    expect(ctx.prefs.get().dockSize).toBe(40);
  });

  it('toggles the Public Beta Apple menu', () => {
    mountSysprefs(container, ctx);
    openPane('displays');
    const box = field<HTMLInputElement>('centeredAppleMenu');
    box.checked = true;
    box.dispatchEvent(new Event('change'));
    expect(ctx.prefs.get().centeredAppleMenu).toBe(true);
  });

  it('starts up as iPhone OS from Startup Disk, once Restart is pressed', () => {
    mountSysprefs(container, ctx);
    openPane('startup');
    container.querySelector<HTMLButtonElement>('[data-system="iphoneos"]')!.click();
    expect(ctx.prefs.get().shellOverride).toBe('auto');
    [...container.querySelectorAll('button')].find((b) => b.textContent === 'Restart')!.click();
    expect(ctx.prefs.get().shellOverride).toBe('iphoneos');
  });
});

describe('Safari', () => {
  it('opens on google.com', () => {
    mountSafari(container, ctx);
    expect(container.querySelector<HTMLInputElement>('.safari__address')!.value)
      .toBe('https://www.google.com/');
  });

  it('frames the embeddable Google, not the one that refuses to be framed', () => {
    mountSafari(container, ctx);
    const src = container.querySelector('iframe')!.getAttribute('src')!;
    expect(src).toContain('igu=1');
  });

  it('leaves other hosts untouched', () => {
    expect(frameUrl('https://example.com/a?b=1')).toBe('https://example.com/a?b=1');
  });

  it('treats typed text as a search and a bare host as a URL', () => {
    expect(resolveInput('aqua interface')).toBe(
      'https://www.google.com/search?q=aqua%20interface',
    );
    expect(resolveInput('github.com/arafo')).toBe('https://github.com/arafo');
    expect(resolveInput('https://example.com')).toBe('https://example.com');
  });

  it('navigates where the address bar is pointed', () => {
    mountSafari(container, ctx);
    const address = container.querySelector<HTMLInputElement>('.safari__address')!;
    address.value = 'example.com';
    address.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(address.value).toBe('https://example.com');
    expect(container.querySelector('iframe')!.getAttribute('src')).toBe('https://example.com');
  });

  it('walks its own history back and forward', () => {
    mountSafari(container, ctx);
    const address = container.querySelector<HTMLInputElement>('.safari__address')!;
    const button = (label: string) =>
      container.querySelector<HTMLButtonElement>(`[aria-label="${label}"]`)!;

    expect(button('Back').disabled).toBe(true);
    address.value = 'example.com';
    address.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));

    button('Back').click();
    expect(address.value).toBe('https://www.google.com/');
    button('Forward').click();
    expect(address.value).toBe('https://example.com');
    expect(button('Forward').disabled).toBe(true);
  });

  it('always offers a way out to a real tab, since a refused frame looks like a loaded one', () => {
    mountSafari(container, ctx);
    const out = container.querySelector<HTMLAnchorElement>('.safari__external')!;
    expect(out.getAttribute('href')).toBe('https://www.google.com/');
    expect(out.getAttribute('rel')).toBe('noopener noreferrer');
  });

  it('stops the framed page on unmount', () => {
    const instance = mountSafari(container, ctx);
    const frame = container.querySelector('iframe')!;
    instance.unmount();
    expect(frame.getAttribute('src')).toBe('about:blank');
  });
});

describe('iTunes', () => {
  it('shows the source list, as 1.0 did', () => {
    mountItunes(container, ctx);
    expect(container.querySelectorAll('.itunes__source').length).toBeGreaterThan(2);
    expect(container.textContent).toContain('Library');
  });

  it('renders column headers over the track list', () => {
    mountItunes(container, ctx);
    const head = container.querySelector('.itunes__head')!.textContent!;
    expect(head).toContain('Song Name');
    expect(head).toContain('Artist');
    expect(head).toContain('Album');
  });

  it('reports the library total in the status bar', () => {
    mountItunes(container, ctx);
    expect(container.querySelector('.itunes__statusbar')!.textContent).toMatch(/\d+ songs/);
  });

  it('selects a track on click', () => {
    mountItunes(container, ctx);
    const rows = container.querySelectorAll<HTMLButtonElement>('.itunes__row');
    rows[2]!.click();
    expect(rows[2]!.getAttribute('aria-selected')).toBe('true');
    expect(rows[0]!.getAttribute('aria-selected')).toBe('false');
  });

  it('shows the playing track in the LCD only while playing', () => {
    const instance = mountItunes(container, ctx);
    expect(container.querySelector('.itunes__lcd-title')!.textContent).toBe('iTunes');
    container.querySelector<HTMLButtonElement>('.itunes__transport-btn--play')!.click();
    expect(container.querySelector('.itunes__lcd-title')!.textContent).toContain('Everything');
    instance.unmount();
  });

  it('toggles play and pause', () => {
    const instance = mountItunes(container, ctx);
    const btn = container.querySelector<HTMLButtonElement>('.itunes__transport-btn--play')!;
    expect(btn.getAttribute('aria-label')).toBe('Play');
    btn.click();
    expect(btn.getAttribute('aria-label')).toBe('Pause');
    instance.unmount();
  });

  it('steps to the next track', () => {
    const instance = mountItunes(container, ctx);
    container.querySelector<HTMLButtonElement>('[aria-label="Next"]')!.click();
    const rows = container.querySelectorAll('.itunes__row');
    expect(rows[1]!.getAttribute('aria-selected')).toBe('true');
    instance.unmount();
  });
});

describe('Doom', () => {
  it('renders a canvas at the port\u2019s native 640x400 buffer size', () => {
    mountDoom(container, ctx);
    const canvas = container.querySelector<HTMLCanvasElement>('.doom__canvas')!;
    expect(canvas.width).toBe(640);
    expect(canvas.height).toBe(400);
  });

  it('is focusable so it can receive keyboard input', () => {
    mountDoom(container, ctx);
    expect(container.querySelector('.doom__canvas')!.getAttribute('tabindex')).toBe('0');
  });

  it('reports a failure to start instead of sitting on a black box', async () => {
    // jsdom cannot instantiate the WASM module, so boot() takes its failure path.
    mountDoom(container, ctx);
    await new Promise((r) => setTimeout(r, 50));
    expect(container.querySelector('.doom__status')!.textContent).toMatch(/Loading|failed/);
  });
});

describe('core manifests', () => {
  it('registers without duplicate ids', () => {
    expect(() => createRegistry(coreApps)).not.toThrow();
  });

  it('gives every app an icon and a dock presence', () => {
    for (const app of coreApps) {
      expect(app.icon).toMatch(/^(?:data:image\/svg\+xml,|icons\/)/);
      // The Dock is the desktop's; the phone lays out its own.
      if (app.shells.includes('aqua')) expect(app.inDock).toBe(true);
    }
  });

  it('keeps Finder out of the iPhone OS shell', () => {
    const registry = createRegistry(coreApps);
    expect(registry.forShell('iphoneos').map((a) => a.id)).not.toContain('finder');
  });

  it('never opens a window smaller than its minimum', () => {
    for (const app of coreApps) {
      if (isLinkApp(app)) continue;
      expect(app.defaultSize.w).toBeGreaterThanOrEqual(app.minSize.w);
      expect(app.defaultSize.h).toBeGreaterThanOrEqual(app.minSize.h);
    }
  });

  it('points Lap Times at its App Store listing', () => {
    const laptimes = coreApps.find((a) => a.id === 'laptimes')!;
    expect(isLinkApp(laptimes) && laptimes.href).toBe(
      'https://apps.apple.com/app/lap-times/id6757886837',
    );
  });
});
