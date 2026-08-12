import type { AppContext, AppInstance } from '../types';
import { cv } from '../../content/cv';
import { sortedProjects } from '../../content/projects';
import { h } from '../../ui/aqua';

interface Page {
  path: string;
  title: string;
  render(): HTMLElement[];
}

/**
 * Safari 1.0 — an anachronism by two years (Cheetah shipped with Internet Explorer 5),
 * chosen for recognizability and recorded as deliberate in the spec.
 *
 * It browses local pages only. Nearly every real site sends X-Frame-Options or a
 * frame-ancestors CSP, so framing the live web would show a blank box; external links
 * open in a real tab instead.
 */
const PAGES: Page[] = [
  {
    path: 'home',
    title: 'Rafa Marcén',
    render: () => [
      h('h1', { text: cv.name, style: { margin: '0 0 4px', fontSize: '22px' } }),
      h('p', { text: `${cv.headline} — ${cv.location}`, style: { margin: '0 0 12px', color: '#555' } }),
      ...cv.bio.map((p) => h('p', { text: p, style: { margin: '0 0 8px', lineHeight: '1.6' } })),
    ],
  },
  {
    path: 'projects',
    title: 'Projects',
    render: () =>
      sortedProjects().map((p) =>
        h('div', { style: { marginBottom: '12px' } }, [
          h('h2', { text: p.name, style: { margin: '0 0 2px', fontSize: '15px' } }),
          h('p', { text: p.description, style: { margin: '0 0 3px', lineHeight: '1.5' } }),
          h('a', {
            text: p.href,
            attrs: { href: p.href, target: '_blank', rel: 'noopener noreferrer' },
            style: { color: '#1f5fa8', fontSize: '11px' },
          }),
        ]),
      ),
  },
  {
    path: 'contact',
    title: 'Contact',
    render: () => [
      h('h1', { text: 'Contact', style: { margin: '0 0 10px', fontSize: '20px' } }),
      ...cv.links.map((l) =>
        h('p', { style: { margin: '0 0 6px' } }, [
          h('span', { text: `${l.label}: ` }),
          h('a', {
            text: l.handle,
            attrs: { href: l.href, target: '_blank', rel: 'noopener noreferrer' },
            style: { color: '#1f5fa8' },
          }),
        ]),
      ),
    ],
  },
];

const HOME = PAGES[0]!;

export function mount(container: HTMLElement, _ctx: AppContext): AppInstance {
  container.style.padding = '0';

  const history: Page[] = [HOME];
  const address = h('input', {
    className: 'safari__address',
    attrs: { type: 'text', 'aria-label': 'Address', spellcheck: 'false' },
  });
  const body = h('div', { className: 'safari__body' });
  const back = h('button', { className: 'safari__btn', text: '◀', attrs: { type: 'button', 'aria-label': 'Back' } });

  function show(page: Page, record = true): void {
    if (record) history.push(page);
    address.value = `local://rafa/${page.path}`;
    body.replaceChildren(...page.render());
    back.disabled = history.length < 2;
  }

  function navigate(input: string): void {
    const value = input.trim();
    if (/^https?:\/\//i.test(value)) {
      // Real sites cannot be framed. Surface the link rather than showing a blank box.
      body.replaceChildren(
        h('div', { style: { padding: '10px 0' } }, [
          h('p', {
            text: 'Safari cannot display this page inside the desktop.',
            style: { margin: '0 0 6px', fontWeight: '500' },
          }),
          h('p', {
            text: 'Most sites refuse to be embedded in another page. Open it in a real tab instead:',
            style: { margin: '0 0 8px', color: '#555', lineHeight: '1.5' },
          }),
          h('a', {
            className: 'safari__external',
            text: value,
            attrs: { href: value, target: '_blank', rel: 'noopener noreferrer' },
          }),
        ]),
      );
      return;
    }

    const key = value.replace(/^local:\/\/rafa\//, '').replace(/^\//, '') || 'home';
    const page = PAGES.find((p) => p.path === key);
    if (!page) {
      body.replaceChildren(
        h('p', { text: `Safari can’t find “${value}”.`, style: { padding: '10px 0' } }),
      );
      return;
    }
    show(page);
  }

  back.addEventListener('click', () => {
    if (history.length < 2) return;
    history.pop();
    show(history[history.length - 1]!, false);
  });

  address.addEventListener('keydown', (e: KeyboardEvent) => {
    if (e.key === 'Enter') navigate(address.value);
  });

  const bookmarks = h(
    'div',
    { className: 'safari__bookmarks' },
    PAGES.map((page) => {
      const b = h('button', { className: 'safari__bookmark', text: page.title, attrs: { type: 'button' } });
      b.addEventListener('click', () => show(page));
      return b;
    }),
  );

  const statusBar = h('div', { className: 'safari__status', text: 'Done' });

  container.append(
    h('div', { className: 'safari' }, [
      h('div', { className: 'safari__toolbar' }, [back, address]),
      bookmarks,
      body,
      statusBar,
    ]),
  );

  // The status bar echoes whatever link is under the pointer, as browsers of the era did.
  body.addEventListener('mouseover', (e) => {
    const anchor = (e.target as Element | null)?.closest?.('a');
    statusBar.textContent = anchor?.getAttribute('href') ?? 'Done';
  });
  body.addEventListener('mouseout', () => {
    statusBar.textContent = 'Done';
  });

  show(HOME, false);

  return {
    unmount() {
      container.innerHTML = '';
      container.removeAttribute('style');
    },
  };
}
