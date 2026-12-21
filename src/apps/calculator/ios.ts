import type { AppInstance } from '../types';
import type { IOSAppContext } from '../../shells/iphoneos/types';
import { h } from '../../ui/aqua';
import { createCalculator } from './engine';
import type { Key } from './engine';

/** Row by row, as painted in CalculatorBackground.png. */
const KEYS: { key: Key; label: string }[] = [
  { key: 'm+', label: 'Memory add' }, { key: 'm-', label: 'Memory subtract' },
  { key: 'mr', label: 'Memory recall' }, { key: '÷', label: 'Divide' },
  { key: '7', label: '7' }, { key: '8', label: '8' }, { key: '9', label: '9' }, { key: '×', label: 'Multiply' },
  { key: '4', label: '4' }, { key: '5', label: '5' }, { key: '6', label: '6' }, { key: '+', label: 'Add' },
  { key: '1', label: '1' }, { key: '2', label: '2' }, { key: '3', label: '3' }, { key: '-', label: 'Subtract' },
  { key: '0', label: '0' }, { key: '.', label: 'Point' }, { key: 'c', label: 'Clear' }, { key: '=', label: 'Equals' },
];

const KEYBOARD: Record<string, Key> = {
  '*': '×', x: '×', '/': '÷', Enter: '=', Escape: 'c', Delete: 'c', ',': '.',
};

// Kept for as long as the page is, so the sum is still there when you come back.
const calculator = createCalculator();

export function mount(container: HTMLElement, _ctx: IOSAppContext): AppInstance {
  const digits = h('output', { className: 'calc__digits', attrs: { 'aria-live': 'polite' } });
  const memory = h('i', { className: 'calc__memory', attrs: { 'aria-hidden': 'true' } });

  const buttons = KEYS.map(({ key, label }) => {
    const btn = h('button', { attrs: { type: 'button', 'aria-label': label, 'data-key': key } });
    btn.addEventListener('click', () => {
      calculator.press(key);
      paint();
    });
    return btn;
  });

  function paint(): void {
    const { display, pending, memory: stored } = calculator.state();
    digits.textContent = display;
    // Long numbers shrink rather than run off the glass.
    digits.style.fontSize = display.length > 8 ? `${Math.floor(72 * (8 / display.length))}px` : '';
    memory.hidden = stored === 0;
    for (const btn of buttons) btn.dataset.pending = String(btn.dataset.key === pending);
  }

  const onKey = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const key = KEYBOARD[e.key] ?? (e.key as Key);
    if (!KEYS.some((k) => k.key === key)) return;
    e.preventDefault();
    calculator.press(key);
    paint();
  };
  window.addEventListener('keydown', onKey);

  paint();
  container.append(
    h('div', { className: 'calc' }, [
      h('div', { className: 'calc__lcd' }, [digits]),
      h('div', { className: 'calc__keys' }, buttons),
      memory,
    ]),
  );
  return {
    unmount() {
      window.removeEventListener('keydown', onKey);
      container.innerHTML = '';
    },
  };
}
