import type { AppContext, AppInstance } from '../types';
import { h } from '../../ui/aqua';
import {
  initialPosition, movesFrom, applyMove, outcome, chooseMove, isInCheck, square,
} from './engine';
import type { Move, Position } from './engine';

const GLYPHS: Record<string, string> = {
  wk: '♔', wq: '♕', wr: '♖', wb: '♗', wn: '♘', wp: '♙',
  bk: '♚', bq: '♛', br: '♜', bb: '♝', bn: '♞', bp: '♟',
};

export function mount(container: HTMLElement, _ctx: AppContext): AppInstance {
  let pos: Position = initialPosition();
  let selected: [number, number] | null = null;
  let targets: Move[] = [];
  let thinking: ReturnType<typeof setTimeout> | null = null;

  const status = h('div', { className: 'chess__status' });
  const boardEl = h('div', { className: 'chess__board', attrs: { role: 'grid' } });

  const newGame = h('button', { className: 'btn-aqua', text: 'New game', attrs: { type: 'button' } });
  newGame.addEventListener('click', () => {
    if (thinking) clearTimeout(thinking);
    thinking = null;
    pos = initialPosition();
    selected = null;
    targets = [];
    paint();
  });

  function describe(): string {
    const result = outcome(pos);
    if (result === 'checkmate') return pos.turn === 'w' ? 'Black wins by checkmate.' : 'White wins by checkmate.';
    if (result === 'stalemate') return 'Stalemate.';
    const check = isInCheck(pos, pos.turn) ? ' — check' : '';
    return `${pos.turn === 'w' ? 'White' : 'Black'} to move${check}`;
  }

  function play(move: Move): void {
    pos = applyMove(pos, move);
    selected = null;
    targets = [];
    paint();

    if (pos.turn === 'b' && outcome(pos) === 'playing') {
      status.textContent = 'Black is thinking…';
      // Deferred so the player's move paints before the search blocks the thread.
      thinking = setTimeout(() => {
        const reply = chooseMove(pos);
        thinking = null;
        if (reply) {
          pos = applyMove(pos, reply);
          paint();
        }
      }, 220);
    }
  }

  function paint(): void {
    status.textContent = describe();

    boardEl.replaceChildren(
      ...pos.board.flatMap((row, r) =>
        row.map((piece, c) => {
          const cell = h('button', {
            className: 'chess__sq',
            attrs: {
              type: 'button',
              role: 'gridcell',
              'aria-label': `${square(r, c)}${piece ? ` ${piece.colour}${piece.type}` : ''}`,
            },
          });
          cell.dataset.sq = square(r, c);
          cell.dataset.shade = (r + c) % 2 === 0 ? 'light' : 'dark';
          if (piece) cell.textContent = GLYPHS[`${piece.colour}${piece.type}`] ?? '';

          if (selected && selected[0] === r && selected[1] === c) cell.dataset.selected = 'true';
          if (targets.some((m) => m.to[0] === r && m.to[1] === c)) cell.dataset.target = 'true';

          cell.addEventListener('click', () => {
            if (pos.turn !== 'w' || outcome(pos) !== 'playing') return;

            const move = targets.find((m) => m.to[0] === r && m.to[1] === c);
            if (move) {
              play(move);
              return;
            }
            if (piece && piece.colour === 'w') {
              selected = [r, c];
              targets = movesFrom(pos, r, c);
            } else {
              selected = null;
              targets = [];
            }
            paint();
          });

          return cell;
        }),
      ),
    );
  }

  container.append(
    h('div', { className: 'chess' }, [
      status,
      boardEl,
      h('div', { className: 'chess__controls' }, [newGame]),
    ]),
  );

  paint();

  return {
    unmount() {
      if (thinking) clearTimeout(thinking);
      container.innerHTML = '';
    },
  };
}
