export interface Cell {
  mine: boolean;
  revealed: boolean;
  flagged: boolean;
  adjacent: number;
}

export type Board = Cell[][];
export type GameStatus = 'playing' | 'won' | 'lost';

export interface Game {
  board: Board;
  status: GameStatus;
  rows: number;
  cols: number;
  mines: number;
}

const NEIGHBOURS = [
  [-1, -1], [-1, 0], [-1, 1],
  [0, -1], [0, 1],
  [1, -1], [1, 0], [1, 1],
] as const;

function emptyBoard(rows: number, cols: number): Board {
  return Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => ({
      mine: false,
      revealed: false,
      flagged: false,
      adjacent: 0,
    })),
  );
}

export function inBounds(game: Game, r: number, c: number): boolean {
  return r >= 0 && r < game.rows && c >= 0 && c < game.cols;
}

function countAdjacent(game: Game): void {
  for (let r = 0; r < game.rows; r++) {
    for (let c = 0; c < game.cols; c++) {
      let n = 0;
      for (const [dr, dc] of NEIGHBOURS) {
        if (inBounds(game, r + dr, c + dc) && game.board[r + dr]![c + dc]!.mine) n++;
      }
      game.board[r]![c]!.adjacent = n;
    }
  }
}

export function createGame(rows: number, cols: number, mines: number): Game {
  return {
    board: emptyBoard(rows, cols),
    status: 'playing',
    rows,
    cols,
    mines: Math.min(mines, rows * cols - 1),
  };
}

/**
 * Mines are placed after the first click, and never on it or its neighbours —
 * so the opening move always opens a region rather than ending the game.
 */
export function placeMines(game: Game, safeR: number, safeC: number, random = Math.random): void {
  const forbidden = new Set<string>([`${safeR},${safeC}`]);
  for (const [dr, dc] of NEIGHBOURS) forbidden.add(`${safeR + dr},${safeC + dc}`);

  const candidates: [number, number][] = [];
  for (let r = 0; r < game.rows; r++) {
    for (let c = 0; c < game.cols; c++) {
      if (!forbidden.has(`${r},${c}`)) candidates.push([r, c]);
    }
  }

  const count = Math.min(game.mines, candidates.length);
  for (let i = 0; i < count; i++) {
    const pick = i + Math.floor(random() * (candidates.length - i));
    const chosen = candidates[pick]!;
    candidates[pick] = candidates[i]!;
    candidates[i] = chosen;
    game.board[chosen[0]]![chosen[1]]!.mine = true;
  }

  game.mines = count;
  countAdjacent(game);
}

export function reveal(game: Game, r: number, c: number): void {
  if (game.status !== 'playing' || !inBounds(game, r, c)) return;
  const cell = game.board[r]![c]!;
  if (cell.revealed || cell.flagged) return;

  cell.revealed = true;

  if (cell.mine) {
    game.status = 'lost';
    for (const row of game.board) for (const x of row) if (x.mine) x.revealed = true;
    return;
  }

  // Flood fill outward from any cell with no adjacent mines.
  if (cell.adjacent === 0) {
    for (const [dr, dc] of NEIGHBOURS) reveal(game, r + dr, c + dc);
  }

  if (isWon(game)) game.status = 'won';
}

export function toggleFlag(game: Game, r: number, c: number): void {
  if (game.status !== 'playing' || !inBounds(game, r, c)) return;
  const cell = game.board[r]![c]!;
  if (cell.revealed) return;
  cell.flagged = !cell.flagged;
}

export function isWon(game: Game): boolean {
  for (const row of game.board) {
    for (const cell of row) {
      if (!cell.mine && !cell.revealed) return false;
    }
  }
  return true;
}

export function flagsUsed(game: Game): number {
  let n = 0;
  for (const row of game.board) for (const cell of row) if (cell.flagged) n++;
  return n;
}
