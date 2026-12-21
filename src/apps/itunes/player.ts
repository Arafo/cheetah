import { LIBRARY } from './index';
import type { Track } from './index';

/**
 * What the iPod app is playing. It lives outside the app because music did: go
 * Home and the song carries on. No audio ships with the site, so this is a clock
 * with a playlist, the same bargain the desktop iTunes makes.
 */
export interface Player {
  readonly track: Track | null;
  readonly playing: boolean;
  /** Seconds into the current track. */
  position(): number;
  queue(tracks: Track[], index: number): void;
  toggle(): void;
  skip(by: number): void;
  seek(seconds: number): void;
  readonly index: number;
  readonly length: number;
  repeat: 'off' | 'all' | 'one';
  shuffle: boolean;
}

export function createPlayer(now: () => number = Date.now): Player {
  let list: Track[] = [];
  let index = 0;
  let playing = false;
  let from = 0;
  let banked = 0;
  let repeat: Player['repeat'] = 'off';
  let shuffle = false;

  const raw = () => banked + (playing ? (now() - from) / 1000 : 0);
  const restart = (at = 0) => {
    banked = at;
    from = now();
  };

  /** Rolls over to later tracks for however long nobody was looking. */
  function settle(): void {
    while (playing && list[index] && raw() >= list[index]!.seconds) {
      const over = raw() - list[index]!.seconds;
      if (repeat !== 'one') {
        if (index === list.length - 1 && repeat === 'off') {
          playing = false;
          index = 0;
          return restart();
        }
        index = next(1);
      }
      restart(over);
    }
  }

  const next = (by: number) =>
    shuffle && list.length > 1
      ? (index + 1 + Math.floor(Math.random() * (list.length - 1))) % list.length
      : (index + by + list.length) % list.length;

  return {
    get track() {
      settle();
      return list[index] ?? null;
    },
    get playing() {
      settle();
      return playing;
    },
    get index() {
      return index;
    },
    get length() {
      return list.length;
    },
    get repeat() {
      return repeat;
    },
    set repeat(v) {
      repeat = v;
    },
    get shuffle() {
      return shuffle;
    },
    set shuffle(v) {
      shuffle = v;
    },
    position() {
      settle();
      return raw();
    },
    queue(tracks, i) {
      list = tracks;
      index = i;
      playing = true;
      restart();
    },
    toggle() {
      if (!list.length) return;
      banked = raw();
      from = now();
      playing = !playing;
    },
    skip(by) {
      // Back restarts the song first, unless it has only just begun.
      if (by < 0 && raw() > 3) return restart();
      index = next(by);
      restart();
    },
    seek(seconds) {
      restart(seconds);
    },
  };
}

export const player = createPlayer();
export const allTracks = LIBRARY;
