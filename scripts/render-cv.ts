/**
 * Writes the CV's HTML and plain-text versions, and checks the committed PDF is
 * still current. Runs on every build, and deliberately needs no browser.
 *
 * The PDF cannot be printed here: it needs Chromium, and a hosted builder has
 * none. Downloading one does not help either — Cloudflare's image is missing the
 * shared libraries the headless shell links against, and installing those needs
 * root. So the PDF is generated locally, committed, and verified here.
 *
 * The check is what keeps "the download can never drift from the Résumé window"
 * true now that the file is committed rather than built. Change the CV and
 * forget to reprint it, and the build stops and says so.
 */
import { writeFile } from 'node:fs/promises';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

import { artifacts, hashPath, pdfPath, publicDir } from './cv-artifacts.ts';

const { html, text, hash } = artifacts();

await writeFile(resolve(publicDir, 'resume.html'), html, 'utf8');
await writeFile(resolve(publicDir, 'resume.txt'), text, 'utf8');

if (!existsSync(pdfPath)) {
  console.error(`Missing ${pdfPath}. Run: npm run generate:pdf`);
  process.exit(1);
}

const recorded = existsSync(hashPath) ? readFileSync(hashPath, 'utf8').trim() : '';
if (recorded !== hash) {
  console.error(
    `The committed CV PDF is out of date.\n` +
      `  content fingerprint : ${hash}\n` +
      `  PDF was printed from: ${recorded || '(none recorded)'}\n` +
      `Run: npm run generate:pdf   (then commit the PDF and scripts/cv-pdf.hash)`,
  );
  process.exit(1);
}

console.log(`CV HTML and text written; committed PDF matches content ${hash}.`);
