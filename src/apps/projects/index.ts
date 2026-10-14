import type { AppContext, AppInstance } from '../types';
import { sortedProjects } from '../../content/projects';
import type { Project } from '../../content/projects';
import { h, linkRow } from '../../ui/aqua';
import { openContextMenu } from '../../system/Menu';
import { icons } from '../../ui/icons';

export function mount(container: HTMLElement, _ctx: AppContext): AppInstance {
  const list = sortedProjects();
  const detail = h('div', { className: 'proj-detail' });
  const tiles: HTMLButtonElement[] = [];

  function select(project: Project): void {
    for (const tile of tiles) {
      tile.setAttribute('aria-pressed', String(tile.dataset.projectId === project.id));
    }
    detail.replaceChildren(
      h('h3', { className: 'proj-detail__name', text: project.name }),
      h('p', { text: project.description, style: { margin: '0 0 6px' } }),
      h(
        'div',
        { className: 'cv-tags' },
        project.tech.map((t) => h('span', { className: 'cv-tag', text: t })),
      ),
      linkRow(project.linkLabel ?? 'Source', project.href, project.href.replace(/^https?:\/\//, '')),
    );
  }

  const grid = h(
    'div',
    { className: 'proj-grid', attrs: { role: 'group', 'aria-label': 'Projects' } },
    list.map((project) => {
      const tile = h('button', {
        className: 'proj-tile',
        attrs: { 'aria-pressed': 'false', type: 'button' },
      });
      tile.dataset.projectId = project.id;
      tile.append(
        h('img', { attrs: { src: icons.projects, alt: '' } }),
        h('span', {
          className: 'proj-tile__name',
          text: project.featured ? `★ ${project.name}` : project.name,
        }),
      );
      tile.addEventListener('click', () => select(project));
      tile.addEventListener('contextmenu', (e) => {
        select(project);
        openContextMenu(e, [
          {
            kind: 'item',
            label: project.linkLabel ? `Open in ${project.linkLabel}` : 'Open Source Repository',
            action: () => window.open(project.href, '_blank', 'noopener,noreferrer'),
          },
          { kind: 'separator' },
          { kind: 'item', label: 'Get Info', enabled: false },
        ]);
      });
      tiles.push(tile);
      return tile;
    }),
  );

  container.append(grid, detail);
  select(list[0]!);

  return {
    unmount() {
      container.innerHTML = '';
    },
  };
}
