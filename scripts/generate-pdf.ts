/**
 * Prints the CV to PDF from the same content model the site renders, so the
 * download can never drift from the Résumé window.
 *
 * **Run this locally and commit the result.** It needs Chromium, which a hosted
 * builder does not have: fetching one there gets as far as downloading and then
 * fails to launch, because the headless shell links against system libraries the
 * build image lacks and installing those needs root. The build verifies the
 * committed PDF instead - see render-cv.ts.
 *
 * Playwright is already a devDependency for e2e, so this costs no new dependency
 * and gives full typographic control.
 *
 *   npm run generate:pdf
 */
import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

import { artifacts, hashPath, pdfPath, publicDir } from './cv-artifacts.ts';

const { html, text, hash } = artifacts();

await mkdir(dirname(pdfPath), { recursive: true });
await writeFile(resolve(publicDir, 'resume.html'), html, 'utf8');
await writeFile(resolve(publicDir, 'resume.txt'), text, 'utf8');

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.setContent(html, { waitUntil: 'load' });
  await page.pdf({
    path: pdfPath,
    format: 'A4',
    printBackground: true,
    margin: { top: '0', bottom: '0', left: '0', right: '0' },
  });
} finally {
  await browser.close();
}

// Record what this PDF was printed from, so the build can tell if it goes stale.
await writeFile(hashPath, `${hash}\n`, 'utf8');
console.log(`Wrote ${pdfPath} (content ${hash})`);
