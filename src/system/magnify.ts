/**
 * Dock magnification.
 *
 * The Aqua Dock does not just enlarge the tile under the pointer — neighbours swell
 * too, falling off smoothly with distance, so the row bulges like a lens. Scaling
 * only the hovered tile is the most common way a recreation gets this wrong.
 *
 * The second-most common way, and the one this project made, is to scale tiles *in
 * place*. A CSS transform does not affect layout, so neighbours stay put and the
 * grown tile overlaps them. The real Dock reflows: tiles get wider and push each
 * other apart, and the whole shelf grows.
 *
 * Both constants are measured off 10.0 with the Dock preferences slider at Max
 * (reference/README.md):
 *
 *   - The hovered icon goes from 58 px tall to 115 px on a fixed baseline — 2.0x,
 *     so the boost at the pointer is 1.0.
 *   - Adjacent tile centres go from 64 px apart to 123 px. Spacing between two
 *     tiles is 64·(sa+sb)/2, so the neighbour sits at 1.84.
 *
 * The falloff must be fitted in the same space the curve is evaluated in, which is
 * the *undeformed* layout — the neighbour is 64 px away there, not the 123 px it
 * ends up at. Solving 1 + exp(-64²/2f²) = 1.84 gives f ≈ 110. Fitting against the
 * deformed 123 px instead gives 208, which looks reasonable and then renders the
 * neighbours too small: the site measured 115 px of spacing where 10.0 has 123.
 *
 * The fit predicts 194 px across the two gaps from the tile two out to the tile
 * four out; the real Dock measures 187. Close enough to trust the curve.
 */

export const MAX_BOOST = 1.0;
/** Spread of the bulge, in undeformed pixels. Two tiles either side, and then some. */
export const FALLOFF = 110;

/** Gaussian falloff: 1 + boost at the pointer, decaying to 1 further away. */
export function tileScale(distance: number, maxBoost = MAX_BOOST, falloff = FALLOFF): number {
  const d = Math.abs(distance);
  return 1 + maxBoost * Math.exp(-(d * d) / (2 * falloff * falloff));
}

/**
 * Where tile `index` sits when nothing is magnified, measured from the centre of
 * the Dock.
 *
 * The curve is evaluated against these fixed positions rather than against the
 * tiles' live rectangles. Reading live rectangles while reflowing them is a
 * feedback loop — each frame moves the tiles the next frame measures — and it
 * oscillates. The Dock is centred and grows symmetrically, so its centre is the
 * one landmark that does not move.
 */
export function baseCentre(index: number, count: number, pitch: number): number {
  return (index - (count - 1) / 2) * pitch;
}
