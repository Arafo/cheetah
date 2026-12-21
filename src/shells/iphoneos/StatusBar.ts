import { h } from '../../ui/aqua';
import { clockText, everyMinute } from './clock';
import type { StatusBarStyle } from './types';
import type { PrefsStore } from '../../system/prefs';

export interface StatusBar {
  el: HTMLElement;
  setStyle(style: StatusBarStyle): void;
  setLocked(locked: boolean): void;
  destroy(): void;
}

/**
 * Signal, carrier, AirPort, clock, battery, in the order and at the insets
 * `reflowContentViewsNow` uses. Every glyph is Apple's: the stylesheet swaps the
 * `Default_*` set for the `FSO_*` one when the bar goes black.
 */
export function createStatusBar(prefs: PrefsStore): StatusBar {
  const clock = h('span', { className: 'ios-status__clock' });
  const lock = h('span', { className: 'ios-status__lock' });

  const el = h('div', { className: 'ios-status', attrs: { 'data-style': 'black' } }, [
    h('span', { className: 'ios-status__left' }, [
      h('i', { className: 'ios-status__bars' }),
      h('span', { className: 'ios-status__carrier', text: 'adidas' }),
      h('i', { className: 'ios-status__airport' }),
    ]),
    clock,
    lock,
    h('i', { className: 'ios-status__battery' }),
  ]);

  const tick = () => {
    clock.textContent = clockText(new Date(), prefs.get());
  };
  const stop = everyMinute(tick);
  const offPrefs = prefs.subscribe(tick);

  const syncNetwork = () => {
    el.dataset.online = String(typeof navigator === 'undefined' || navigator.onLine !== false);
  };
  syncNetwork();
  window.addEventListener('online', syncNetwork);
  window.addEventListener('offline', syncNetwork);

  return {
    el,
    setStyle: (style) => {
      el.dataset.style = style;
    },
    // The padlock takes the clock's place while the screen is locked.
    setLocked: (locked) => {
      el.dataset.locked = String(locked);
    },
    destroy() {
      stop();
      offPrefs();
      window.removeEventListener('online', syncNetwork);
      window.removeEventListener('offline', syncNetwork);
    },
  };
}
