import type { CV } from '../src/content/cv.ts';
import type { Project } from '../src/content/projects.ts';
import { formatDateRange, revealEmail } from '../src/content/format.ts';

const rule = (title: string) => `\n${title.toUpperCase()}\n${'-'.repeat(title.length)}\n`;

/**
 * A plain-text résumé at a stable URL, so the CV is readable without the
 * desktop interface at all - required by the spec's accessibility section.
 */
export function renderCvText(cv: CV, projects: Project[]): string {
  const out: string[] = [];

  out.push(cv.name);
  out.push(cv.headline);
  out.push(cv.location);
  out.push(revealEmail(cv.email));
  for (const link of cv.links) out.push(`${link.label}: ${link.href}`);

  out.push(rule('Profile'));
  for (const paragraph of cv.bio) out.push(`${paragraph}\n`);

  out.push(rule('Experience'));
  for (const role of cv.roles) {
    const dates = formatDateRange(role);
    out.push(`${role.title}, ${role.company}${dates ? ` (${dates})` : ''}`);
    out.push(role.summary);
    for (const highlight of role.highlights) out.push(`  * ${highlight}`);
    out.push('');
  }

  out.push(rule('Talks & community'));
  for (const talk of cv.talks) {
    out.push(`${talk.title}, ${talk.venue} (${talk.year})`);
    out.push(`  ${talk.summary}`);
  }

  out.push(rule('Education'));
  for (const entry of cv.education) {
    const dates = formatDateRange(entry);
    out.push(`${entry.qualification}, ${entry.institution}${dates ? ` (${dates})` : ''}`);
  }

  out.push(rule('Skills'));
  for (const group of cv.skills) {
    out.push(`${group.name}: ${group.items.join(', ')}`);
  }

  out.push(rule('Projects'));
  for (const project of projects) {
    out.push(`${project.name}: ${project.href}`);
    out.push(`  ${project.description}`);
  }

  out.push(rule('Activity & awards'));
  for (const award of cv.awards) out.push(`  * ${award}`);

  out.push(`\n${cv.motto}\n`);

  return out.join('\n');
}
