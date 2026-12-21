import { h } from '../../../ui/aqua';
import { animate, BUTTON_BAR_FADE_MS, canAnimate, NAV_MS } from '../motion';
import { barButton } from './nav';
import type { BarButton } from './nav';

/** `UIRemoveControl removeButtonAnimationDuration`. */
const REMOVE_MS = 200;

export interface ButtonBar {
  el: HTMLElement;
  set(left?: BarButton, right?: BarButton): void;
}

/** The bar along the bottom of a list. Its buttons fade when they change. */
export function buttonBar(): ButtonBar {
  const el = h('div', { className: 'ios-buttonbar' });
  let shown: [BarButton?, BarButton?] = [];
  const looks = (specs: typeof shown) => JSON.stringify(specs.map((s) => s && [s.label, s.style, !!s.disabled]));
  return {
    el,
    set(left, right) {
      const same = looks([left, right]) === looks(shown);
      shown = [left, right];
      // The same buttons stay put, though what they do may have changed.
      if (same) return;
      for (const old of [...el.children] as HTMLElement[]) {
        old.inert = true;
        if (!canAnimate(el)) old.remove();
        else void animate(old, [{ opacity: 1 }, { opacity: 0 }], BUTTON_BAR_FADE_MS).then(() => old.remove());
      }
      [left, right].forEach((spec, i) => {
        if (!spec) return;
        const btn = barButton({ ...spec, onTap: () => shown[i]?.onTap() });
        btn.dataset.side = i ? 'right' : 'left';
        el.append(btn);
        void animate(btn, [{ opacity: 0 }, { opacity: 1 }], BUTTON_BAR_FADE_MS);
      });
    },
  };
}

/**
 * A row with the round red button. It asks first: the bar in the button turns
 * upright and Delete slides in, and a tap anywhere else takes it back.
 */
export function removable(content: HTMLElement, label: string, onDelete: () => void): HTMLElement {
  const minus = h('button', {
    className: 'ios-edit__control',
    attrs: { type: 'button', 'aria-label': `Delete ${label}`, 'aria-expanded': 'false' },
  }, [h('i')]);
  const del = h('button', { className: 'ios-edit__delete', text: 'Delete', attrs: { type: 'button' } });
  const row = h('div', { className: 'ios-edit' }, [minus, content, h('span', { className: 'ios-edit__slot' }, [del])]);

  // Mobile Safari sends no click for a tap on something plain, unless an element
  // around it is listening. The document does not count.
  let around: Element | Document = document;
  const ask = (on: boolean) => {
    if (on) around = row.closest('.ios-screen') ?? document;
    row.toggleAttribute('data-asking', on);
    minus.setAttribute('aria-expanded', String(on));
    if (on) around.addEventListener('click', elsewhere, true);
    else around.removeEventListener('click', elsewhere, true);
  };
  const elsewhere = (e: Event) => {
    if (!row.isConnected) return ask(false);
    if (del.contains(e.target as Node)) return;
    e.stopPropagation();
    e.preventDefault();
    ask(false);
  };
  minus.addEventListener('click', () => ask(true));
  del.addEventListener('click', () => {
    ask(false);
    row.inert = true;
    if (!canAnimate(row)) return onDelete();
    row.style.overflow = 'hidden';
    void animate(row, [{ height: `${row.offsetHeight}px` }, { height: '0px' }], REMOVE_MS).then(onDelete);
  });
  return row;
}

/** A row with the round green button, which does what the row does. */
export function insertable(content: HTMLElement): HTMLElement {
  const plus = h('button', {
    className: 'ios-edit__control ios-edit__control--add',
    attrs: { type: 'button', tabindex: '-1', 'aria-hidden': 'true' },
  });
  plus.addEventListener('click', () => content.click());
  return h('div', { className: 'ios-edit' }, [plus, content]);
}

/** Only what is on top can be reached, by touch, keyboard or screen reader. */
export function reach(host: HTMLElement): void {
  const layers = [...host.children] as HTMLElement[];
  const top = Math.max(...layers.map((el, i) => (el.matches('.ios-modal:not([data-leaving])') ? i : -1)));
  layers.forEach((el, i) => (el.inert = i < top || 'leaving' in el.dataset));
}

/** Takes a presented screen away at once, as the browser's Back does. */
export function removeModal(el: HTMLElement): void {
  const host = el.parentElement;
  el.remove();
  if (host) reach(host);
}

/** Brings up the keyboard. Phones only allow it while the tap is being handled. */
export function startTyping(view: HTMLElement): void {
  view.querySelector('input')?.focus({ preventScroll: true });
}

/** Slides a whole screen up over `host`; the result slides it away again. */
export function present(host: HTMLElement, el: HTMLElement): (instant?: boolean) => void {
  el.classList.add('ios-modal');
  host.append(el);
  reach(host);
  void animate(el, [{ transform: 'translateY(100%)' }, { transform: 'none' }], NAV_MS);
  return (instant = false) => {
    if (instant || !canAnimate(el)) return removeModal(el);
    el.dataset.leaving = 'true';
    reach(host);
    void animate(el, [{ transform: 'none' }, { transform: 'translateY(100%)' }], NAV_MS).then(() => el.remove());
  };
}

export interface FieldSpec {
  value: string;
  placeholder: string;
  type?: 'text' | 'tel' | 'email' | 'url';
  onInput?(value: string): void;
}

/** A line of text to type in, with the grey cross that empties it. */
export function textField(spec: FieldSpec): { el: HTMLElement; input: HTMLInputElement } {
  const plain = spec.type === 'email' || spec.type === 'url';
  const input = h('input', {
    className: 'ios-field__input',
    attrs: {
      // The keyboard is what differs; a real url field would refuse "apple.com".
      type: 'text',
      inputmode: spec.type ?? 'text',
      placeholder: spec.placeholder,
      'aria-label': spec.placeholder,
      autocomplete: 'off',
      autocorrect: 'off',
      autocapitalize: plain ? 'off' : 'words',
      spellcheck: 'false',
    },
  });
  input.value = spec.value;
  const clear = h('button', { className: 'ios-field__clear', attrs: { type: 'button', 'aria-label': 'Clear text' } });
  const el = h('div', { className: 'ios-field' }, [input, clear]);
  const changed = () => {
    el.dataset.empty = String(!input.value);
    spec.onInput?.(input.value);
  };
  el.dataset.empty = String(!input.value);
  input.addEventListener('input', changed);
  // Keeps the keyboard up.
  clear.addEventListener('pointerdown', (e) => e.preventDefault());
  clear.addEventListener('click', () => {
    input.value = '';
    changed();
    input.focus();
  });
  return { el, input };
}
