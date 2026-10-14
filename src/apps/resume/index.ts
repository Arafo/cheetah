import type { AppContext, AppInstance } from '../types';
import { cv } from '../../content/cv';
import type { Role } from '../../content/cv';
import { formatDateRange } from '../../content/format';
import { h, section, aquaButton } from '../../ui/aqua';

function roleBlock(role: Role): HTMLElement {
  const dates = formatDateRange(role);
  const meta = [role.company, role.location, dates].filter(Boolean).join(' · ');

  return h('article', { className: 'cv-role' }, [
    h('h3', { className: 'cv-role__title', text: role.title }),
    h('p', { className: 'cv-role__meta', text: meta }),
    h('p', { className: 'cv-role__summary', text: role.summary }),
    h(
      'ul',
      { className: 'cv-role__highlights' },
      role.highlights.map((item) => h('li', { text: item })),
    ),
  ]);
}

export function mount(container: HTMLElement, ctx: AppContext): AppInstance {
  container.append(
    h('div', { className: 'cv-hero' }, [
      h('h1', { className: 'cv-hero__name', text: cv.name }),
      h('p', { className: 'cv-hero__headline', text: `${cv.headline} · ${cv.location}` }),
    ]),

    section('Experience', cv.roles.map(roleBlock)),

    section(
      'Talks & community',
      cv.talks.map((talk) =>
        h('article', { className: 'cv-role' }, [
          h('h3', { className: 'cv-role__title', text: talk.title }),
          h('p', { className: 'cv-role__meta', text: [talk.venue, talk.year].join(' · ') }),
          h('p', { className: 'cv-role__summary', text: talk.summary }),
        ]),
      ),
    ),

    section(
      'Education',
      cv.education.map((entry) =>
        h('article', { className: 'cv-role' }, [
          h('h3', { className: 'cv-role__title', text: entry.qualification }),
          h('p', {
            className: 'cv-role__meta',
            text: [entry.institution, formatDateRange(entry)].filter(Boolean).join(' · '),
          }),
        ]),
      ),
    ),

    section(
      'Skills',
      cv.skills.map((group) =>
        h('div', { style: { marginBottom: '8px' } }, [
          h('h3', { className: 'cv-role__title', text: group.name }),
          h(
            'div',
            { className: 'cv-tags' },
            group.items.map((item) => h('span', { className: 'cv-tag', text: item })),
          ),
        ]),
      ),
    ),

    section('Activity & awards', [
      h(
        'ul',
        { className: 'cv-role__highlights' },
        cv.awards.map((award) => h('li', { text: award })),
      ),
    ]),

    h('div', { className: 'cv-actions' }, [
      h('a', {
        className: 'btn-aqua btn-aqua--default',
        text: 'Download PDF',
        attrs: { href: cv.pdfPath, download: '', style: 'text-decoration:none' },
      }),
      aquaButton('Open in Preview', () => ctx.openApp('preview')),
    ]),
  );

  return {
    unmount() {
      container.innerHTML = '';
    },
  };
}
