import type { AppContext, AppInstance } from '../types';
import { cv } from '../../content/cv';
import { h, section, field, aquaButton } from '../../ui/aqua';

export function mount(container: HTMLElement, ctx: AppContext): AppInstance {
  container.append(
    h('div', { className: 'cv-hero' }, [
      h('h1', { className: 'cv-hero__name', text: cv.name }),
      h('p', { className: 'cv-hero__headline', text: `${cv.headline} — ${cv.location}` }),
      h('p', { className: 'cv-hero__motto', text: cv.motto }),
    ]),

    section(
      'About',
      cv.bio.map((paragraph) => h('p', { text: paragraph, style: { margin: '0 0 8px' } })),
    ),

    section('Details', [
      field('Location', cv.location),
      field('Role', `${cv.headline} at ${cv.roles[0]!.company}`),
      field('Education', cv.education[0]!.institution),
    ]),

    h('div', { className: 'cv-actions' }, [
      aquaButton('Open Résumé', () => ctx.openApp('resume'), { isDefault: true }),
      aquaButton('Contact', () => ctx.openApp('contact')),
    ]),
  );

  return {
    unmount() {
      container.innerHTML = '';
    },
  };
}
