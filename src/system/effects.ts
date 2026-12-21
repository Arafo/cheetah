/**
 * Window motion.
 *
 * Windows in 10.0 open and close at once; what moves is a window going into the Dock, an
 * icon while its application starts, and the puff when something is thrown away.
 * Everything here degrades to an instant change under `prefers-reduced-motion`.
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

/* -------------------------------------------------------------------- genie */

/** How long a window takes to go down into the Dock, or to come back. */
export const GENIE_MS = 580;
/** The sides are fully drawn in by here, and the slide starts here, of the whole. */
const PINCHED_BY = 0.45;
const SLIDES_FROM = 0.28;

export interface GenieRow {
  /** Which row of the window is drawn, from its top. */
  row: number;
  left: number;
  right: number;
}

/**
 * Where the row of the window at screen height `y` is drawn, `t` of the way down.
 *
 * Measured frame by frame off 10.0, with Shift held to slow it: the window is never
 * squashed. Its sides first bend to a cosine that runs from the window's edges, at its
 * top, to the edges of its place in the Dock, and then it slides down between them.
 * Null where the window does not reach.
 */
export function genieRow(from: DOMRect, to: DOMRect, y: number, t: number): GenieRow | null {
  const pinch = 0.5 - Math.cos(Math.PI * Math.min(1, t / PINCHED_BY)) / 2;
  const slide = Math.max(0, (t - SLIDES_FROM) / (1 - SLIDES_FROM)) * (to.bottom - from.top);
  const row = y - from.top - slide;
  if (row < 0 || row >= from.height || y > to.bottom) return null;
  const down = Math.min(1, Math.max(0, (y - from.top) / Math.max(1, to.top - from.top)));
  const bend = pinch * (0.5 - Math.cos(Math.PI * down) / 2);
  return {
    row,
    left: from.left + (to.left - from.left) * bend,
    right: from.right + (to.right - from.right) * bend,
  };
}

/** Kept from the way down, because a window in the Dock cannot be photographed. */
const pictures = new WeakMap<HTMLElement, HTMLCanvasElement>();

export async function playGenie(
  el: HTMLElement,
  picture: HTMLCanvasElement | null,
  target: DOMRect | null,
  down: boolean,
): Promise<void> {
  if (picture) pictures.set(el, picture);
  const shot = picture ?? pictures.get(el);
  if (!shot || !canAnimate(el)) return;

  const at = { x: parseFloat(el.style.left), y: parseFloat(el.style.top) };
  const from = new DOMRect(at.x, at.y, parseFloat(el.style.width), parseFloat(el.style.height));
  const to = target ?? new DOMRect(from.left + from.width / 2 - 32, window.innerHeight - 69, 64, 64);

  const density = window.devicePixelRatio || 1;
  const canvas = document.createElement('canvas');
  canvas.className = 'genie';
  canvas.width = window.innerWidth * density;
  canvas.height = window.innerHeight * density;
  const c = canvas.getContext('2d')!;
  (el.parentElement ?? document.body).append(canvas);
  el.style.visibility = 'hidden';

  const paint = (t: number) => {
    c.clearRect(0, 0, canvas.width, canvas.height);
    const scale = shot.height / from.height;
    for (let py = Math.floor(from.top * density); py < to.bottom * density; py++) {
      const r = genieRow(from, to, py / density, t);
      if (!r) continue;
      c.drawImage(
        shot,
        0, Math.min(shot.height - 1, r.row * scale), shot.width, 1,
        r.left * density, py, (r.right - r.left) * density, 1,
      );
    }
  };

  // Shift slows it down, as it did.
  const length = GENIE_MS * (shiftHeld ? 7 : 1);
  await new Promise<void>((done) => {
    let start = 0;
    const step = (now: number) => {
      start ||= now;
      const t = Math.min(1, (now - start) / length);
      paint(down ? t : 1 - t);
      if (t < 1) requestAnimationFrame(step);
      else done();
    };
    paint(down ? 0 : 1);
    requestAnimationFrame(step);
  });
  el.style.visibility = '';
  canvas.remove();
}

let shiftHeld = false;
if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', (e) => (shiftHeld = e.shiftKey), true);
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
export const BOUNCE_PERIOD = 690;
/**
 * How far the icon leaves the shelf, in hundredths of its own height: 17px for one of 64
 * at rest, 29px for one magnified to 115.
 */
export const BOUNCE_HEIGHT = 26.5;

/**
 * The hop a Dock icon makes while its application starts.
 *
 * The shape matters more than the numbers: it is ballistic, not sinusoidal. An icon
 * leaves the shelf fast, hangs at the top, and drops back - `4h·t(1-t)`, a parabola,
 * whose velocity is zero exactly at the apex. Easing a sine (or worse, ease-in-out)
 * between two keyframes gives a floaty, weightless bounce that reads as wrong even
 * to someone who could not say why.
 *
 * Runs until stopped, because the real one runs until the app is up.
 */
export function bounceFrames(height = BOUNCE_HEIGHT, steps = 24): Keyframe[] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    return { transform: `translateY(${-(4 * height * t * (1 - t)).toFixed(2)}%)` };
  });
}

/**
 * Bounces `el` indefinitely. The caller stops it - `stopBounce` waits for the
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
