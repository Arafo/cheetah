/**
 * Dock magnification.
 *
 * The real Dock is a lens laid over the row, not a scale applied to each icon. Every
 * point of the row moves away from the pointer by
 *
 *     E · sin(π/2 · d/R)
 *
 * for a point `d` from it, up to `E` at `R`, three icons away; past that everything
 * keeps its size and is only pushed along. An icon is as big as the distance its two
 * edges end up apart. It was read off 10.0.3 with the pointer over the middle and over
 * the end of the row, edge by edge, and fits every icon to within a pixel.
 *
 * Two things follow for free: what is under the pointer stays under it, and the shelf
 * grows by twice `E` wherever the pointer is.
 */

/** How many icons to either side the lens reaches. */
export const REACH = 3;

/** Where a point `d` from the pointer goes, both in px, for icons of `size` grown to `large`. */
export function lens(d: number, size: number, large: number): number {
  const reach = REACH * size;
  // What makes the slope at the pointer, and so the icon there, `large / size`.
  const push = (Math.max(large, size) / size - 1) * reach * (2 / Math.PI);
  const t = Math.min(1, Math.max(-1, d / reach));
  return d + push * Math.sin((Math.PI / 2) * t);
}
