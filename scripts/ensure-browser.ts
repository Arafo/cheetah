/**
 * Makes sure a Chromium is present before the build tries to print the CV.
 *
 * `generate-pdf.ts` prints the PDF through Playwright, which is already a
 * devDependency for the e2e tests. Locally that browser is there because someone
 * ran `npx playwright install` at some point. On a hosted builder it is not, and
 * the build dies with "Executable doesn't exist at .../chrome-headless-shell".
 *
 * So: look for the browser, and fetch it if it is missing. A no-op on a machine
 * that already has one, which is every developer machine.
 *
 * `--only-shell` fetches chrome-headless-shell rather than full Chromium. It is
 * roughly half the download and it is what `chromium.launch()` resolves to for a
 * headless run, which is all printing a PDF needs.
 *
 * On a hosted builder, set `PLAYWRIGHT_BROWSERS_PATH=0` as well. That puts the
 * browser inside node_modules instead of ~/.cache, so it lands in the dependency
 * cache and later builds skip the download entirely.
 */
import { chromium } from '@playwright/test';
import { execFileSync } from 'node:child_process';

/**
 * Try the only thing that actually matters — that a browser will start.
 *
 * Checking `chromium.executablePath()` instead looks reasonable and is wrong:
 * it reports where full Chromium *would* be, which `--only-shell` never
 * creates, so it reports failure over a perfectly working headless shell.
 */
async function canLaunch(): Promise<boolean> {
  try {
    const browser = await chromium.launch();
    await browser.close();
    return true;
  } catch {
    return false;
  }
}

if (await canLaunch()) {
  console.log('Chromium already present; nothing to fetch.');
} else {
  console.log('Chromium missing — fetching the headless shell for the PDF step.');
  execFileSync('npx', ['playwright', 'install', 'chromium', '--only-shell'], {
    stdio: 'inherit',
  });
  if (!(await canLaunch())) {
    console.error('Chromium still will not launch; the PDF step cannot run.');
    process.exit(1);
  }
  console.log('Chromium ready.');
}
