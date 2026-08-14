/**
 * Window motion.
 *
 * Aqua's character is as much movement as pixels: windows scale into existence and
 * get sucked into the Dock rather than blinking in and out. Everything here degrades
 * to an instant state change under `prefers-reduced-motion`.
 */

export function prefersReducedMotion(): boolean {
  return (
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/** jsdom has no Web Animations API; treat its absence as "animation unavailable". */
function canAnimate(el: HTMLElement): boolean {
  return typeof el.animate === 'function' && !prefersReducedMotion();
}

function settled(animation: Animation | null): Promise<void> {
  if (!animation) return Promise.resolve();
  return animation.finished.catch(() => undefined).then(() => undefined);
}

export function animateOpen(el: HTMLElement): Promise<void> {
  if (!canAnimate(el)) return Promise.resolve();
  return settled(
    el.animate(
      [
        { transform: 'scale(0.86)', opacity: 0 },
        { transform: 'scale(1)', opacity: 1 },
      ],
      { duration: 170, easing: 'cubic-bezier(0.2, 0.9, 0.3, 1)' },
    ),
  );
}

export function animateClose(el: HTMLElement): Promise<void> {
  if (!canAnimate(el)) return Promise.resolve();
  return settled(
    el.animate(
      [
        { transform: 'scale(1)', opacity: 1 },
        { transform: 'scale(0.92)', opacity: 0 },
      ],
      { duration: 120, easing: 'ease-in' },
    ),
  );
}

/**
 * The genie.
 *
 * A true genie warps the window through a funnel, which needs a mesh the DOM cannot
 * express. This approximates it the way it reads to the eye: the window narrows
 * horizontally far faster than it shortens, leans toward its Dock tile, and is drawn
 * down into it. `clip-path` does the funnelling; the transform does the travel.
 */
export function animateGenie(el: HTMLElement, target: DOMRect | null): Promise<void> {
  if (!canAnimate(el)) return Promise.resolve();

  const from = el.getBoundingClientRect();
  if (from.width === 0 || from.height === 0) return Promise.resolve();

  const destination = target ?? new DOMRect(from.left, window.innerHeight, from.width, 1);
  const dx = destination.left + destination.width / 2 - (from.left + from.width / 2);
  const dy = destination.top + destination.height / 2 - (from.top + from.height / 2);

  return settled(
    el.animate(
      [
        {
          transform: 'translate(0, 0) scale(1, 1)',
          clipPath: 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)',
          opacity: 1,
        },
        {
          transform: `translate(${dx * 0.45}px, ${dy * 0.5}px) scale(0.55, 0.78)`,
          clipPath: 'polygon(22% 0%, 78% 0%, 92% 100%, 8% 100%)',
          opacity: 0.92,
          offset: 0.55,
        },
        {
          transform: `translate(${dx}px, ${dy}px) scale(0.06, 0.22)`,
          clipPath: 'polygon(44% 0%, 56% 0%, 100% 100%, 0% 100%)',
          opacity: 0.15,
        },
      ],
      { duration: 340, easing: 'cubic-bezier(0.4, 0, 0.7, 0.35)' },
    ),
  );
}

/** The reverse, when a minimized window is restored from the Dock. */
export function animateUngenie(el: HTMLElement, source: DOMRect | null): Promise<void> {
  if (!canAnimate(el)) return Promise.resolve();

  const to = el.getBoundingClientRect();
  if (to.width === 0 || to.height === 0) return Promise.resolve();

  const origin = source ?? new DOMRect(to.left, window.innerHeight, to.width, 1);
  const dx = origin.left + origin.width / 2 - (to.left + to.width / 2);
  const dy = origin.top + origin.height / 2 - (to.top + to.height / 2);

  return settled(
    el.animate(
      [
        {
          transform: `translate(${dx}px, ${dy}px) scale(0.06, 0.22)`,
          clipPath: 'polygon(44% 0%, 56% 0%, 100% 100%, 0% 100%)',
          opacity: 0.15,
        },
        {
          transform: 'translate(0, 0) scale(1, 1)',
          clipPath: 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)',
          opacity: 1,
        },
      ],
      { duration: 300, easing: 'cubic-bezier(0.25, 0.6, 0.3, 1)' },
    ),
  );
}

/** The puff of smoke when something is dragged off the Dock. */
/** Cells in Dock.app's poof.pdf, and how long the whole burst takes. */
export const POOF_FRAMES = 5;
export const POOF_DURATION = 420;

export function poof(x: number, y: number): void {
  if (prefersReducedMotion()) return;

  const el = document.createElement('div');
  el.className = 'poof';
  el.style.left = `${x - 32}px`;
  el.style.top = `${y - 32}px`;
  document.body.append(el);

  const done = () => el.remove();
  if (typeof el.animate !== 'function') {
    setTimeout(done, POOF_DURATION);
    return;
  }

  // Step through the five cells rather than tween between them. `steps(5, end)`
  // holds each frame for a fifth of the run, which is how a flipbook reads; an
  // eased transform would slide the strip and show two frames at once.
  el.animate(
    [{ backgroundPosition: '0 0' }, { backgroundPosition: '0 -320px' }],
    { duration: POOF_DURATION, easing: `steps(${POOF_FRAMES}, end)` },
  ).finished.catch(() => undefined).then(done);
}

/* ------------------------------------------------------------- launch bounce */

/** One hop, in ms. */
export const BOUNCE_PERIOD = 620;
/** How far the icon leaves the shelf, in px. */
export const BOUNCE_HEIGHT = 44;

/**
 * The hop a Dock icon makes while its application starts.
 *
 * The shape matters more than the numbers: it is ballistic, not sinusoidal. An icon
 * leaves the shelf fast, hangs at the top, and drops back — `4h·t(1-t)`, a parabola,
 * whose velocity is zero exactly at the apex. Easing a sine (or worse, ease-in-out)
 * between two keyframes gives a floaty, weightless bounce that reads as wrong even
 * to someone who could not say why.
 *
 * Runs until stopped, because the real one runs until the app is up.
 */
export function bounceFrames(height = BOUNCE_HEIGHT, steps = 24): Keyframe[] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    return { transform: `translateY(${-(4 * height * t * (1 - t)).toFixed(2)}px)` };
  });
}

/**
 * Bounces `el` indefinitely. The caller stops it — `stopBounce` waits for the
 * current hop to land first, so the icon never freezes in mid-air.
 *
 * `el` should be the icon *inside* the tile, not the tile: the tile's own transform
 * carries Dock magnification, and animating it here would fight that.
 */
export function startBounce(el: HTMLElement): Animation | null {
  if (!canAnimate(el)) return null;
  return el.animate(bounceFrames(), {
    duration: BOUNCE_PERIOD,
    iterations: Infinity,
    easing: 'linear',
  });
}

/** Lets the hop in progress finish, then stops. Resolves once the icon has landed. */
export function stopBounce(animation: Animation | null): Promise<void> {
  if (!animation) return Promise.resolve();
  const elapsed = Number(animation.currentTime ?? 0);
  const remaining = BOUNCE_PERIOD - (elapsed % BOUNCE_PERIOD);
  return new Promise((resolve) => {
    setTimeout(() => {
      animation.cancel();
      resolve();
    }, remaining);
  });
}
