/**
 * Dock magnification.
 *
 * The Aqua Dock does not just enlarge the tile under the pointer — neighbours swell
 * too, falling off smoothly with distance, so the row bulges like a lens. Scaling
 * only the hovered tile is the most common way a recreation gets this wrong.
 */

export const MAX_BOOST = 0.85;
/** Spread of the bulge, in pixels. Roughly two tiles either side. */
export const FALLOFF = 78;

/** Gaussian falloff: 1 + boost at the pointer, decaying to 1 further away. */
export function tileScale(distance: number, maxBoost = MAX_BOOST, falloff = FALLOFF): number {
  const d = Math.abs(distance);
  return 1 + maxBoost * Math.exp(-(d * d) / (2 * falloff * falloff));
}

/**
 * Tiles grow from their bottom edge, so a scaled tile also has to rise by half the
 * height it gained to stay seated on the shelf.
 */
export function tileLift(scale: number, tileSize: number): number {
  return ((scale - 1) * tileSize) / 2;
}
