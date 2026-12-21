import { h } from '../../../ui/aqua';
import { animate, canAnimate } from '../motion';

export function switchControl(label: string, on: boolean, onChange: (on: boolean) => void): HTMLElement {
  const el = h('button', {
    className: 'ios-switch',
    attrs: { type: 'button', role: 'switch', 'aria-checked': String(on), 'aria-label': label },
  }, [
    h('span', { className: 'ios-switch__strip' }, [
      h('b', { text: 'ON' }),
      h('i'),
      h('em', { text: 'OFF' }),
    ]),
  ]);
  el.addEventListener('click', () => {
    const next = el.getAttribute('aria-checked') !== 'true';
    el.setAttribute('aria-checked', String(next));
    onChange(next);
  });
  return el;
}

/** Scaled screen, unscaled pointer: every drag has to divide by this. */
const scaleOf = (el: HTMLElement) => el.getBoundingClientRect().width / (el.offsetWidth || 1) || 1;

export function slider(label: string, value: number, onChange: (v: number) => void): HTMLElement {
  const fill = h('i', { className: 'ios-uislider__fill' });
  const knob = h('i', { className: 'ios-uislider__knob' });
  const el = h('div', {
    className: 'ios-uislider',
    attrs: { role: 'slider', tabindex: '0', 'aria-label': label, 'aria-valuemin': '0', 'aria-valuemax': '100' },
  }, [fill, knob]);
  let at = value;
  const paint = () => {
    el.style.setProperty('--at', String(at));
    el.setAttribute('aria-valuenow', String(Math.round(at * 100)));
  };
  const set = (v: number) => {
    at = Math.max(0, Math.min(1, v));
    paint();
    onChange(at);
  };
  const fromPointer = (e: PointerEvent) => {
    const box = el.getBoundingClientRect();
    const inset = 11.5 * scaleOf(el);
    set((e.clientX - box.left - inset) / (box.width - 2 * inset));
  };
  el.addEventListener('pointerdown', (e) => {
    el.setPointerCapture?.(e.pointerId);
    el.dataset.down = 'true';
    fromPointer(e);
  });
  el.addEventListener('pointermove', (e) => {
    if (el.dataset.down) fromPointer(e);
  });
  const up = () => delete el.dataset.down;
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
  el.addEventListener('keydown', (e) => {
    const step = { ArrowRight: 0.05, ArrowUp: 0.05, ArrowLeft: -0.05, ArrowDown: -0.05 }[e.key];
    if (step === undefined) return;
    e.preventDefault();
    set(at + step);
  });
  paint();
  return el;
}

export function segmented(labels: string[], index: number, onChange: (i: number) => void): HTMLElement {
  const buttons = labels.map((label, i) => {
    const btn = h('button', { text: label, attrs: { type: 'button', role: 'tab' } });
    btn.addEventListener('click', () => {
      select(i);
      onChange(i);
    });
    return btn;
  });
  const select = (i: number) => buttons.forEach((b, j) => b.setAttribute('aria-selected', String(i === j)));
  select(index);
  return h('div', { className: 'ios-segments', attrs: { role: 'tablist' } }, buttons);
}

export interface Tab {
  label: string;
  /** Artwork name; the stylesheet has both states of each. */
  icon: string;
}

export interface TabBar {
  el: HTMLElement;
  select(i: number): void;
}

export function tabBar(tabs: Tab[], onSelect: (i: number) => void): TabBar {
  const buttons = tabs.map((tab, i) => {
    const btn = h('button', { className: 'ios-tab', attrs: { type: 'button', role: 'tab' } }, [
      h('i', { attrs: { 'data-icon': tab.icon } }),
      h('span', { text: tab.label }),
    ]);
    btn.addEventListener('click', () => select(i));
    return btn;
  });
  const el = h('div', { className: 'ios-tabbar', attrs: { role: 'tablist' } }, buttons);
  const select = (i: number) => {
    buttons.forEach((b, j) => b.setAttribute('aria-selected', String(i === j)));
    onSelect(i);
  };
  return { el, select };
}

export type GlassColor = 'green' | 'red' | 'silver';

/** Clock's big buttons: a stretched bitmap with a white, shadowed title. */
export function glassButton(label: string, color: GlassColor, onTap: () => void): HTMLButtonElement {
  const btn = h('button', { className: 'ios-glass', text: label, attrs: { type: 'button' } });
  btn.dataset.color = color;
  btn.addEventListener('click', onTap);
  return btn;
}

