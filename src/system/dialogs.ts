import type { SheetSpec } from '../apps/types';
import { aquaButton, h } from '../ui/aqua';

/** Text, picture and buttons: the inside of every question the system asks. */
function question(spec: SheetSpec, answer: (button: string) => void): HTMLElement {
  const last = spec.buttons.length - 1;
  return h('div', { className: 'ask' }, [
    h('img', { className: 'ask__icon', attrs: { src: spec.icon ?? 'icons/caution.png', alt: '' } }),
    h('div', { className: 'ask__body' }, [
      h('p', { className: spec.info ? 'ask__text ask__text--strong' : 'ask__text', text: spec.text }),
      spec.info ? h('p', { className: 'ask__info', text: spec.info }) : null,
    ]),
    h('div', { className: 'ask__buttons' }, spec.buttons.map((b, i) =>
      aquaButton(b, () => answer(b), { isDefault: i === last }))),
  ]);
}

/** Return presses the default button and Escape the first. Returns how to stop listening. */
function keys(spec: SheetSpec, answer: (button: string) => void): () => void {
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== 'Enter' && e.key !== 'Escape') return;
    e.preventDefault();
    e.stopPropagation();
    answer(e.key === 'Enter' ? spec.buttons.at(-1)! : spec.buttons[0]!);
  };
  document.addEventListener('keydown', onKey, true);
  return () => document.removeEventListener('keydown', onKey, true);
}

/** A question of the whole system's. Nothing else can be used until it is answered. */
export function askModal(desktop: HTMLElement, spec: SheetSpec): Promise<string> {
  return new Promise((resolve) => {
    const menubar = desktop.querySelector<HTMLElement>('.menubar');
    const answer = (button: string) => {
      stop();
      layer.remove();
      if (menubar) delete menubar.dataset.modal;
      resolve(button);
    };
    const stop = keys(spec, answer);
    const box = h('div', { className: 'dialog', attrs: { role: 'alertdialog', 'aria-label': spec.text } }, [
      h('div', { className: 'dialog__bar' }),
      question(spec, answer),
    ]);
    const layer = h('div', { className: 'dialog-layer' }, [box]);
    if (menubar) menubar.dataset.modal = 'true';
    desktop.append(layer);
    box.querySelector<HTMLElement>('.btn-aqua--default')?.focus({ preventScroll: true });
  });
}

const SHEET_MS = 200;

/** A question of one window's: it slides out from under the title bar and stays there. */
export function askSheet(win: HTMLElement, spec: SheetSpec): Promise<string> {
  win.querySelector('.sheet-slot')?.remove();
  return new Promise((resolve) => {
    let answered = false;
    const answer = (button: string) => {
      if (answered) return;
      answered = true;
      stop();
      const done = () => {
        slot.remove();
        resolve(button);
      };
      const out = slide('reverse');
      if (out) void out.finished.catch(() => undefined).then(done);
      else done();
    };
    const stop = keys(spec, answer);
    const sheet = h('div', { className: 'sheet', attrs: { role: 'alertdialog', 'aria-label': spec.text } }, [question(spec, answer)]);
    const slot = h('div', { className: 'sheet-slot' }, [sheet]);
    const slide = (direction: PlaybackDirection) =>
      (typeof sheet.animate === 'function' && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
        ? sheet.animate([{ transform: 'translateY(-100%)' }, { transform: 'none' }], { duration: SHEET_MS, direction, fill: 'both' })
        : null);
    win.append(slot);
    slide('normal');
    sheet.querySelector<HTMLElement>('.btn-aqua--default')?.focus({ preventScroll: true });
  });
}
