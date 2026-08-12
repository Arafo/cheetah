import { h } from '../../ui/aqua';

export interface LockScreen {
  el: HTMLElement;
  destroy(): void;
}

const UNLOCK_FRACTION = 0.6;

/**
 * Slide to unlock. Resolves `onUnlock` once the knob passes most of the track,
 * and is also operable from the keyboard — the gesture is the joke, not a gate.
 */
export function createLockScreen(onUnlock: () => void): LockScreen {
  const now = new Date();

  const knob = h('button', {
    className: 'ios-slider__knob',
    text: '▸',
    attrs: { type: 'button', 'aria-label': 'Slide to unlock' },
  });

  const track = h('div', { className: 'ios-slider' }, [
    knob,
    h('div', { className: 'ios-slider__label', text: 'slide to unlock' }),
  ]);

  const el = h('div', { className: 'ios-lock' }, [
    h('div', {}, [
      h('p', {
        className: 'ios-lock__time',
        text: now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
      }),
      h('p', {
        className: 'ios-lock__date',
        text: now.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' }),
      }),
    ]),
    track,
  ]);

  let startX = 0;
  let dragging = false;

  const settle = () => {
    knob.style.transform = '';
    dragging = false;
  };

  knob.addEventListener('pointerdown', (e: PointerEvent) => {
    dragging = true;
    startX = e.clientX;
    knob.setPointerCapture?.(e.pointerId);
  });

  knob.addEventListener('pointermove', (e: PointerEvent) => {
    if (!dragging) return;
    const travel = track.clientWidth - knob.offsetWidth - 6;
    const dx = Math.max(0, Math.min(travel, e.clientX - startX));
    knob.style.transform = `translateX(${dx}px)`;
    if (travel > 0 && dx >= travel * UNLOCK_FRACTION) {
      settle();
      onUnlock();
    }
  });

  const end = () => settle();
  knob.addEventListener('pointerup', end);
  knob.addEventListener('pointercancel', end);

  // Keyboard and assistive-tech path: a click or Enter unlocks outright.
  knob.addEventListener('click', () => onUnlock());

  return {
    el,
    destroy() {
      el.remove();
    },
  };
}
