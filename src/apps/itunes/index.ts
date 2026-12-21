import type { AppContext, AppInstance } from '../types';
import { h } from '../../ui/aqua';

export interface Track {
  name: string;
  artist: string;
  album: string;
  time: string;
  seconds: number;
}

/**
 * iTunes 1.0. Brushed metal, source list on the left, LCD readout between the
 * transport and the search field, column-headed track list, status bar underneath.
 *
 * Decorative: no audio ships with the site, so the transport advances a timer rather
 * than pretending to stream files that do not exist.
 */
export const LIBRARY: Track[] = [
  { name: 'Everything In Its Right Place', artist: 'Radiohead', album: 'Kid A', time: '4:11', seconds: 251 },
  { name: 'Windowlicker', artist: 'Aphex Twin', album: 'Windowlicker', time: '6:07', seconds: 367 },
  { name: 'Roygbiv', artist: 'Boards of Canada', album: 'Music Has the Right…', time: '2:31', seconds: 151 },
  { name: 'Digital Love', artist: 'Daft Punk', album: 'Discovery', time: '4:58', seconds: 298 },
  { name: 'Porcelain', artist: 'Moby', album: 'Play', time: '4:01', seconds: 241 },
  { name: 'Teardrop', artist: 'Massive Attack', album: 'Mezzanine', time: '5:29', seconds: 329 },
  { name: 'A Sky Full of Stars', artist: 'Clint Mansell', album: 'Moon', time: '3:12', seconds: 192 },
];

const SOURCES = ['Library', 'Radio', 'Purchased Music', 'Recently Played'];

export function mount(container: HTMLElement, _ctx: AppContext): AppInstance {
  container.style.padding = '0';

  let index = 0;
  let playing = false;
  let elapsed = 0;
  let timer: ReturnType<typeof setInterval> | null = null;
  let source = 0;

  const format = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

  const lcdTitle = h('div', { className: 'itunes__lcd-title' });
  const lcdMeta = h('div', { className: 'itunes__lcd-meta' });
  const lcdBar = h('div', { className: 'itunes__lcd-bar' }, [h('i')]);
  const lcd = h('div', { className: 'itunes__lcd' }, [lcdTitle, lcdMeta, lcdBar]);

  const playBtn = h('button', {
    className: 'itunes__transport-btn itunes__transport-btn--play',
    text: '▶',
    attrs: { type: 'button', 'aria-label': 'Play' },
  });
  const prevBtn = h('button', {
    className: 'itunes__transport-btn',
    text: '◀◀',
    attrs: { type: 'button', 'aria-label': 'Previous' },
  });
  const nextBtn = h('button', {
    className: 'itunes__transport-btn',
    text: '▶▶',
    attrs: { type: 'button', 'aria-label': 'Next' },
  });

  const rows: HTMLElement[] = [];
  const sourceRows: HTMLElement[] = [];
  const status = h('div', { className: 'itunes__statusbar' });

  function stop(): void {
    if (timer) clearInterval(timer);
    timer = null;
  }

  function select(i: number): void {
    index = (i + LIBRARY.length) % LIBRARY.length;
    elapsed = 0;
    paint();
  }

  function toggle(): void {
    playing = !playing;
    stop();
    if (playing) {
      timer = setInterval(() => {
        elapsed += 1;
        if (elapsed >= LIBRARY[index]!.seconds) select(index + 1);
        paint();
      }, 1000);
    }
    paint();
  }

  playBtn.addEventListener('click', toggle);
  prevBtn.addEventListener('click', () => select(index - 1));
  nextBtn.addEventListener('click', () => select(index + 1));

  function paint(): void {
    const track = LIBRARY[index]!;

    lcdTitle.textContent = playing ? track.name : 'iTunes';
    lcdMeta.textContent = playing
      ? `${track.artist} · ${track.album}`
      : `${LIBRARY.length} songs`;
    const pct = playing ? Math.min(100, (elapsed / track.seconds) * 100) : 0;
    (lcdBar.firstElementChild as HTMLElement).style.width = `${pct}%`;

    playBtn.textContent = playing ? '❚❚' : '▶';
    playBtn.setAttribute('aria-label', playing ? 'Pause' : 'Play');

    rows.forEach((row, i) => row.setAttribute('aria-selected', String(i === index)));
    sourceRows.forEach((row, i) => row.setAttribute('aria-selected', String(i === source)));

    const total = LIBRARY.reduce((n, t) => n + t.seconds, 0);
    status.textContent =
      `${LIBRARY.length} songs, ${Math.round(total / 60)} minutes` +
      (playing ? ` · ${format(elapsed)} of ${track.time}` : '');
  }

  const sourceList = h(
    'div',
    { className: 'itunes__sources', attrs: { role: 'listbox', 'aria-label': 'Source' } },
    SOURCES.map((name, i) => {
      const row = h('button', {
        className: 'itunes__source',
        attrs: { type: 'button', role: 'option', 'aria-selected': 'false' },
      });
      row.append(h('span', { className: 'itunes__source-icon', text: i === 0 ? '♫' : '◈' }), h('span', { text: name }));
      row.addEventListener('click', () => {
        source = i;
        paint();
      });
      sourceRows.push(row);
      return row;
    }),
  );

  const header = h('div', { className: 'itunes__head' }, [
    h('span', { text: 'Song Name' }),
    h('span', { text: 'Time' }),
    h('span', { text: 'Artist' }),
    h('span', { text: 'Album' }),
  ]);

  const list = h(
    'div',
    { className: 'itunes__list', attrs: { role: 'listbox', 'aria-label': 'Songs' } },
    LIBRARY.map((track, i) => {
      const row = h('button', {
        className: 'itunes__row',
        attrs: { type: 'button', role: 'option', 'aria-selected': 'false' },
      });
      row.append(
        h('span', { className: 'itunes__song', text: track.name }),
        h('span', { text: track.time }),
        h('span', { text: track.artist }),
        h('span', { text: track.album }),
      );
      row.addEventListener('click', () => select(i));
      row.addEventListener('dblclick', () => {
        select(i);
        if (!playing) toggle();
      });
      rows.push(row);
      return row;
    }),
  );

  container.append(
    h('div', { className: 'itunes' }, [
      h('div', { className: 'itunes__top' }, [
        h('div', { className: 'itunes__transport' }, [prevBtn, playBtn, nextBtn]),
        lcd,
        h('input', {
          className: 'itunes__search',
          attrs: { type: 'search', placeholder: 'Search', 'aria-label': 'Search' },
        }),
      ]),
      h('div', { className: 'itunes__main' }, [sourceList, h('div', { className: 'itunes__pane' }, [header, list])]),
      status,
    ]),
  );

  paint();

  return {
    unmount() {
      stop();
      container.innerHTML = '';
      container.removeAttribute('style');
    },
  };
}
