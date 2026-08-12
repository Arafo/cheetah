export type Colour = 'w' | 'b';
export type PieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';
export interface Piece { type: PieceType; colour: Colour; }
export type Square = Piece | null;
export type Board = Square[][];

export interface Move {
  from: [number, number];
  to: [number, number];
  promotion?: PieceType;
}

export interface Position {
  board: Board;
  turn: Colour;
}

const BACK_RANK: PieceType[] = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];

export function initialPosition(): Position {
  const board: Board = Array.from({ length: 8 }, () => Array<Square>(8).fill(null));
  for (let c = 0; c < 8; c++) {
    board[0]![c] = { type: BACK_RANK[c]!, colour: 'b' };
    board[1]![c] = { type: 'p', colour: 'b' };
    board[6]![c] = { type: 'p', colour: 'w' };
    board[7]![c] = { type: BACK_RANK[c]!, colour: 'w' };
  }
  return { board, turn: 'w' };
}

const onBoard = (r: number, c: number) => r >= 0 && r < 8 && c >= 0 && c < 8;

const SLIDES: Record<'b' | 'r' | 'q', readonly (readonly [number, number])[]> = {
  b: [[-1, -1], [-1, 1], [1, -1], [1, 1]],
  r: [[-1, 0], [1, 0], [0, -1], [0, 1]],
  q: [[-1, -1], [-1, 1], [1, -1], [1, 1], [-1, 0], [1, 0], [0, -1], [0, 1]],
};

const KNIGHT_STEPS = [
  [-2, -1], [-2, 1], [-1, -2], [-1, 2],
  [1, -2], [1, 2], [2, -1], [2, 1],
] as const;

const KING_STEPS = SLIDES.q;

/** Moves ignoring whether they leave the mover's own king in check. */
function pseudoMoves(pos: Position, r: number, c: number): Move[] {
  const piece = pos.board[r]![c];
  if (!piece) return [];

  const moves: Move[] = [];
  const push = (tr: number, tc: number) => {
    if (!onBoard(tr, tc)) return false;
    const target = pos.board[tr]![tc];
    if (target && target.colour === piece.colour) return false;
    const promoting = piece.type === 'p' && (tr === 0 || tr === 7);
    moves.push({ from: [r, c], to: [tr, tc], ...(promoting ? { promotion: 'q' as const } : {}) });
    return !target;
  };

  if (piece.type === 'p') {
    const dir = piece.colour === 'w' ? -1 : 1;
    const start = piece.colour === 'w' ? 6 : 1;
    if (onBoard(r + dir, c) && !pos.board[r + dir]![c]) {
      push(r + dir, c);
      if (r === start && !pos.board[r + 2 * dir]![c]) push(r + 2 * dir, c);
    }
    for (const dc of [-1, 1]) {
      const tr = r + dir;
      const tc = c + dc;
      if (!onBoard(tr, tc)) continue;
      const target = pos.board[tr]![tc];
      if (target && target.colour !== piece.colour) push(tr, tc);
    }
    return moves;
  }

  if (piece.type === 'n') {
    for (const [dr, dc] of KNIGHT_STEPS) push(r + dr, c + dc);
    return moves;
  }

  if (piece.type === 'k') {
    for (const [dr, dc] of KING_STEPS) push(r + dr, c + dc);
    return moves;
  }

  for (const [dr, dc] of SLIDES[piece.type as 'b' | 'r' | 'q']) {
    let tr = r + dr;
    let tc = c + dc;
    while (push(tr, tc)) {
      tr += dr;
      tc += dc;
    }
  }
  return moves;
}

export function applyMove(pos: Position, move: Move): Position {
  const board = pos.board.map((row) => [...row]);
  const piece = board[move.from[0]]![move.from[1]]!;
  board[move.from[0]]![move.from[1]] = null;
  board[move.to[0]]![move.to[1]] = move.promotion
    ? { type: move.promotion, colour: piece.colour }
    : piece;
  return { board, turn: pos.turn === 'w' ? 'b' : 'w' };
}

function findKing(pos: Position, colour: Colour): [number, number] | null {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = pos.board[r]![c];
      if (piece && piece.type === 'k' && piece.colour === colour) return [r, c];
    }
  }
  return null;
}

export function isInCheck(pos: Position, colour: Colour): boolean {
  const king = findKing(pos, colour);
  if (!king) return false;
  const attacker: Position = { board: pos.board, turn: colour === 'w' ? 'b' : 'w' };
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = pos.board[r]![c];
      if (!piece || piece.colour === colour) continue;
      for (const move of pseudoMoves(attacker, r, c)) {
        if (move.to[0] === king[0] && move.to[1] === king[1]) return true;
      }
    }
  }
  return false;
}

/** Every move that does not leave the mover's own king in check. */
export function legalMoves(pos: Position): Move[] {
  const moves: Move[] = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = pos.board[r]![c];
      if (!piece || piece.colour !== pos.turn) continue;
      for (const move of pseudoMoves(pos, r, c)) {
        if (!isInCheck(applyMove(pos, move), pos.turn)) moves.push(move);
      }
    }
  }
  return moves;
}

export function movesFrom(pos: Position, r: number, c: number): Move[] {
  return legalMoves(pos).filter((m) => m.from[0] === r && m.from[1] === c);
}

export type Outcome = 'playing' | 'checkmate' | 'stalemate';

export function outcome(pos: Position): Outcome {
  if (legalMoves(pos).length > 0) return 'playing';
  return isInCheck(pos, pos.turn) ? 'checkmate' : 'stalemate';
}

const VALUE: Record<PieceType, number> = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 };

export function evaluate(pos: Position, forColour: Colour): number {
  let score = 0;
  for (const row of pos.board) {
    for (const piece of row) {
      if (!piece) continue;
      score += piece.colour === forColour ? VALUE[piece.type] : -VALUE[piece.type];
    }
  }
  return score;
}

/**
 * Two-ply search: pick the move whose best reply hurts least. Enough to punish
 * hanging a piece, which is all a desktop toy needs.
 */
export function chooseMove(pos: Position, random = Math.random): Move | null {
  const moves = legalMoves(pos);
  if (moves.length === 0) return null;

  let best: Move[] = [];
  let bestScore = -Infinity;

  for (const move of moves) {
    const after = applyMove(pos, move);
    const replies = legalMoves(after);

    let worst = evaluate(after, pos.turn);
    for (const reply of replies) {
      worst = Math.min(worst, evaluate(applyMove(after, reply), pos.turn));
    }
    if (replies.length === 0) {
      worst = isInCheck(after, after.turn) ? Infinity : 0;
    }

    if (worst > bestScore) {
      bestScore = worst;
      best = [move];
    } else if (worst === bestScore) {
      best.push(move);
    }
  }

  return best[Math.floor(random() * best.length)] ?? null;
}

export const FILES = 'abcdefgh';
export const square = (r: number, c: number): string => `${FILES[c]}${8 - r}`;
