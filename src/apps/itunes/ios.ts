import type { AppInstance } from '../types';
import type { IOSAppContext } from '../../shells/iphoneos/types';
import { h } from '../../ui/aqua';
import { createNav, plainTable, tabBar } from '../../shells/iphoneos/uikit';
import type { Cell, Group, NavController, Screen } from '../../shells/iphoneos/uikit';
import { allTracks, player } from './player';
import type { Track } from './index';

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const by = (key: 'name' | 'artist' | 'album') => (a: Track, b: Track) => sortKey(a[key]).localeCompare(sortKey(b[key]));
/** "A Sky Full of Stars" files under S, as the iPod had it. */
const sortKey = (s: string) => s.replace(/^(the|a|an) /i, '');
const unique = (list: string[]) => [...new Set(list)];

export function mount(container: HTMLElement, ctx: IOSAppContext): AppInstance {
  const stage = h('div', { className: 'ipod__stage' });
  let nav: NavController;
  let stopNowPlaying = () => {};

  const nowPlayingButton = () =>
    player.track ? { right: { label: 'Now Playing', onTap: nowPlaying } } : {};

  function play(tracks: Track[], i: number): void {
    player.queue(tracks, i);
    nowPlaying();
  }

  function push(screen: Screen): void {
    nav.push({ ...screen, ...nowPlayingButton() });
  }

  function songCells(tracks: Track[], sub: boolean): Cell[] {
    return tracks.map((t, i) => ({
      label: t.name,
      ...(sub ? { sub: `${t.album} - ${t.artist}` } : { value: t.time }),
      className: 'ipod__song',
      onTap: () => play(tracks, i),
    }));
  }

  /** Grouped under the first letter, with sticky headers. */
  function byLetter<T>(items: T[], key: (item: T) => string, cell: (item: T, i: number) => Cell): Group[] {
    const groups = new Map<string, Cell[]>();
    items.forEach((item, i) => {
      const letter = sortKey(key(item)).charAt(0).toUpperCase();
      groups.set(letter, [...(groups.get(letter) ?? []), cell(item, i)]);
    });
    return [...groups].map(([header, cells]) => ({ header, cells }));
  }

  const songs = (): Screen => {
    const list = [...allTracks].sort(by('name'));
    const cells = songCells(list, true);
    return {
      title: 'Songs',
      view: plainTable([
        {
          cells: [{
            label: 'Shuffle',
            className: 'ipod__shuffle',
            onTap: () => {
              player.shuffle = true;
              play(list, Math.floor(Math.random() * list.length));
            },
          }],
        },
        ...byLetter(list, (t) => t.name, (_, i) => cells[i]!),
      ]),
    };
  };

  const filtered = (title: string, tracks: Track[]): Screen => ({
    title,
    view: plainTable([{ cells: songCells(tracks, false) }]),
  });

  const artists = (): Screen => ({
    title: 'Artists',
    view: plainTable(byLetter(unique([...allTracks].sort(by('artist')).map((t) => t.artist)), (a) => a, (artist) => ({
      label: artist,
      chevron: true,
      onTap: () => push(filtered(artist, allTracks.filter((t) => t.artist === artist))),
    }))),
  });

  const albums = (): Screen => ({
    title: 'Albums',
    view: plainTable(byLetter(unique([...allTracks].sort(by('album')).map((t) => t.album)), (a) => a, (album) => ({
      label: album,
      sub: allTracks.find((t) => t.album === album)!.artist,
      chevron: true,
      onTap: () => push(filtered(album, allTracks.filter((t) => t.album === album))),
    }))),
  });

  const playlists = (): Screen => ({
    title: 'Playlists',
    view: plainTable([{
      cells: [
        { label: 'Library', chevron: true, onTap: () => push(filtered('Library', allTracks)) },
        {
          label: 'Under Five Minutes',
          chevron: true,
          onTap: () => push(filtered('Under Five Minutes', allTracks.filter((t) => t.seconds < 300))),
        },
      ],
    }]),
  });

  /** Black, artwork edge to edge, transport over the bottom of it. */
  function nowPlaying(): void {
    if (!player.track) return;
    stopNowPlaying();
    const title = h('div', { className: 'np__title' });
    const elapsed = h('span');
    const left = h('span');
    const count = h('b');
    const fill = h('i');
    const scrub = h('div', {
      className: 'np__scrub',
      attrs: { role: 'slider', tabindex: '0', 'aria-label': 'Position', 'aria-valuemin': '0' },
    }, [fill]);

    const control = (name: string, label: string, onTap: () => void) => {
      const btn = h('button', { attrs: { type: 'button', 'aria-label': label, 'data-icon': name } });
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        onTap();
        paint();
      });
      return btn;
    };
    const repeat = control('repeat', 'Repeat', () => {
      player.repeat = { off: 'all', all: 'one', one: 'off' }[player.repeat] as typeof player.repeat;
    });
    const shuffle = control('shuffle', 'Shuffle', () => {
      player.shuffle = !player.shuffle;
    });
    const toggle = control('play', 'Play', () => player.toggle());

    const overlay = h('div', { className: 'np__overlay' }, [
      h('div', { className: 'np__times' }, [elapsed, count, left]),
      h('div', { className: 'np__row' }, [repeat, scrub, shuffle]),
    ]);
    const art = h('div', { className: 'np__art' }, [overlay]);
    // Touching the artwork shows and hides the scrubber.
    art.addEventListener('click', () => {
      overlay.hidden = !overlay.hidden;
    });
    overlay.addEventListener('click', (e) => e.stopPropagation());

    const seek = (e: PointerEvent) => {
      const box = scrub.getBoundingClientRect();
      const at = Math.max(0, Math.min(1, (e.clientX - box.left) / box.width));
      player.seek(at * (player.track?.seconds ?? 0));
      paint();
    };
    scrub.addEventListener('pointerdown', (e) => {
      scrub.setPointerCapture?.(e.pointerId);
      seek(e);
    });
    scrub.addEventListener('pointermove', (e) => {
      if (scrub.hasPointerCapture?.(e.pointerId)) seek(e);
    });
    scrub.addEventListener('keydown', (e) => {
      const step = { ArrowRight: 5, ArrowLeft: -5 }[e.key];
      if (!step) return;
      player.seek(Math.max(0, player.position() + step));
      paint();
    });

    const back = h('button', { className: 'np__back', attrs: { type: 'button', 'aria-label': 'Back' } });
    const view = h('div', { className: 'np', attrs: { role: 'dialog', 'aria-label': 'Now Playing' } }, [
      h('div', { className: 'np__bar' }, [back, title]),
      art,
      h('div', { className: 'np__transport' }, [
        control('prev', 'Previous', () => player.skip(-1)),
        toggle,
        control('next', 'Next', () => player.skip(1)),
      ]),
    ]);

    function paint(): void {
      const track = player.track;
      if (!track) return;
      const at = player.position();
      if (title.dataset.song !== track.name) {
        title.dataset.song = track.name;
        title.replaceChildren(h('span', { text: track.artist }), h('b', { text: track.name }), h('span', { text: track.album }));
      }
      elapsed.textContent = clock(at);
      left.textContent = `-${clock(track.seconds - at)}`;
      count.textContent = `${player.index + 1} of ${player.length}`;
      fill.style.width = `${(at / track.seconds) * 100}%`;
      scrub.setAttribute('aria-valuemax', String(track.seconds));
      scrub.setAttribute('aria-valuenow', String(Math.floor(at)));
      toggle.dataset.icon = player.playing ? 'pause' : 'play';
      toggle.setAttribute('aria-label', player.playing ? 'Pause' : 'Play');
      repeat.dataset.state = player.repeat;
      shuffle.dataset.state = String(player.shuffle);
    }
    paint();
    const tick = setInterval(paint, 500);
    stopNowPlaying = () => {
      clearInterval(tick);
      view.remove();
      ctx.setStatusBar('default');
      stopNowPlaying = () => {};
    };
    back.addEventListener('click', () => {
      stopNowPlaying();
      Object.assign(nav.top(), nowPlayingButton());
      nav.refresh();
    });
    ctx.setStatusBar('black');
    container.append(view);
  }

  const views = [playlists, artists, songs, albums];
  const tabs = tabBar(
    [
      { label: 'Playlists', icon: 'playlists' },
      { label: 'Artists', icon: 'artists' },
      { label: 'Songs', icon: 'songs' },
      { label: 'Albums', icon: 'albums' },
    ],
    (i) => {
      nav?.destroy();
      nav = createNav({ ...views[i]!(), ...nowPlayingButton() });
      stage.append(nav.el);
    },
  );
  container.append(h('div', { className: 'ipod' }, [stage, tabs.el]));
  tabs.select(2);

  return {
    back() {
      const open = container.querySelector<HTMLButtonElement>('.np__back');
      if (!open) return nav.pop();
      open.click();
      return true;
    },
    unmount() {
      stopNowPlaying();
      nav.destroy();
      container.innerHTML = '';
    },
  };
}
