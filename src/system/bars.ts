/**
 * Apple's scroll bars drawn as boxes, for where the style sheet cannot dress the browser's:
 * inside the picture of a window (snapshot.ts), where Safari paints its own, and in Firefox,
 * which lets a page choose two colours and nothing else.
 */
/** A length of scroll bar, as `.bar` in aqua.css paints it. */
function bar(axis: 'v' | 'h', left: number, top: number, length: number, size: number, scroll: number, foot: number): HTMLElement {
  const el = document.createElement('i');
  const across = axis === 'v' ? 'width:15px;height' : 'height:15px;width';
  el.className = `bar bar--${axis}`;
  el.style.cssText = `left:${left}px;top:${top}px;${across}:${length - foot}px`;
  if (size <= length) {
    el.dataset.empty = '';
    return el;
  }
  if (foot) el.dataset.short = '';
  const run = length - foot - 32;
  const thumb = Math.max(34, Math.round((run * length) / size));
  const at = 16 + Math.round(((run - thumb) * scroll) / (size - length));
  const knob = document.createElement('b');
  knob.style.cssText = axis === 'v' ? `top:${at}px;height:${thumb}px` : `left:${at}px;width:${thumb}px`;
  el.append(knob);
  return el;
}

/** The scroll bars `from` shows, as boxes placed from the top left of the window `el`. */
export function bars(from: HTMLElement, el: HTMLElement): HTMLElement[] {
  const [box, home] = [from.getBoundingClientRect(), el.getBoundingClientRect()];
  const [left, top] = [box.left - home.left + from.clientLeft, box.top - home.top + from.clientTop];
  const [w, h] = [from.clientWidth, from.clientHeight];
  const tall = from.offsetWidth - w >= 15;
  const wide = from.offsetHeight - h >= 15;
  // The grow box takes the end of a bar that runs into the window's corner by itself.
  const corner = tall !== wide && !!el.querySelector(':scope > .window__grow') && home.bottom - box.bottom < 2 && home.right - box.right < 2;
  const out: HTMLElement[] = [];
  if (tall) out.push(bar('v', left + w, top, h, from.scrollHeight, from.scrollTop, corner && from.scrollHeight > h ? 15 : 0));
  if (wide) out.push(bar('h', left, top + h, w, from.scrollWidth, from.scrollLeft, corner && from.scrollWidth > w ? 15 : 0));
  if (tall && wide) {
    const box = document.createElement('i');
    box.className = 'bar bar--corner';
    box.style.cssText = `left:${left + w}px;top:${top + h}px`;
    out.push(box);
  }
  return out;
}

/** Past a bar that stops short of the grow box, the window's own surface. */
function foot(from: HTMLElement, el: HTMLElement): HTMLElement {
  const [box, home, look] = [from.getBoundingClientRect(), el.getBoundingClientRect(), getComputedStyle(from)];
  const cover = document.createElement('i');
  cover.className = 'bar bar--foot';
  const rows = box.height - 15;
  cover.style.cssText = `left:${box.right - home.left - 15}px;top:${box.top - home.top + rows}px`;
  cover.style.backgroundColor = look.backgroundColor;
  cover.style.backgroundImage = look.backgroundImage;
  cover.style.backgroundSize = look.backgroundSize;
  cover.style.backgroundPosition = `0 ${(parseFloat(look.backgroundPositionY) || 0) - rows}px`;
  return cover;
}

/**
 * Keeps those boxes over the browser's own bars, in a browser that has no others. They only
 * paint: the real bar underneath still takes the clicks and the drags.
 */
export function dressBars(el: HTMLElement): void {
  if (typeof CSS === 'undefined' || !CSS.supports || CSS.supports('selector(::-webkit-scrollbar)')) return;
  if (typeof ResizeObserver === 'undefined') return;
  const layer = document.createElement('div');
  layer.className = 'window__bars';
  layer.setAttribute('aria-hidden', 'true');
  el.append(layer);
  let due = 0;
  const paint = () => {
    due = 0;
    const scrollers = [...el.querySelectorAll<HTMLElement>('*')].filter((e) => !layer.contains(e) && !(e instanceof HTMLIFrameElement));
    layer.replaceChildren(...scrollers.flatMap((e) => {
      const drawn = bars(e, el);
      return drawn.length === 1 && drawn[0]!.dataset.short !== undefined ? [...drawn, foot(e, el)] : drawn;
    }));
  };
  const soon = () => { due ||= requestAnimationFrame(paint); };
  el.addEventListener('scroll', soon, { capture: true, passive: true });
  new ResizeObserver(soon).observe(el);
  new MutationObserver((changes) => { if (changes.some((c) => !layer.contains(c.target))) soon(); })
    .observe(el, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class', 'data-toolbar-hidden', 'data-minimized', 'hidden'] });
}
