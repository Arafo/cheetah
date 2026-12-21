import type { AppContext, AppInstance } from '../types';
import { h } from '../../ui/aqua';
import { runCommand } from './commands';

/** What tcsh said on a 10.0 that had not been given a name. */
const PROMPT = '[localhost:~] rafa% ';
const LETTER = 6;

export function mount(container: HTMLElement, ctx: AppContext): AppInstance {
  container.style.padding = '0';

  const output = h('div', { className: 'term__output' });
  const input = h('input', {
    className: 'term__input',
    attrs: { type: 'text', spellcheck: 'false', autocomplete: 'off', 'aria-label': 'Terminal input' },
  });

  const cursor = h('span', { className: 'term__cursor' });
  const line = h('div', { className: 'term__line' }, [
    h('span', { className: 'term__prompt', text: PROMPT }),
    input,
    cursor,
  ]);

  const place = () => {
    cursor.style.left = `${(PROMPT.length + (input.selectionStart ?? input.value.length)) * LETTER}px`;
  };
  for (const type of ['input', 'keyup', 'click', 'focus']) input.addEventListener(type, place);

  const screen = h('div', { className: 'term' }, [output, line]);
  container.append(screen);

  const print = (text: string, className = '') => {
    output.append(h('div', { className: `term__row ${className}`.trim(), text }));
  };

  print('Welcome to Darwin!');
  print("Type 'help' for a list of commands.");
  print('');

  const history: string[] = [];
  let at = 0;

  input.addEventListener('keydown', (e: KeyboardEvent) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (at > 0) input.value = history[--at] ?? '';
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      at = Math.min(history.length, at + 1);
      input.value = history[at] ?? '';
      return;
    }
    if (e.key !== 'Enter') return;

    const value = input.value;
    print(PROMPT + value, 'term__row--echo');
    input.value = '';
    place();

    if (value.trim()) {
      history.push(value);
      at = history.length;
    }

    const result = runCommand(value);

    if (result.action?.type === 'clear') {
      output.replaceChildren();
      return;
    }

    for (const l of result.lines) print(l);

    if (result.action?.type === 'open') {
      print(`Opening ${result.action.appId}…`);
      ctx.openApp(result.action.appId);
    }

    screen.scrollTop = screen.scrollHeight;
  });

  screen.addEventListener('click', () => input.focus());
  place();
  queueMicrotask(() => input.focus());
  ctx.window?.setTitle('/bin/tcsh  (ttyp1)');

  return {
    unmount() {
      container.innerHTML = '';
      container.removeAttribute('style');
    },
  };
}
