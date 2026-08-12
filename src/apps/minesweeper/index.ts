import type { AppContext, AppInstance } from '../types';
import { h } from '../../ui/aqua';
import { createGame, placeMines, reveal, toggleFlag, flagsUsed } from './engine';
import type { Game } from './engine';

const ROWS = 9;
const COLS = 9;
const MINES = 10;
const NUMBER_COLOURS = ['', '#1f5fa8', '#2f7d32', '#c2483c', '#4e3880', '#8a5a1a', '#1a7c7c', '#333', '#777'];

export function mount(container: HTMLElement, _ctx: AppContext): AppInstance {
  let game: Game = createGame(ROWS, COLS, MINES);
  let seeded = false;

  const status = h('span', { className: 'mine__status' });
  const counter = h('span', { className: 'mine__counter' });
  const grid = h('div', { className: 'mine__grid', attrs: { role: 'grid' } });

  const face = h('button', {
    className: 'mine__face',
    text: '☺',
    attrs: { type: 'button', 'aria-label': 'New game' },
  });
  face.addEventListener('click', () => reset());

  function reset(): void {
    game = createGame(ROWS, COLS, MINES);
    seeded = false;
    paint();
  }

  function paint(): void {
    counter.textContent = `Mines ${Math.max(0, game.mines - flagsUsed(game))}`;
    face.textContent = game.status === 'lost' ? '☹' : game.status === 'won' ? '☻' : '☺';
    status.textContent =
      game.status === 'won' ? 'You cleared it.' :
      game.status === 'lost' ? 'Boom.' : '';

    grid.replaceChildren(
      ...game.board.flatMap((row, r) =>
        row.map((cell, c) => {
          const btn = h('button', {
            className: 'mine__cell',
            attrs: { type: 'button', role: 'gridcell' },
          });
          btn.dataset.r = String(r);
          btn.dataset.c = String(c);
          btn.dataset.revealed = String(cell.revealed);

          if (cell.flagged && !cell.revealed) {
            btn.textContent = '⚑';
            btn.style.color = '#c2483c';
            btn.setAttribute('aria-label', `Flagged ${r},${c}`);
          } else if (!cell.revealed) {
            btn.setAttribute('aria-label', `Hidden ${r},${c}`);
          } else if (cell.mine) {
            btn.textContent = '✱';
            btn.style.color = '#000';
          } else if (cell.adjacent > 0) {
            btn.textContent = String(cell.adjacent);
            btn.style.color = NUMBER_COLOURS[cell.adjacent] ?? '#333';
          }

          btn.addEventListener('click', () => {
            if (!seeded) {
              placeMines(game, r, c);
              seeded = true;
            }
            reveal(game, r, c);
            paint();
          });

          btn.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            toggleFlag(game, r, c);
            paint();
          });

          return btn;
        }),
      ),
    );
  }

  container.append(
    h('div', { className: 'mine' }, [
      h('div', { className: 'mine__bar' }, [counter, face, status]),
      grid,
      h('p', {
        className: 'mine__hint',
        text: 'Click to reveal · right-click to flag',
      }),
    ]),
  );

  paint();

  return {
    unmount() {
      container.innerHTML = '';
    },
  };
}
