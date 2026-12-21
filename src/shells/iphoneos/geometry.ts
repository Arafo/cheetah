/**
 * The numbers SpringBoard lays itself out with. Each comes from the 1.1 binary:
 * `-[SBIconList originForIconAtX:Y:]`, `-[SBButtonBar reload]` and
 * `-[SBIconList scatter:]`.
 */
export const SCREEN_W = 320;
export const SCREEN_H = 480;
export const STATUS_H = 20;
export const DOCK_H = 91;
export const ICON_W = 59;
export const ICON_H = 74;
export const COLUMNS = 4;
export const ROWS = 4;

export interface Point {
  x: number;
  y: number;
}

/**
 * Rows share out whatever height the Dock leaves, floored and capped at 16. The
 * 1pt lift is not in that method; it was measured on the running system, where the
 * icon bitmaps match the screen exactly at y = 35 and 125 with a padding of 16.
 */
const LIST_H = SCREEN_H - STATUS_H - DOCK_H;
export const ROW_PADDING = Math.min(16, Math.floor((LIST_H - ROWS * ICON_H) / (ROWS + 1)));

export function iconOrigin(index: number): Point {
  const col = index % COLUMNS;
  const row = Math.floor(index / COLUMNS);
  return {
    x: 17 + 76 * col,
    y: STATUS_H - 1 + ROW_PADDING + row * (ICON_H + ROW_PADDING),
  };
}

/** Dock icons are spaced evenly, whatever their number, 11pt below the shelf's top. */
export function dockOrigin(index: number, count: number): Point {
  const gap = Math.round((SCREEN_W - ICON_W * count) / (count + 1));
  return { x: gap + index * (ICON_W + gap), y: SCREEN_H - DOCK_H + 11 };
}

/** Where an icon flies when an app opens: 320pt outward, along its angle from the centre. */
export function scatterOffset(index: number, count: number): Point {
  const rows = Math.max(1, Math.ceil(count / COLUMNS));
  const dx = (index % COLUMNS) - (COLUMNS - 1) / 2;
  const dy = Math.floor(index / COLUMNS) - (rows - 1) / 2;
  const angle = Math.atan(dy / dx);
  const side = dx < 0 ? -1 : 1;
  return {
    x: side * (Math.cos(angle) * 320 + 29),
    y: side * Math.sin(angle) * 320 + Math.sign(dy) * 37,
  };
}

/** Room kept under the screen for the Home button, in CSS pixels. */
export const CHIN_MIN = 60;

/** The largest scale at which the whole 3:2 screen and its Home button both fit. */
export function screenScale(viewportW: number, viewportH: number): number {
  return Math.max(0.1, Math.min(viewportW / SCREEN_W, (viewportH - CHIN_MIN) / SCREEN_H));
}
