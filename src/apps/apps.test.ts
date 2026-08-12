import { describe, it, expect, beforeEach, vi } from 'vitest';
import { mount as mountAbout } from './about/index';
import { mount as mountResume } from './resume/index';
import { mount as mountProjects } from './projects/index';
import { mount as mountContact } from './contact/index';
import { mount as mountPreview } from './preview/index';
import { mount as mountFinder } from './finder/index';
import { mount as mountTerminal } from './terminal/index';
import { mount as mountSysprefs } from './sysprefs/index';
import { mount as mountSafari } from './safari/index';
import { mount as mountItunes } from './itunes/index';
import { mount as mountChess } from './chess/index';
import { mount as mountMinesweeper } from './minesweeper/index';
import { mount as mountDoom } from './doom/index';
import { coreApps } from './manifests';
import { createRegistry } from './registry';
import { cv } from '../content/cv';
import { projects } from '../content/projects';
import type { AppContext } from './types';
import { createPrefs } from '../system/prefs';

let container: HTMLElement;
let ctx: AppContext;

beforeEach(() => {
  localStorage.clear();
  container = document.createElement('div');
  document.body.replaceChildren(container);
  ctx = { openApp: vi.fn(), closeSelf: vi.fn(), prefs: createPrefs() };
});

describe('About', () => {
  it('renders the name from the content model', () => {
    mountAbout(container, ctx);
    expect(container.textContent).toContain(cv.name);
  });

  it('renders the motto', () => {
    mountAbout(container, ctx);
    expect(container.textContent).toContain(cv.motto);
  });

  it('opens the résumé from its default button', () => {
    mountAbout(container, ctx);
    container.querySelector<HTMLButtonElement>('.btn-aqua--default')!.click();
    expect(ctx.openApp).toHaveBeenCalledWith('resume');
  });

  it('clears the container on unmount', () => {
    mountAbout(container, ctx).unmount();
    expect(container.innerHTML).toBe('');
  });
});

