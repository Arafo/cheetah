import { describe, it, expect } from 'vitest';
import {
  initialPosition, legalMoves, movesFrom, applyMove, isInCheck, outcome,
  chooseMove, evaluate, square,
} from './engine';
import type { Position, Piece, Board } from './engine';

const empty = (): Board => Array.from({ length: 8 }, () => Array<Piece | null>(8).fill(null));

const place = (board: Board, at: string, piece: Piece) => {
  const c = 'abcdefgh'.indexOf(at[0]!);
  const r = 8 - Number(at[1]);
  board[r]![c] = piece;
};

const pos = (turn: 'w' | 'b', setup: [string, Piece][]): Position => {
  const board = empty();
  for (const [at, piece] of setup) place(board, at, piece);
  return { board, turn };
};

const K = (colour: 'w' | 'b'): Piece => ({ type: 'k', colour });

describe('initialPosition', () => {
  it('gives White twenty opening moves', () => {
    expect(legalMoves(initialPosition())).toHaveLength(20);
  });

  it('sets White to move', () => {
    expect(initialPosition().turn).toBe('w');
  });

  it('places the back rank correctly', () => {
    const p = initialPosition();
    expect(p.board[7]![0]).toEqual({ type: 'r', colour: 'w' });
    expect(p.board[7]![4]).toEqual({ type: 'k', colour: 'w' });
  });
});

describe('pawns', () => {
  it('may advance one or two squares from the start', () => {
    const p = initialPosition();
    expect(movesFrom(p, 6, 4)).toHaveLength(2);
  });

  it('may only advance one square thereafter', () => {
    let p = initialPosition();
    p = applyMove(p, { from: [6, 4], to: [4, 4] });
    p = applyMove(p, { from: [1, 0], to: [3, 0] });
    expect(movesFrom(p, 4, 4)).toHaveLength(1);
  });

  it('captures diagonally', () => {
    const p = pos('w', [
      ['e4', { type: 'p', colour: 'w' }],
      ['d5', { type: 'p', colour: 'b' }],
      ['e1', K('w')], ['e8', K('b')],
    ]);
    const targets = movesFrom(p, 4, 4).map((m) => square(m.to[0], m.to[1]));
    expect(targets).toContain('d5');
  });

  it('cannot capture straight ahead', () => {
    const p = pos('w', [
      ['e4', { type: 'p', colour: 'w' }],
      ['e5', { type: 'p', colour: 'b' }],
      ['e1', K('w')], ['e8', K('b')],
    ]);
    expect(movesFrom(p, 4, 4)).toHaveLength(0);
  });

  it('promotes on the last rank', () => {
    const p = pos('w', [
      ['a7', { type: 'p', colour: 'w' }],
      ['e1', K('w')], ['h8', K('b')],
    ]);
    expect(movesFrom(p, 1, 0).every((m) => m.promotion === 'q')).toBe(true);
  });
});

describe('pieces', () => {
  it('gives a central knight eight moves', () => {
    const p = pos('w', [
      ['d4', { type: 'n', colour: 'w' }], ['e1', K('w')], ['e8', K('b')],
    ]);
    expect(movesFrom(p, 4, 3)).toHaveLength(8);
  });

  it('gives a corner knight two moves', () => {
    const p = pos('w', [
      ['a1', { type: 'n', colour: 'w' }], ['e1', K('w')], ['e8', K('b')],
    ]);
    expect(movesFrom(p, 7, 0)).toHaveLength(2);
  });

  it('slides a rook until it is blocked', () => {
    const p = pos('w', [
      ['a1', { type: 'r', colour: 'w' }],
      ['a5', { type: 'p', colour: 'w' }],
      ['e1', K('w')], ['e8', K('b')],
    ]);
    const targets = movesFrom(p, 7, 0).map((m) => square(m.to[0], m.to[1]));
    expect(targets).toContain('a4');
    expect(targets).not.toContain('a5');
    expect(targets).not.toContain('a6');
  });

  it('lets a rook capture the blocker if it is an enemy', () => {
    const p = pos('w', [
      ['a1', { type: 'r', colour: 'w' }],
      ['a5', { type: 'p', colour: 'b' }],
      ['e1', K('w')], ['e8', K('b')],
    ]);
    const targets = movesFrom(p, 7, 0).map((m) => square(m.to[0], m.to[1]));
    expect(targets).toContain('a5');
    expect(targets).not.toContain('a6');
  });
});

