export interface ElementSpec {
  className?: string;
  text?: string;
  attrs?: Record<string, string>;
  style?: Partial<CSSStyleDeclaration>;
}

/**
 * Minimal element builder. Uses textContent rather than innerHTML throughout, so
 * content from cv.ts can never be interpreted as markup.
 */
export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  spec: ElementSpec = {},
  children: (Node | null)[] = [],
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (spec.className) el.className = spec.className;
  if (spec.text !== undefined) el.textContent = spec.text;
  if (spec.attrs) for (const [k, v] of Object.entries(spec.attrs)) el.setAttribute(k, v);
  if (spec.style) Object.assign(el.style, spec.style);
  for (const child of children) if (child) el.append(child);
  return el;
}

export function section(title: string, body: (Node | null)[]): HTMLElement {
  return h('section', { className: 'cv-section' }, [
    h('h2', { className: 'cv-section__title', text: title }),
    h('div', { className: 'cv-section__body' }, body),
  ]);
}

export function field(label: string, value: string): HTMLElement {
  return h('div', { className: 'cv-field' }, [
    h('span', { className: 'cv-field__label', text: label }),
    h('span', { className: 'cv-field__value', text: value }),
  ]);
}

export function linkRow(label: string, href: string, handle: string): HTMLElement {
  return h('div', { className: 'cv-link' }, [
    h('span', { className: 'cv-link__label', text: label }),
    h('a', {
      className: 'cv-link__anchor',
      text: handle,
      // External navigation from a window that owns an opener is a tab-nabbing
      // vector; both attributes are required, not decoration.
      attrs: { href, target: '_blank', rel: 'noopener noreferrer' },
    }),
  ]);
}

export function separator(): HTMLElement {
  return h('div', { className: 'cv-separator' });
}

export function aquaButton(
  label: string,
  onClick: () => void,
  opts: { isDefault?: boolean } = {},
): HTMLButtonElement {
  const btn = h('button', {
    className: `btn-aqua${opts.isDefault ? ' btn-aqua--default' : ''}`,
    text: label,
  });
  btn.addEventListener('click', onClick);
  return btn;
}
