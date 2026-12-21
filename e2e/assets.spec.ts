import { test, expect } from '@playwright/test';

/**
 * Every bitmap the stylesheet asks for has to actually be there.
 *
 * This exists because of a bug that was invisible from every angle. The CSS
 * asked for `url(aqua/button.png)`, which is relative to the stylesheet, and the
 * build puts the stylesheet at `/assets/index-<hash>.css` - so the browser went
 * looking for `/assets/aqua/button.png`, one directory too deep. Nothing
 * complained: a missing border-image simply does not paint, so the buttons lost
 * their Aqua lozenge and kept their text. On Cloudflare it was worse than a 404,
 * because the SPA fallback answers a miss with index.html and a 200, so the
 * request looked successful and returned HTML where a PNG was expected.
 *
 * Dev never showed it either. Vite injects CSS as a <style> element there, and
 * relative URLs in a style element resolve against the document, which is the
 * root - exactly where the images are.
 *
 * So the assertion is not "the CSS is written correctly" but "every URL in it
 * fetches an image", which is the thing that was actually false.
 */
test('every stylesheet bitmap resolves to a real image', async ({ page }) => {
  await page.goto('/');

  const urls = await page.evaluate(() =>
    [...document.styleSheets].flatMap((sheet) => {
      let rules: CSSRule[];
      try {
        rules = [...sheet.cssRules];
      } catch {
        return []; // Cross-origin sheet; there are none, but reading one throws.
      }
      const found = new Set<string>();
      const walk = (list: CSSRule[]): void => {
        for (const rule of list) {
          if (rule instanceof CSSGroupingRule) walk([...rule.cssRules]);
          // Small SVGs are inlined, and `url(#a)` inside one names its own gradient.
          const text = ((rule as CSSStyleRule).style?.cssText ?? '').replace(/url\("data:[^"]*"\)/g, '');
          for (const m of text.matchAll(/url\((["']?)([^"')]+)\1\)/g)) {
            const raw = m[2]!;
            if (!raw.startsWith('data:')) found.add(new URL(raw, sheet.href ?? location.href).href);
          }
        }
      };
      walk(rules);
      return [...found];
    }),
  );

  // A stylesheet with no bitmaps at all would pass every assertion below.
  expect(urls.length).toBeGreaterThan(20);

  for (const url of urls) {
    const response = await page.request.get(url);
    expect(response.status(), `${url} is missing`).toBe(200);
    expect(response.headers()['content-type'], `${url} is not an image`).toMatch(/^image\//);
  }
});

/** The same fallback would hand a phone the page itself as its Home Screen icon. */
test('the Home Screen app has its details and its icons', async ({ page }) => {
  await page.goto('/');
  const href = (rel: string) =>
    page.locator(`link[rel="${rel}"]`).evaluate((l) => (l as HTMLLinkElement).href);

  const manifestUrl = await href('manifest');
  const manifest = await (await page.request.get(manifestUrl)).json();
  expect(new URL(manifest.start_url, manifestUrl).pathname).toBe('/');

  const icons = [
    ...manifest.icons.map((i: { src: string }) => new URL(i.src, manifestUrl).href),
    await href('apple-touch-icon'),
    await href('icon'),
  ];
  for (const url of icons) {
    const response = await page.request.get(url);
    expect(response.headers()['content-type'], url).toBe('image/png');
  }
});
