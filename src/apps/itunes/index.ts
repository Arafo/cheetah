import type { AppContext, AppInstance } from '../types';
import { h } from '../../ui/aqua';

interface Track {
  name: string;
  artist: string;
  time: string;
}

/**
 * iTunes 1.0, brushed metal. Decorative: no audio ships with the site, so the
 * transport simulates playback with a timer rather than pretending to stream
 * files that do not exist. Swap TRACKS for anything you actually listen to.
 */
const TRACKS: Track[] = [
  { name: 'Everything In Its Right Place', artist: 'Radiohead', time: '4:11' },
  { name: 'Windowlicker', artist: 'Aphex Twin', time: '6:07' },
  { name: 'Roygbiv', artist: 'Boards of Canada', time: '2:31' },
  { name: 'Digital Love', artist: 'Daft Punk', time: '4:58' },
  { name: 'Porcelain', artist: 'Moby', time: '4:01' },
  { name: 'Teardrop', artist: 'Massive Attack', time: '5:29' },
];

export function mount(container: HTMLElement, _ctx: AppContext): AppInstance {
  container.style.padding = '0';

  let index = 0;
  let playing = false;
  let elapsed = 0;
  let timer: ReturnType<typeof setInterval> | null = null;

  const nowPlaying = h('div', { className: 'itunes__display' });
  const playBtn = h('button', {
    className: 'itunes__btn',
    text: '▶',
    attrs: { type: 'button', 'aria-label': 'Play' },
  });

  const rows: HTMLElement[] = [];

  const format = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  function paint(): void {
    const track = TRACKS[index]!;
    nowPlaying.replaceChildren(
      h('div', { className: 'itunes__track', text: track.name }),
      h('div', { className: 'itunes__artist', text: `${track.artist} — ${track.time}` }),
      h('div', { className: 'itunes__elapsed', text: playing ? format(elapsed) : '—:——' }),
    );
    playBtn.textContent = playing ? '❚❚' : '▶';
    playBtn.setAttribute('aria-label', playing ? 'Pause' : 'Play');
    rows.forEach((row, i) => row.setAttribute('aria-current', String(i === index)));
  }

  function stopTimer(): void {
    if (timer) clearInterval(timer);
    timer = null;
  }

  function toggle(): void {
    playing = !playing;
    stopTimer();
    if (playing) {
      timer = setInterval(() => {
        elapsed += 1;
        paint();
      }, 1000);
    }
    paint();
  }

  playBtn.addEventListener('click', toggle);

  const list = h(
    'div',
    { className: 'itunes__list', attrs: { role: 'list' } },
    TRACKS.map((track, i) => {
      const row = h('button', {
        className: 'itunes__row',
        attrs: { type: 'button', role: 'listitem', 'aria-current': 'false' },
      });
      row.append(
        h('span', { text: track.name, style: { flex: '1' } }),
        h('span', { text: track.artist, style: { flex: '1', color: '#555' } }),
        h('span', { text: track.time }),
      );
      row.addEventListener('click', () => {
        index = i;
        elapsed = 0;
        paint();
      });
      rows.push(row);
      return row;
    }),
  );

  container.append(
    h('div', { className: 'itunes' }, [
      h('div', { className: 'itunes__top' }, [
        h('div', { className: 'itunes__transport' }, [playBtn]),
        nowPlaying,
      ]),
      list,
    ]),
  );

  paint();

  return {
    unmount() {
      stopTimer();
      container.innerHTML = '';
      container.removeAttribute('style');
    },
  };
}