describe('check', () => {
  it('detects a rook check', () => {
    const p = pos('w', [
      ['e1', K('w')], ['e8', { type: 'r', colour: 'b' }], ['a8', K('b')],
    ]);
    expect(isInCheck(p, 'w')).toBe(true);
  });

  it('reports no check when nothing attacks the king', () => {
    expect(isInCheck(initialPosition(), 'w')).toBe(false);
  });

  it('forbids a move that leaves the king in check', () => {
    const p = pos('w', [
      ['e1', K('w')],
      ['e2', { type: 'b', colour: 'w' }],
      ['e8', { type: 'r', colour: 'b' }],
      ['a8', K('b')],
    ]);
    // The bishop is pinned: no bishop move is legal.
    expect(movesFrom(p, 6, 4)).toHaveLength(0);
  });

  it('requires the king to escape check', () => {
    const p = pos('w', [
      ['e1', K('w')], ['e8', { type: 'r', colour: 'b' }], ['a8', K('b')],
    ]);
    for (const move of legalMoves(p)) {
      expect(isInCheck(applyMove(p, move), 'w')).toBe(false);
    }
  });
});

describe('outcome', () => {
  it('is playing from the start', () => {
    expect(outcome(initialPosition())).toBe('playing');
  });

  it('detects back-rank checkmate', () => {
    const p = pos('w', [
      ['h1', K('w')],
      ['g2', { type: 'p', colour: 'w' }],
      ['h2', { type: 'p', colour: 'w' }],
      ['a1', { type: 'r', colour: 'b' }],
      ['a8', K('b')],
    ]);
    expect(outcome(p)).toBe('checkmate');
  });

  it('detects stalemate', () => {
    const p = pos('w', [
      ['h1', K('w')],
      ['f2', { type: 'q', colour: 'b' }],
      ['a8', K('b')],
    ]);
    expect(outcome(p)).toBe('stalemate');
  });
});

describe('evaluate', () => {
  it('is balanced at the start', () => {
    expect(evaluate(initialPosition(), 'w')).toBe(0);
  });

  it('favours the side with more material', () => {
    const p = pos('w', [
      ['e1', K('w')], ['d1', { type: 'q', colour: 'w' }], ['e8', K('b')],
    ]);
    expect(evaluate(p, 'w')).toBeGreaterThan(0);
  });
});

describe('chooseMove', () => {
  it('returns a legal move', () => {
    const p = initialPosition();
    const move = chooseMove(p, () => 0)!;
    const legal = legalMoves(p).map((m) => JSON.stringify(m));
    expect(legal).toContain(JSON.stringify(move));
  });

  it('returns null when there are no moves', () => {
    const p = pos('w', [
      ['h1', K('w')], ['f2', { type: 'q', colour: 'b' }], ['a8', K('b')],
    ]);
    expect(chooseMove(p, () => 0)).toBeNull();
  });

  it('takes a free queen', () => {
    const p = pos('w', [
      ['e1', K('w')],
      ['a1', { type: 'r', colour: 'w' }],
      ['a7', { type: 'q', colour: 'b' }],
      ['h8', K('b')],
    ]);
    const move = chooseMove(p, () => 0)!;
    expect(square(move.to[0], move.to[1])).toBe('a7');
  });

  it('declines to hang a rook for nothing', () => {
    const p = pos('w', [
      ['e1', K('w')],
      ['d4', { type: 'r', colour: 'w' }],
      ['h4', { type: 'r', colour: 'b' }],
      ['h8', K('b')],
    ]);
    const move = chooseMove(p, () => 0)!;
    // Moving onto h4's rank guarded by the enemy rook loses material; the engine
    // should not volunteer the rook when quiet squares are available.
    const after = applyMove(p, move);
    expect(evaluate(after, 'w')).toBeGreaterThanOrEqual(0);
  });
});

describe('square', () => {
  it('names algebraic coordinates', () => {
    expect(square(7, 0)).toBe('a1');
    expect(square(0, 7)).toBe('h8');
  });
});
