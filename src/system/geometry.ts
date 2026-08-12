export interface Rect { x: number; y: number; w: number; h: number; }
export interface Size { w: number; h: number; }
export type Edge = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';

const GRAB_STRIP = 80;
const CASCADE_STEP = 24;
const CASCADE_ORIGIN = 40;
const TITLE_BAR = 22;

export function clampToDesktop(rect: Rect, desktop: Size, menuBarHeight: number): Rect {
  const maxX = desktop.w - GRAB_STRIP;
  const minX = GRAB_STRIP - rect.w;
  const maxY = desktop.h - TITLE_BAR;
  return {
    ...rect,
    x: Math.min(maxX, Math.max(minX, rect.x)),
    y: Math.min(maxY, Math.max(menuBarHeight, rect.y)),
  };
}

export function cascadePosition(index: number, size: Size, desktop: Size, menuBarHeight: number) {
  const usableW = Math.max(1, desktop.w - size.w - CASCADE_ORIGIN);
  const usableH = Math.max(1, desktop.h - size.h - menuBarHeight - CASCADE_ORIGIN);
  const stepsX = Math.max(1, Math.floor(usableW / CASCADE_STEP));
  const stepsY = Math.max(1, Math.floor(usableH / CASCADE_STEP));
  const cycle = Math.min(stepsX, stepsY);
  const n = index % cycle;
  return {
    x: CASCADE_ORIGIN + n * CASCADE_STEP,
    y: menuBarHeight + CASCADE_ORIGIN + n * CASCADE_STEP,
  };
}

export function resizeRect(start: Rect, edge: Edge, dx: number, dy: number, min: Size): Rect {
  const movesWest = edge.includes('w');
  const movesNorth = edge.includes('n');
  const changesWidth = movesWest || edge.includes('e');
  const changesHeight = movesNorth || edge.includes('s');

  let w = changesWidth ? start.w + (movesWest ? -dx : dx) : start.w;
  let h = changesHeight ? start.h + (movesNorth ? -dy : dy) : start.h;

  w = Math.max(min.w, w);
  h = Math.max(min.h, h);

  const x = movesWest ? start.x + start.w - w : start.x;
  const y = movesNorth ? start.y + start.h - h : start.y;

  return { x, y, w, h };
}