export interface Wheel {
  el: HTMLElement;
  value(): number;
}

export interface WheelOptions {
  unit?: string;
  /** December is followed by January. */
  endless?: boolean;
  /** A row shown in blue, as today is. */
  marked?: number;
}

/** Turns of an endless wheel; it starts in the middle one. */
const TURNS = 15;

/** One column of a picker. Rows are 44pt and always come to rest on the bar. */
export function wheel(label: string, items: string[], start: number, { unit = '', endless = false, marked }: WheelOptions = {}): Wheel {
  const rows = endless ? Array.from({ length: TURNS }, () => items).flat() : items;
  const index = endless ? start + items.length * Math.floor(TURNS / 2) : start;
  let current = index;
  const list = h(
    'div',
    { className: 'ios-wheel__rows', attrs: { tabindex: '0', role: 'listbox', 'aria-label': label } },
    rows.map((text, i) => h('div', {
      text,
      attrs: { role: 'option', ...(i % items.length === marked ? { 'data-marked': '' } : {}) },
    })),
  );
  list.addEventListener('scroll', () => {
    current = Math.max(0, Math.min(rows.length - 1, Math.round(list.scrollTop / 44)));
  }, { passive: true });
  // Cannot scroll until it is on screen and has a height.
  requestAnimationFrame(() => {
    list.scrollTop = index * 44;
  });
  const el = h('div', { className: 'ios-wheel' }, [
    list,
    unit ? h('span', { className: 'ios-wheel__unit', text: unit }) : null,
  ]);
  if (unit) el.dataset.unit = unit;
  return { el, value: () => current % items.length };
}

export function picker(wheels: Wheel[]): HTMLElement {
  return h('div', { className: 'ios-picker' }, [
    ...wheels.map((w) => w.el),
    h('i', { className: 'ios-picker__frame' }),
  ]);
}

export interface SheetButton {
  label: string;
  style?: 'default' | 'destroy' | 'cancel';
  onTap?(): void;
}

const host = () => document.querySelector<HTMLElement>('.ios-screen') ?? document.body;

/** Slides up from the bottom edge over a dimmed screen. */
export function actionSheet(title: string, buttons: SheetButton[]): void {
  const panel = h('div', { className: 'ios-sheet', attrs: { role: 'dialog', 'aria-modal': 'true' } }, [
    title ? h('p', { text: title }) : null,
  ]);
  const veil = h('div', { className: 'ios-veil' }, [panel]);
  const close = () => {
    if (!canAnimate(panel)) return veil.remove();
    void animate(veil, [{ opacity: 1 }, { opacity: 0 }], 300);
    void animate(panel, [{ transform: 'none' }, { transform: 'translateY(100%)' }], 300).then(() => veil.remove());
  };
  for (const spec of buttons) {
    const btn = h('button', { text: spec.label, attrs: { type: 'button', 'data-style': spec.style ?? 'default' } });
    btn.addEventListener('click', () => {
      close();
      spec.onTap?.();
    });
    panel.append(btn);
  }
  host().append(veil);
  void animate(panel, [{ transform: 'translateY(100%)' }, { transform: 'none' }], 300, 'ease-out');
  void animate(veil, [{ backgroundColor: 'transparent' }, {}], 300);
}

/** The blue popup that lands in the middle of whatever you were doing. */
export function alertPopup(title: string, message: string, button = 'OK'): void {
  if (!document.querySelector('.ios-screen')) return;
  const ok = h('button', { text: button, attrs: { type: 'button' } });
  const box = h('div', { className: 'ios-alert', attrs: { role: 'alertdialog', 'aria-label': title } }, [
    h('h2', { text: title }),
    message ? h('p', { text: message }) : null,
    ok,
  ]);
  const veil = h('div', { className: 'ios-veil ios-veil--alert' }, [box]);
  ok.addEventListener('click', () => veil.remove());
  host().append(veil);
  void animate(
    box,
    [{ transform: 'scale(0.01)' }, { transform: 'scale(1.1)', offset: 0.6 }, { transform: 'scale(0.9)', offset: 0.8 }, { transform: 'none' }],
    300,
  );
}
