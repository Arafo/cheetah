import { describe, it, expect, beforeEach, vi } from 'vitest';
import { mount as mountAbout } from './about/index';
import { mount as mountResume } from './resume/index';
import { mount as mountProjects } from './projects/index';
import { mount as mountContact } from './contact/index';
import { mount as mountPreview } from './preview/index';
import { mount as mountFinder } from './finder/index';
import { coreApps } from './manifests';
import { createRegistry } from './registry';
import { cv } from '../content/cv';
import { projects } from '../content/projects';
import type { AppContext } from './types';

let container: HTMLElement;
let ctx: AppContext;

beforeEach(() => {
  container = document.createElement('div');
  document.body.replaceChildren(container);
  ctx = { openApp: vi.fn(), closeSelf: vi.fn() };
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
