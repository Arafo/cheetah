/**
 * Everything the CV download is made of, and a fingerprint of it.
 *
 * Splitting this out is what lets a hosted builder work: the HTML and the plain
 * text are pure functions of the content model and need nothing but Node, while
 * only the PDF needs a browser to print it.
 */
import { createHash } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { cv } from '../src/content/cv.ts';
import { sortedProjects } from '../src/content/projects.ts';
import { renderCvHtml } from './cv-template.ts';
import { renderCvText } from './cv-text.ts';

const here = dirname(fileURLToPath(import.meta.url));
export const publicDir = resolve(here, '..', 'public');
export const pdfPath = resolve(publicDir, cv.pdfPath);
/** Sits beside the scripts rather than in public/, so it is never served. */
export const hashPath = resolve(here, 'cv-pdf.hash');

export function artifacts() {
  const html = renderCvHtml(cv, sortedProjects());
  const text = renderCvText(cv, sortedProjects());
  // The HTML already folds in the content *and* the template, so hashing it
  // catches a wording change and a layout change alike.
  const hash = createHash('sha256').update(html).digest('hex').slice(0, 16);
  return { html, text, hash };
}
