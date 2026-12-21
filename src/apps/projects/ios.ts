import type { AppInstance } from '../types';
import type { IOSAppContext } from '../../shells/iphoneos/types';
import { sortedProjects } from '../../content/projects';
import type { Project } from '../../content/projects';
import { createNav, groupedTable, plainTable, prose } from '../../shells/iphoneos/uikit';

export function mount(container: HTMLElement, _ctx: IOSAppContext): AppInstance {
  const detail = (p: Project) => groupedTable([
    { header: p.name, cells: [{ body: prose(p.description) }] },
    { header: 'Made with', cells: p.tech.map((label) => ({ label })) },
    { cells: [{ label: p.linkLabel ?? 'Source', chevron: true, href: p.href }] },
  ]);

  const all = sortedProjects();
  const cells = (list: Project[]) => list.map((p) => ({
    label: p.name,
    sub: p.tech.join(', '),
    chevron: true,
    onTap: () => nav.push({ title: p.name, view: detail(p) }),
  }));

  const nav = createNav({
    title: 'Projects',
    view: plainTable([
      { header: 'Featured', cells: cells(all.filter((p) => p.featured)) },
      { header: 'More', cells: cells(all.filter((p) => !p.featured)) },
    ]),
  });
  container.append(nav.el);
  return { back: nav.pop, unmount: nav.destroy };
}
