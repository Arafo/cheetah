import { describe, it, expect } from 'vitest';
import {
  createGame, placeMines, reveal, toggleFlag, isWon, flagsUsed,
} from './engine';
import type { Game } from './engine';

/** Deterministic stand-in for Math.random so mine placement is reproducible. */
const sequence = (values: number[]) => {
  let i = 0;
  return () => values[i++ % values.length]!;
};

const mineAt = (game: Game, r: number, c: number) => {
  game.board[r]![c]!.mine = true;
};

const recount = (game: Game) => {
  for (let r = 0; r < game.rows; r++) {
    for (let c = 0; c < game.cols; c++) {
      let n = 0;
      for (const [dr, dc] of [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]] as const) {
        const rr = r + dr, cc = c + dc;
        if (rr >= 0 && rr < game.rows && cc >= 0 && cc < game.cols && game.board[rr]![cc]!.mine) n++;
      }
      game.board[r]![c]!.adjacent = n;
    }
  }
};

describe('createGame', () => {
  it('builds a board of the requested size', () => {
    const g = createGame(9, 9, 10);
    expect(g.board).toHaveLength(9);
    expect(g.board[0]).toHaveLength(9);
  });

  it('starts in the playing state with nothing revealed', () => {
    const g = createGame(5, 5, 3);
    expect(g.status).toBe('playing');
    expect(g.board.flat().some((c) => c.revealed)).toBe(false);
  });

  it('never asks for more mines than there are cells', () => {
    expect(createGame(3, 3, 99).mines).toBe(8);
  });
});

describe('placeMines', () => {
  it('places the requested number of mines', () => {
    const g = createGame(9, 9, 10);
    placeMines(g, 4, 4, sequence([0.1, 0.5, 0.9, 0.3]));
    expect(g.board.flat().filter((c) => c.mine)).toHaveLength(10);
  });

  it('never mines the first click', () => {
    const g = createGame(5, 5, 20);
    placeMines(g, 2, 2, sequence([0.1, 0.7, 0.4]));
    expect(g.board[2]![2]!.mine).toBe(false);
  });

  it('never mines the neighbours of the first click', () => {
    const g = createGame(6, 6, 25);
    placeMines(g, 3, 3, sequence([0.2, 0.6, 0.8]));
    for (const [dr, dc] of [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]] as const) {
      expect(g.board[3 + dr]![3 + dc]!.mine).toBe(false);
    }
  });

  it('computes adjacency counts', () => {
    const g = createGame(3, 3, 0);
    mineAt(g, 0, 0);
    recount(g);
    expect(g.board[1]![1]!.adjacent).toBe(1);
    expect(g.board[2]![2]!.adjacent).toBe(0);
  });
});

describe('reveal', () => {
  it('reveals a single numbered cell', () => {
    const g = createGame(3, 3, 0);
    mineAt(g, 0, 0);
    recount(g);
    reveal(g, 1, 1);
    expect(g.board[1]![1]!.revealed).toBe(true);
    expect(g.board[2]![2]!.revealed).toBe(false);
  });

  it('floods outward from an empty cell', () => {
    const g = createGame(3, 3, 0);
    mineAt(g, 0, 0);
    recount(g);
    reveal(g, 2, 2);
    expect(g.board[2]![1]!.revealed).toBe(true);
    expect(g.board[1]![2]!.revealed).toBe(true);
  });

  it('loses on a mine and exposes every mine', () => {
    const g = createGame(3, 3, 0);
    mineAt(g, 0, 0);
    mineAt(g, 2, 2);
    recount(g);
    reveal(g, 0, 0);
    expect(g.status).toBe('lost');
    expect(g.board[2]![2]!.revealed).toBe(true);
  });

  it('refuses to reveal a flagged cell', () => {
    const g = createGame(3, 3, 0);
    recount(g);
    toggleFlag(g, 1, 1);
    reveal(g, 1, 1);
    expect(g.board[1]![1]!.revealed).toBe(false);
  });

  it('does nothing once the game is over', () => {
    const g = createGame(3, 3, 0);
    mineAt(g, 0, 0);
    recount(g);
    reveal(g, 0, 0);
    expect(g.status).toBe('lost');

    // 2,2 is not a mine, so losing did not expose it; revealing now must be a no-op.
    reveal(g, 2, 2);
    expect(g.board[2]![2]!.revealed).toBe(false);
  });

  it('ignores out-of-bounds coordinates', () => {
    const g = createGame(3, 3, 0);
    recount(g);
    expect(() => reveal(g, -1, 5)).not.toThrow();
  });

  it('wins when every safe cell is revealed', () => {
    const g = createGame(2, 2, 0);
    mineAt(g, 0, 0);
    recount(g);
    reveal(g, 0, 1);
    reveal(g, 1, 0);
    reveal(g, 1, 1);
    expect(g.status).toBe('won');
  });
});

describe('toggleFlag', () => {
  it('flags and unflags', () => {
    const g = createGame(3, 3, 1);
    toggleFlag(g, 0, 0);
    expect(g.board[0]![0]!.flagged).toBe(true);
    toggleFlag(g, 0, 0);
    expect(g.board[0]![0]!.flagged).toBe(false);
  });

  it('refuses to flag a revealed cell', () => {
    const g = createGame(3, 3, 0);
    recount(g);
    reveal(g, 1, 1);
    toggleFlag(g, 1, 1);
    expect(g.board[1]![1]!.flagged).toBe(false);
  });

  it('counts flags in use', () => {
    const g = createGame(3, 3, 2);
    toggleFlag(g, 0, 0);
    toggleFlag(g, 0, 1);
    expect(flagsUsed(g)).toBe(2);
  });
});

describe('isWon', () => {
  it('is false while safe cells remain hidden', () => {
    const g = createGame(2, 2, 0);
    mineAt(g, 0, 0);
    recount(g);
    expect(isWon(g)).toBe(false);
  });
});
