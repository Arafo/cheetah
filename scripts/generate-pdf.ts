/**
 * Prints the CV to PDF at build time from the same content model the site renders,
 * so the download can never drift from the Résumé window.
 *
 * Playwright is already a devDependency for e2e, so printing from an HTML template
 * costs no new dependency and gives full typographic control.
 *
 * Run with Node's native TypeScript support: `node scripts/generate-pdf.ts`.
 */
import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { cv } from '../src/content/cv.ts';
import { sortedProjects } from '../src/content/projects.ts';
import { renderCvHtml } from './cv-template.ts';
import { renderCvText } from './cv-text.ts';

const here = dirname(fileURLToPath(import.meta.url));
const outPath = resolve(here, '..', 'public', cv.pdfPath);

const html = renderCvHtml(cv, sortedProjects());

await mkdir(dirname(outPath), { recursive: true });

// Keep the HTML next to the PDF: it is the review surface when the layout needs work.
await writeFile(resolve(here, '..', 'public', 'resume.html'), html, 'utf8');

// Plain text at a stable URL, for readers that want the CV without the interface.
await writeFile(
  resolve(here, '..', 'public', 'resume.txt'),
  renderCvText(cv, sortedProjects()),
  'utf8',
);

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.setContent(html, { waitUntil: 'load' });
  await page.pdf({
    path: outPath,
    format: 'A4',
    printBackground: true,
    margin: { top: '0', bottom: '0', left: '0', right: '0' },
  });
  console.log(`Wrote ${outPath}`);
} finally {
  await browser.close();
}
