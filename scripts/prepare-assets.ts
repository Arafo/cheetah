/**
 * Copies runtime assets that live in node_modules into public/ at build time.
 *
 * The Doom WASM is 6.8 MB. It is copied rather than committed so the binary stays
 * versioned by package.json instead of bloating git history, and served from our
 * own origin rather than the package's default jsDelivr URL - the site should not
 * depend on a third-party CDN at runtime.
 */
import { copyFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');

const ASSETS: [from: string, to: string][] = [
  ['node_modules/wasm-doom/wasm/doom.wasm', 'public/doom/doom.wasm'],
];

for (const [from, to] of ASSETS) {
  const target = resolve(root, to);
  await mkdir(dirname(target), { recursive: true });
  await copyFile(resolve(root, from), target);
  console.log(`Copied ${to}`);
}
