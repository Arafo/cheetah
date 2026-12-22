/**
 * A picture of a window, for the genie to bend and the Dock to show small.
 *
 * The page cannot photograph itself, but an SVG can hold HTML and be drawn on a canvas.
 * Such an SVG may load nothing, so the style sheets go inside it and every picture they
 * or the window use is written out as data. Each address is read once and kept.
 */
import { bars } from './bars';

const asData = new Map<string, Promise<string>>();

function dataUrl(address: string): Promise<string> {
  let got = asData.get(address);
  if (!got) {
    got = fetch(address)
      .then((r) => r.blob())
      .then((blob) => new Promise<string>((done, fail) => {
        const reader = new FileReader();
        reader.onload = () => done(reader.result as string);
        reader.onerror = fail;
        reader.readAsDataURL(blob);
      }))
      .catch(() => 'data:,');
    asData.set(address, got);
  }
  return got;
}

const URLS = /url\((['"]?)(?!data:|#)([^'")]+)\1\)/g;

async function inlined(css: string, base: string): Promise<string> {
  const found = [...new Set([...css.matchAll(URLS)].map((m) => m[2]!))];
  const data = new Map(await Promise.all(
    found.map(async (u) => [u, await dataUrl(new URL(u, base).href)] as const),
  ));
  return css.replace(URLS, (_, __, u: string) => `url("${data.get(u)}")`);
}

/** The rules a desktop window can use: the phone's would only be dead weight. */
function sheetText(): string {
  const out: string[] = [];
  for (const sheet of document.styleSheets) {
    try {
      for (const rule of sheet.cssRules) {
        const text = rule.cssText;
        if (/\.ios|\.lock|scrollbar|@font-face/.test(text.slice(0, 80))) continue;
        out.push(text);
      }
    } catch {
      // A sheet from another origin cannot be read, and this site has none.
    }
  }
  return out.join('\n');
}

/** What the window looks like now, at the screen's own density. Null if it cannot be had.
 * It has already lost the focus to the next window by now, so `front` says what it had. */
export async function pictureOf(el: HTMLElement, front = true): Promise<HTMLCanvasElement | null> {
  const { offsetWidth: w, offsetHeight: h } = el;
  if (!w || !h || typeof XMLSerializer === 'undefined' || typeof document.createElement('canvas').getContext !== 'function') return null;
  try {
    const copy = el.cloneNode(true) as HTMLElement;
    Object.assign(copy.style, { left: '0', top: '0', width: `${w}px`, height: `${h}px`, boxShadow: 'none' });
    copy.dataset.minimized = 'false';
    copy.dataset.focused = String(front);
    delete copy.dataset.animating;

    // What a copy of the markup leaves out: typed text, scroll, drawings, other pages.
    const [was, now] = [[el, ...el.querySelectorAll<HTMLElement>('*')], [copy, ...copy.querySelectorAll<HTMLElement>('*')]];
    const pictures: Promise<void>[] = [];
    const layer = document.createElement('div');
    layer.className = 'window__bars';
    was.forEach((from, i) => {
      const to = now[i]!;
      if (from instanceof HTMLInputElement) {
        to.setAttribute('value', from.value);
        to.toggleAttribute('checked', from.checked);
      } else if (from instanceof HTMLTextAreaElement) {
        to.textContent = from.value;
      } else if (from instanceof HTMLImageElement && from.src) {
        pictures.push(dataUrl(from.src).then((d) => to.setAttribute('src', d)));
      } else if (from instanceof HTMLCanvasElement) {
        const img = document.createElement('img');
        img.src = from.toDataURL();
        img.className = from.className;
        img.style.cssText = `${from.style.cssText};width:${from.clientWidth}px;height:${from.clientHeight}px`;
        to.replaceWith(img);
      } else if (from instanceof HTMLIFrameElement) {
        const blank = document.createElement('div');
        blank.className = from.className;
        blank.style.cssText = 'background:#fff;flex:1';
        to.replaceWith(blank);
      }
      const inline = from.getAttribute('style');
      if (inline?.includes('url(')) {
        pictures.push(inlined(inline, document.baseURI).then((s) => to.setAttribute('style', s)));
      }
      const drawn = bars(from, el);
      if (drawn.length) {
        const pad = getComputedStyle(from);
        to.style.overflow = 'hidden';
        to.style.paddingRight = `${parseFloat(pad.paddingRight) + from.offsetWidth - from.clientWidth}px`;
        to.style.paddingBottom = `${parseFloat(pad.paddingBottom) + from.offsetHeight - from.clientHeight}px`;
        layer.append(...drawn);
      }
      if (from.scrollTop || from.scrollLeft) {
        to.style.overflow = 'hidden';
        for (const child of to.children) {
          (child as HTMLElement).style.translate = `${-from.scrollLeft}px ${-from.scrollTop}px`;
        }
      }
    });
    copy.querySelector('.window__bars')?.remove();
    copy.append(layer);
    const root = document.documentElement;
    const vite = document.querySelector<HTMLLinkElement>('link[rel="stylesheet"]');
    const [css] = await Promise.all([inlined(sheetText(), vite?.href ?? document.baseURI), ...pictures]);

    const style = document.createElement('style');
    style.textContent = `${css.replace(/:root/g, '.snapshot-root')}\n.snapshot-root,.snapshot-root *{animation:none!important}`;
    const page = document.createElement('div');
    page.className = 'snapshot-root desktop';
    page.dataset.appearance = root.dataset.appearance ?? 'blue';
    page.setAttribute('style', `background:none;width:${w}px;height:${h}px;font:13px "Lucida Grande",sans-serif`);
    page.append(style, copy);

    const density = window.devicePixelRatio || 1;
    // At its own size: the canvas does the enlarging, since Safari misplaces what scrolls or is
    // clipped inside a foreignObject that a viewBox has scaled.
    const svg =
      `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">` +
      `<foreignObject width="${w}" height="${h}">${new XMLSerializer().serializeToString(page)}</foreignObject></svg>`;
    const img = new Image();
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(w * density);
    canvas.height = Math.round(h * density);
    const c = canvas.getContext('2d');
    if (!c) return null;
    c.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas;
  } catch {
    return null;
  }
}
