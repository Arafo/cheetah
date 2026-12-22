import { describe, expect, it } from 'vitest';
import { bars } from './bars';

/** jsdom lays nothing out, so the sizes are given. */
function sized(el: HTMLElement, sizes: Record<string, number>, rect: [number, number, number, number]): HTMLElement {
  for (const [key, value] of Object.entries(sizes)) Object.defineProperty(el, key, { value, configurable: true });
  el.getBoundingClientRect = () => new DOMRect(...rect);
  return el;
}

function windowWith(scroller: Record<string, number>, grow = true): [HTMLElement, HTMLElement] {
  const el = sized(document.createElement('div'), {}, [100, 50, 300, 222]);
  if (grow) el.append(Object.assign(document.createElement('div'), { className: 'window__grow' }));
  const body = sized(document.createElement('div'), {
    offsetWidth: 300, offsetHeight: 200, clientWidth: 285, clientHeight: 200, scrollWidth: 285, scrollHeight: 200, scrollTop: 0, scrollLeft: 0, ...scroller,
  }, [100, 72, 300, 200]);
  el.append(body);
  return [body, el];
}

describe('bars', () => {
  it('draws nothing for what does not scroll', () => {
    expect(bars(...windowWith({ clientWidth: 300 }))).toEqual([]);
  });

  it('draws an empty gutter when everything fits', () => {
    const [bar] = bars(...windowWith({}));
    expect(bar!.dataset.empty).toBe('');
    expect(bar!.style.cssText).toContain('left: 285px');
    expect(bar!.style.height).toBe('200px');
    expect(bar!.children).toHaveLength(0);
  });

  it('stops short of the grow box and puts the thumb where the scroll is', () => {
    const at = (scrollTop: number) => {
      const [bar] = bars(...windowWith({ scrollHeight: 400, scrollTop }));
      return [bar!.style.height, (bar!.firstElementChild as HTMLElement).style.cssText];
    };
    expect(at(0)).toEqual(['185px', 'top: 16px; height: 77px;']);
    expect(at(200)).toEqual(['185px', 'top: 92px; height: 77px;']);
  });

  it('reaches the foot of a window that cannot be resized', () => {
    const [bar] = bars(...windowWith({ scrollHeight: 400 }, false));
    expect(bar!.style.height).toBe('200px');
  });

  it('fills the corner between two bars', () => {
    const drawn = bars(...windowWith({ clientHeight: 185, scrollHeight: 400, scrollWidth: 600 }));
    expect(drawn.map((b) => b.className)).toEqual(['bar bar--v', 'bar bar--h', 'bar bar--corner']);
  });
});
