import type { AppContext, AppInstance } from '../types';
import { h } from '../../ui/aqua';
import { runCommand } from './commands';

const PROMPT = 'rafa@cheetah ~ %';

export function mount(container: HTMLElement, ctx: AppContext): AppInstance {
  container.style.padding = '0';

  const output = h('div', { className: 'term__output' });
  const input = h('input', {
    className: 'term__input',
    attrs: { type: 'text', spellcheck: 'false', autocomplete: 'off', 'aria-label': 'Terminal input' },
  });

  const line = h('div', { className: 'term__line' }, [
    h('span', { className: 'term__prompt', text: PROMPT }),
    input,
  ]);

  const screen = h('div', { className: 'term' }, [output, line]);
  container.append(screen);

  const print = (text: string, className = '') => {
    output.append(h('div', { className: `term__row ${className}`.trim(), text }));
  };

  print('Last login: ' + new Date().toDateString());
  print("Type 'help' for a list of commands.");
  print('');

  const history: string[] = [];
  let cursor = 0;

  input.addEventListener('keydown', (e: KeyboardEvent) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (cursor > 0) input.value = history[--cursor] ?? '';
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      cursor = Math.min(history.length, cursor + 1);
      input.value = history[cursor] ?? '';
      return;
    }
    if (e.key !== 'Enter') return;

    const value = input.value;
    print(`${PROMPT} ${value}`, 'term__row--echo');
    input.value = '';

    if (value.trim()) {
      history.push(value);
      cursor = history.length;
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
  queueMicrotask(() => input.focus());

  return {
    unmount() {
      container.innerHTML = '';
      container.removeAttribute('style');
    },
  };
}
