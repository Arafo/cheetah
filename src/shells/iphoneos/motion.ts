/**
 * Durations, all in milliseconds, read out of SpringBoard 1.1 (see
 * reference/IPHONEOS.md) except NAV_MS, which is not a constant in the binary and
 * was matched by eye.
 */
export const LAUNCH_MS = 400;
export const SUSPEND_MS = 400;
export const UNSCATTER_MS = 470;
export const BUTTON_BAR_FADE_MS = 200;
export const NAV_MS = 350;

/** The scale the launch zoom starts from: `animateLaunchOfApplication:` passes 0.01. */
export const ZOOM_FROM = 0.01;

export function reducedMotion(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Runs keyframes and resolves when they finish. Resolves at once under reduced
 * motion, and in jsdom, which has no Web Animations.
 */
export function animate(
  el: Element,
  frames: Keyframe[],
  duration: number,
  easing = 'ease-in-out',
): Promise<void> {
  if (typeof el.animate !== 'function' || reducedMotion()) return Promise.resolve();
  return el
    .animate(frames, { duration, easing, fill: 'both' })
    .finished.then((a) => a.cancel())
    .catch(() => undefined);
}

/** False when there is nothing to wait for, so callers can finish synchronously. */
export function canAnimate(el: Element): boolean {
  return typeof el.animate === 'function' && !reducedMotion();
}
