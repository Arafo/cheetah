import { h } from '../../ui/aqua';
import { animate } from './motion';
import { clockParts, everyMinute } from './clock';
import { wallpaperUrl } from './wallpapers';
import type { PrefsStore } from '../../system/prefs';

export interface LockScreen {
  el: HTMLElement;
  destroy(): void;
}

/** The knob is 71pt wide in a 280pt well with 3pt of clearance at each end. */
const TRAVEL = 280 - 71 - 6;

/**
 * Slide to unlock. The knob has to reach the far end; let go early and it runs
 * back, which is the part everyone remembers. A keyboard or a screen reader
 * activates it like any button - the gesture is not a gate.
 */
export function createLockScreen(prefs: PrefsStore, onUnlock: () => void): LockScreen {
  const time = h('p', { className: 'ios-lock__time' });
  const date = h('p', { className: 'ios-lock__date' });
  const stop = everyMinute(() => {
    const now = new Date();
    time.textContent = clockParts(now, prefs.get()).time;
    date.textContent = now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  });

  const knob = h('button', {
    className: 'ios-slider__knob',
    attrs: { type: 'button', 'aria-label': 'Slide to unlock' },
  });
  const label = h('div', { className: 'ios-slider__label', text: 'slide to unlock' });
  const track = h('div', { className: 'ios-slider' }, [label, knob]);
  const top = h('div', { className: 'ios-lock__top' }, [time, date]);
  const bottom = h('div', { className: 'ios-lock__bottom' }, [track]);

  const el = h('div', { className: 'ios-lock' }, [top, bottom]);
  el.style.backgroundImage = `url("${wallpaperUrl(prefs.get().iosWallpaper)}")`;

  let startX = 0;
  let dragging = false;
  let at = 0;
  let done = false;

  const move = (x: number) => {
    at = x;
    knob.style.transform = x ? `translateX(${x}px)` : '';
    // The words fade as the knob covers them.
    label.style.opacity = String(Math.max(0, 1 - x / 90));
  };

  const unlock = () => {
    if (done) return;
    done = true;
    void Promise.all([
      animate(top, [{ transform: 'none' }, { transform: 'translateY(-120px)' }], 300),
      animate(bottom, [{ transform: 'none' }, { transform: 'translateY(100px)' }], 300),
      animate(el, [{ opacity: 1 }, { opacity: 0 }], 300, 'ease-in'),
    ]);
    onUnlock();
  };

  knob.addEventListener('pointerdown', (e: PointerEvent) => {
    dragging = true;
    startX = e.clientX - at;
    knob.setPointerCapture?.(e.pointerId);
  });
  knob.addEventListener('pointermove', (e: PointerEvent) => {
    if (!dragging) return;
    // Pointer coordinates are in page pixels and the whole screen is scaled.
    const scale = track.getBoundingClientRect().width / 280 || 1;
    move(Math.max(0, Math.min(TRAVEL, (e.clientX - startX) / scale)));
  });
  const release = () => {
    if (!dragging) return;
    dragging = false;
    if (at >= TRAVEL - 2) return unlock();
    const from = at;
    move(0);
    void animate(knob, [{ transform: `translateX(${from}px)` }, { transform: 'none' }], 200, 'ease-out');
  };
  knob.addEventListener('pointerup', release);
  knob.addEventListener('pointercancel', release);

  // `detail` is 0 when a click comes from a key press or assistive technology.
  knob.addEventListener('click', (e) => {
    if (e.detail === 0) unlock();
  });

  return {
    el,
    destroy() {
      stop();
      el.remove();
    },
  };
}
