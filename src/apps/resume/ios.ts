import type { AppInstance } from '../types';
import type { IOSAppContext } from '../../shells/iphoneos/types';
import { cv } from '../../content/cv';
import type { Role } from '../../content/cv';
import { formatDateRange } from '../../content/format';
import { h } from '../../ui/aqua';
import { createNav, groupedTable, prose } from '../../shells/iphoneos/uikit';

/** The CV as a table view app: one screen of sections, one push for the detail. */
export function mount(container: HTMLElement, _ctx: IOSAppContext): AppInstance {
  const about = () => groupedTable([
    { cells: cv.bio.map((text) => ({ body: prose(text) })) },
    { cells: [{ body: h('p', { className: 'resume__motto', text: cv.motto }) }] },
  ]);

  const role = (r: Role) => groupedTable([
    {
      cells: [
        { label: r.title, sub: r.company },
        ...(r.location ? [{ label: 'Location', value: r.location }] : []),
        ...(formatDateRange(r) ? [{ label: 'Dates', value: formatDateRange(r) }] : []),
      ],
    },
    { cells: [{ body: prose(r.summary) }] },
    ...(r.highlights.length
      ? [{ header: 'Highlights', cells: r.highlights.map((text) => ({ body: prose(text) })) }]
      : []),
  ]);

  const root = groupedTable(
    [
      {
        cells: [
          { label: 'About', chevron: true, onTap: () => nav.push({ title: 'About', view: about() }) },
          { label: 'Open as PDF', chevron: true, href: cv.pdfPath },
        ],
      },
      {
        header: 'Experience',
        cells: cv.roles.map((r) => ({
          label: r.title,
          sub: [r.company, formatDateRange(r)].filter(Boolean).join(', '),
          chevron: true,
          onTap: () => nav.push({ title: r.company, view: role(r) }),
        })),
      },
      {
        header: 'Education',
        cells: cv.education.map((e) => ({
          body: h('div', { className: 'resume__entry' }, [
            h('b', { text: e.qualification }),
            h('span', { text: [e.institution, formatDateRange(e)].filter(Boolean).join(', ') }),
          ]),
        })),
      },
      {
        header: 'Skills',
        cells: cv.skills.map((group) => ({
          label: group.name,
          chevron: true,
          onTap: () => nav.push({
            title: group.name,
            view: groupedTable([{ cells: group.items.map((label) => ({ label })) }]),
          }),
        })),
      },
      {
        header: 'Talks',
        cells: cv.talks.map((t) => ({
          body: h('div', { className: 'resume__entry' }, [
            h('b', { text: t.title }),
            h('span', { text: `${t.venue}, ${t.year}` }),
            h('p', { text: t.summary }),
          ]),
        })),
      },
      { header: 'Awards', cells: cv.awards.map((text) => ({ body: prose(text) })) },
    ],
    h('header', { className: 'resume__head' }, [
      h('h2', { text: cv.name }),
      h('p', { text: cv.headline }),
      h('p', { text: cv.location }),
    ]),
  );

  const nav = createNav({ title: 'Résumé', view: root });
  container.append(nav.el);
  return { back: nav.pop, unmount: nav.destroy };
}