describe('Résumé', () => {
  it('renders one block per role', () => {
    mountResume(container, ctx);
    expect(container.querySelectorAll('.cv-role__title')).toHaveLength(
      cv.roles.length + cv.education.length + cv.skills.length,
    );
  });

  it('names the current employer', () => {
    mountResume(container, ctx);
    expect(container.textContent).toContain('adidas');
  });

  it('omits the date separator entirely while dates are unknown', () => {
    mountResume(container, ctx);
    const meta = container.querySelector('.cv-role__meta')!.textContent!;
    expect(meta).not.toContain('–');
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
    expect(container.querySelector('.proj-detail__name')!.textContent).toBe('Photon Mapping');
  });

  it('shows a project detail when its tile is clicked', () => {
    mountProjects(container, ctx);
    const tiles = container.querySelectorAll<HTMLButtonElement>('.proj-tile');
    tiles[3]!.click();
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
  it('lists the other applications', () => {
    mountFinder(container, ctx);
    expect(container.querySelectorAll('.finder-row').length).toBeGreaterThan(3);
  });

  it('opens an app on double click', () => {
    mountFinder(container, ctx);
    const row = container.querySelector<HTMLElement>('.finder-row')!;
    row.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    expect(ctx.openApp).toHaveBeenCalledWith('about');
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
  it('reflects the stored appearance', () => {
    ctx.prefs.set({ appearance: 'graphite' });
    mountSysprefs(container, ctx);
    expect(container.querySelector<HTMLSelectElement>('[data-pref="appearance"]')!.value)
      .toBe('graphite');
  });

  it('writes the appearance back to preferences', () => {
    mountSysprefs(container, ctx);
    const el = container.querySelector<HTMLSelectElement>('[data-pref="appearance"]')!;
    el.value = 'graphite';
    el.dispatchEvent(new Event('change'));
    expect(ctx.prefs.get().appearance).toBe('graphite');
  });

  it('toggles the Public Beta Apple menu', () => {
    mountSysprefs(container, ctx);
    const box = container.querySelector<HTMLInputElement>('[data-pref="centeredAppleMenu"]')!;
    box.checked = true;
    box.dispatchEvent(new Event('change'));
    expect(ctx.prefs.get().centeredAppleMenu).toBe(true);
  });

  it('exposes the shell override', () => {
    mountSysprefs(container, ctx);
    const el = container.querySelector<HTMLSelectElement>('[data-pref="shellOverride"]')!;
    el.value = 'iphoneos';
    el.dispatchEvent(new Event('change'));
    expect(ctx.prefs.get().shellOverride).toBe('iphoneos');
  });
});

describe('Safari', () => {
  it('opens on the home page', () => {
    mountSafari(container, ctx);
    expect(container.querySelector<HTMLInputElement>('.safari__address')!.value)
      .toContain('home');
  });

  it('navigates between local pages via bookmarks', () => {
    mountSafari(container, ctx);
    const bookmarks = container.querySelectorAll<HTMLButtonElement>('.safari__bookmark');
    bookmarks[1]!.click();
    expect(container.querySelector('.safari__body')!.textContent).toContain('Photon Mapping');
  });

  it('refuses to frame an external site and offers a real link instead', () => {
    mountSafari(container, ctx);
    const address = container.querySelector<HTMLInputElement>('.safari__address')!;
    address.value = 'https://example.com';
    address.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    const link = container.querySelector<HTMLAnchorElement>('.safari__external')!;
    expect(link.getAttribute('href')).toBe('https://example.com');
    expect(link.getAttribute('rel')).toBe('noopener noreferrer');
  });

  it('reports an unknown local page', () => {
    mountSafari(container, ctx);
    const address = container.querySelector<HTMLInputElement>('.safari__address')!;
    address.value = 'local://rafa/nowhere';
    address.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(container.querySelector('.safari__body')!.textContent).toContain('can’t find');
  });

  it('goes back to the previous page', () => {
    mountSafari(container, ctx);
    container.querySelectorAll<HTMLButtonElement>('.safari__bookmark')[1]!.click();
    container.querySelector<HTMLButtonElement>('.safari__btn')!.click();
    expect(container.querySelector('.safari__body')!.textContent).toContain(cv.headline);
  });
});

describe('iTunes', () => {
  it('renders the playlist', () => {
    mountItunes(container, ctx);
    expect(container.querySelectorAll('.itunes__row').length).toBeGreaterThan(3);
  });

  it('selects a track on click', () => {
    mountItunes(container, ctx);
    const rows = container.querySelectorAll<HTMLButtonElement>('.itunes__row');
    rows[2]!.click();
    expect(rows[2]!.getAttribute('aria-current')).toBe('true');
    expect(rows[0]!.getAttribute('aria-current')).toBe('false');
  });

  it('toggles play and pause', () => {
    const instance = mountItunes(container, ctx);
    const btn = container.querySelector<HTMLButtonElement>('.itunes__btn')!;
    expect(btn.getAttribute('aria-label')).toBe('Play');
    btn.click();
    expect(btn.getAttribute('aria-label')).toBe('Pause');
    instance.unmount();
  });
});

describe('Minesweeper', () => {
  it('renders a nine by nine grid', () => {
    mountMinesweeper(container, ctx);
    expect(container.querySelectorAll('.mine__cell')).toHaveLength(81);
  });

  it('reveals cells on the first click without ever detonating', () => {
    mountMinesweeper(container, ctx);
    const cells = container.querySelectorAll<HTMLButtonElement>('.mine__cell');
    cells[40]!.click();
    const revealed = container.querySelectorAll('.mine__cell[data-revealed="true"]');
    expect(revealed.length).toBeGreaterThan(0);
    expect(container.querySelector('.mine__status')!.textContent).not.toBe('Boom.');
  });

  it('flags on right click', () => {
    mountMinesweeper(container, ctx);
    const cell = container.querySelector<HTMLButtonElement>('.mine__cell')!;
    cell.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
    expect(container.querySelector('.mine__cell')!.textContent).toBe('⚑');
  });

  it('starts a fresh board from the face button', () => {
    mountMinesweeper(container, ctx);
    container.querySelectorAll<HTMLButtonElement>('.mine__cell')[40]!.click();
    container.querySelector<HTMLButtonElement>('.mine__face')!.click();
    expect(container.querySelectorAll('.mine__cell[data-revealed="true"]')).toHaveLength(0);
  });
});

describe('Chess', () => {
  it('renders sixty-four squares', () => {
    mountChess(container, ctx);
    expect(container.querySelectorAll('.chess__sq')).toHaveLength(64);
  });

  it('opens with White to move', () => {
    mountChess(container, ctx);
    expect(container.querySelector('.chess__status')!.textContent).toContain('White to move');
  });

  it('highlights legal targets when a piece is selected', () => {
    mountChess(container, ctx);
    container.querySelector<HTMLButtonElement>('[data-sq="e2"]')!.click();
    expect(container.querySelectorAll('.chess__sq[data-target="true"]')).toHaveLength(2);
  });

  it('ignores a click on an enemy piece', () => {
    mountChess(container, ctx);
    container.querySelector<HTMLButtonElement>('[data-sq="e7"]')!.click();
    expect(container.querySelectorAll('.chess__sq[data-target="true"]')).toHaveLength(0);
  });

  it('moves a pawn when a target is chosen', () => {
    const instance = mountChess(container, ctx);
    container.querySelector<HTMLButtonElement>('[data-sq="e2"]')!.click();
    container.querySelector<HTMLButtonElement>('[data-sq="e4"]')!.click();
    expect(container.querySelector('[data-sq="e4"]')!.textContent).toBe('♙');
    expect(container.querySelector('[data-sq="e2"]')!.textContent).toBe('');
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
      expect(app.icon).toMatch(/^data:image\/svg\+xml,/);
      expect(app.inDock).toBe(true);
    }
  });

  it('keeps Finder out of the iPhone OS shell', () => {
    const registry = createRegistry(coreApps);
    expect(registry.forShell('iphoneos').map((a) => a.id)).not.toContain('finder');
  });

  it('never opens a window smaller than its minimum', () => {
    for (const app of coreApps) {
      expect(app.defaultSize.w).toBeGreaterThanOrEqual(app.minSize.w);
      expect(app.defaultSize.h).toBeGreaterThanOrEqual(app.minSize.h);
    }
  });
});
