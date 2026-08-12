import type { AppContext, AppInstance } from '../types';
import { h } from '../../ui/aqua';
import { icons } from '../../ui/icons';

interface Entry {
  appId: string;
  name: string;
  kind: string;
  icon: string;
}

const ENTRIES: Entry[] = [
  { appId: 'about', name: 'About Me', kind: 'Application', icon: icons.about },
  { appId: 'resume', name: 'Résumé', kind: 'Application', icon: icons.resume },
  { appId: 'projects', name: 'Projects', kind: 'Application', icon: icons.projects },
  { appId: 'contact', name: 'Contact', kind: 'Application', icon: icons.contact },
  { appId: 'preview', name: 'Preview', kind: 'Application', icon: icons.preview },
];

export function mount(container: HTMLElement, ctx: AppContext): AppInstance {
  container.append(
    h('div', { className: 'finder-list', attrs: { role: 'list' } },
      ENTRIES.map((entry) => {
        const row = h('button', {
          className: 'finder-row',
          attrs: { role: 'listitem', type: 'button' },
        });
        row.dataset.appId = entry.appId;
        row.append(
          h('img', { attrs: { src: entry.icon, alt: '' } }),
          h('span', { text: entry.name, style: { flex: '1' } }),
          h('span', { text: entry.kind, style: { color: 'var(--text-dim)' } }),
        );
        row.addEventListener('dblclick', () => ctx.openApp(entry.appId));
        row.addEventListener('keydown', (e: KeyboardEvent) => {
          if (e.key === 'Enter') ctx.openApp(entry.appId);
        });
        return row;
      }),
    ),
  );

  return {
    unmount() {
      container.innerHTML = '';
    },
  };
}
