import type { AppContext, AppInstance } from '../types';
import { cv } from '../../content/cv';
import { revealEmail } from '../../content/format';
import { h, section, linkRow } from '../../ui/aqua';

export function mount(container: HTMLElement, _ctx: AppContext): AppInstance {
  // Assembled here rather than stored whole, so a scraper reading the bundle
  // finds no literal address.
  const address = revealEmail(cv.email);

  container.append(
    h('div', { className: 'cv-hero' }, [
      h('h1', { className: 'cv-hero__name', text: 'Get in touch' }),
      h('p', {
        className: 'cv-hero__headline',
        text: `${cv.shortName} — ${cv.location}`,
      }),
    ]),

    // The section heading already says "Email", so the row carries only the address.
    section('Email', [
      h('div', { className: 'cv-link' }, [
        h('a', {
          className: 'cv-link__anchor',
          text: address,
          attrs: { href: `mailto:${address}` },
        }),
      ]),
    ]),

    section(
      'Elsewhere',
      cv.links.map((link) => linkRow(link.label, link.href, link.handle)),
    ),
  );

  return {
    unmount() {
      container.innerHTML = '';
    },
  };
}
