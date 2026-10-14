import type { CV } from '../src/content/cv.ts';
import type { Project } from '../src/content/projects.ts';
import { formatDateRange, revealEmail } from '../src/content/format.ts';

const escape = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function renderCvHtml(cv: CV, projects: Project[]): string {
  const email = revealEmail(cv.email);

  const contactLine = [
    cv.location,
    email,
    ...cv.links.map((l) => `${l.label}: ${l.handle}`),
  ]
    .map(escape)
    .join('  ·  ');

  const roles = cv.roles
    .map((role) => {
      const dates = formatDateRange(role);
      const meta = [role.company, role.location, dates].filter(Boolean).join(' · ');
      const highlights = role.highlights
        .map((h) => `<li>${escape(h)}</li>`)
        .join('');
      return `
        <article class="role">
          <h3>${escape(role.title)}</h3>
          <p class="meta">${escape(meta)}</p>
          <p class="summary">${escape(role.summary)}</p>
          <ul>${highlights}</ul>
        </article>`;
    })
    .join('');

  const education = cv.education
    .map((e) => {
      const meta = [e.institution, formatDateRange(e)].filter(Boolean).join(' · ');
      return `<article class="role"><h3>${escape(e.qualification)}</h3>
         <p class="meta">${escape(meta)}</p></article>`;
    })
    .join('');

  const skills = cv.skills
    .map(
      (g) =>
        `<div class="skill"><span class="skill-name">${escape(g.name)}</span>
         <span>${escape(g.items.join(', '))}</span></div>`,
    )
    .join('');

  const talks = cv.talks
    .map(
      (t) => `<article class="role"><h3>${escape(t.title)}</h3>
         <p class="meta">${escape([t.venue, t.year].join(' · '))}</p>
         <p class="summary">${escape(t.summary)}</p></article>`,
    )
    .join('');

  const projectList = projects
    .slice(0, 4)
    .map(
      (p) =>
        `<div class="project"><span class="project-name">${escape(p.name)}</span>
         <span class="project-desc">${escape(p.description)}</span></div>`,
    )
    .join('');

  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>${escape(cv.name)} CV</title>
<style>
  @page { size: A4; margin: 14mm 15mm; }
  /* A printed document is always light. Without this, a renderer or reader in dark
     mode paints a dark background under dark text and the CV becomes unreadable. */
  :root { color-scheme: light; }
  * { box-sizing: border-box; }
  html, body { background: #ffffff; }
  body {
    font: 9.5pt/1.45 "Helvetica Neue", Helvetica, Arial, sans-serif;
    color: #1a1a1a; margin: 0;
  }
  header { border-bottom: 2px solid #3f6595; padding-bottom: 7px; margin-bottom: 12px; }
  h1 { font-size: 21pt; margin: 0 0 2px; font-weight: 600; letter-spacing: -0.01em; }
  .headline { font-size: 11pt; color: #3f6595; margin: 0 0 5px; font-weight: 500; }
  .contact { font-size: 8pt; color: #555; margin: 0; }
  h2 {
    font-size: 8.5pt; text-transform: uppercase; letter-spacing: 0.09em;
    color: #3f6595; margin: 14px 0 6px; padding-bottom: 2px;
    border-bottom: 1px solid #ccd5e0; font-weight: 600;
  }
  .role { margin-bottom: 9px; page-break-inside: avoid; }
  .role h3 { font-size: 10pt; margin: 0; font-weight: 600; }
  .meta { font-size: 8pt; color: #666; margin: 0 0 2px; }
  .summary { margin: 0 0 3px; }
  ul { margin: 0; padding-left: 14px; }
  li { margin: 1px 0; }
  .skill { display: flex; gap: 8px; margin-bottom: 3px; }
  .skill-name { font-weight: 600; min-width: 74px; flex-shrink: 0; }
  .project { display: flex; gap: 8px; margin-bottom: 3px; page-break-inside: avoid; }
  .project-name { font-weight: 600; min-width: 104px; flex-shrink: 0; }
  .project-desc { color: #444; }
  .motto {
    margin-top: 12px; padding-top: 7px; border-top: 1px solid #e2e6eb;
    font-size: 8pt; color: #888; letter-spacing: 0.08em; text-transform: uppercase;
  }
</style></head>
<body>
  <header>
    <h1>${escape(cv.name)}</h1>
    <p class="headline">${escape(cv.headline)}</p>
    <p class="contact">${contactLine}</p>
  </header>

  <h2>Profile</h2>
  <p style="margin:0">${escape(cv.bio[0] ?? '')}</p>
  <p style="margin:4px 0 0">${escape(cv.bio[1] ?? '')}</p>

  <h2>Experience</h2>
  ${roles}

  <h2>Selected projects</h2>
  ${projectList}

  <h2>Talks &amp; community</h2>
  ${talks}

  <h2>Education</h2>
  ${education}

  <h2>Skills</h2>
  ${skills}

  <h2>Activity &amp; awards</h2>
  <p style="margin:0">${escape(cv.awards.join(', '))}.</p>

  <p class="motto">${escape(cv.motto)}</p>
</body></html>`;
}
