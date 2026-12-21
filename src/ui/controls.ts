import { h } from './aqua';

/** Puts a control where the original had it, measured from the pane's top left corner. */
export function at<T extends HTMLElement>(el: T, x: number, y: number, width?: number): T {
  el.style.position = 'absolute';
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  if (width !== undefined) el.style.width = `${width}px`;
  return el;
}

/** Text that ends at `right`, as the name of the control after it. */
export function name(text: string, right: number, y: number): HTMLElement {
  const el = at(h('span', { className: 'name', text }), 0, y, right);
  el.style.textAlign = 'right';
  return el;
}

export function check(kind: 'checkbox' | 'radio', label: string, on: boolean, onChange?: (on: boolean) => void, group?: string): HTMLElement {
  const box = h('input', { attrs: { type: kind, 'aria-label': label, ...(group ? { name: group } : {}) } });
  box.checked = on;
  box.addEventListener('change', () => onChange?.(box.checked));
  return h('label', { className: 'check' }, [box, h('span', { text: label })]);
}

export function slider(label: string, range: { min: number; max: number; value: number }, onInput?: (value: number) => void): HTMLInputElement {
  const el = h('input', {
    attrs: { type: 'range', 'aria-label': label, min: String(range.min), max: String(range.max) },
  });
  el.value = String(range.value);
  el.addEventListener('input', () => onInput?.(Number(el.value)));
  return el;
}

/** The marks under a slider and the small words at their ends. */
export function scale(width: number, marks: number, words: string[]): HTMLElement {
  return h('div', { className: 'scale', style: { width: `${width}px` } }, [
    h('div', { className: 'ticks' }, Array.from({ length: marks }, () => h('i'))),
    h('div', { className: 'ends' }, words.map((text) => h('span', { text }))),
  ]);
}

export function rule(x: number, y: number, width: number): HTMLElement {
  return at(h('hr', { className: 'rule' }), x, y, width);
}

export interface Tab {
  title: string;
  render(): HTMLElement[];
}

/** A row of tabs on top of a raised pane. */
export function tabs(list: Tab[], height: number): HTMLElement {
  const pane = h('div', { className: 'tabs__pane', style: { height: `${height}px` }, attrs: { role: 'tabpanel' } });
  const bar = h('div', { className: 'tabs__bar', attrs: { role: 'tablist' } });
  const show = (n: number) => {
    [...bar.children].forEach((b, i) => b.setAttribute('aria-selected', String(i === n)));
    pane.replaceChildren(...list[n]!.render());
  };
  list.forEach((tab, i) => {
    const b = h('button', { className: 'tabs__tab', text: tab.title, attrs: { type: 'button', role: 'tab' } });
    b.addEventListener('click', () => show(i));
    bar.append(b);
  });
  show(0);
  return h('div', { className: 'tabs' }, [bar, pane]);
}
