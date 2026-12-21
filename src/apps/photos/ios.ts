import type { AppInstance } from '../types';
import type { IOSAppContext } from '../../shells/iphoneos/types';
import { h } from '../../ui/aqua';
import { actionSheet, createNav, plainTable, scrollView } from '../../shells/iphoneos/uikit';
import { IOS_WALLPAPERS, wallpaperThumb, wallpaperUrl } from '../../shells/iphoneos/wallpapers';

/** One album: the pictures that came with the phone. */
export function mount(container: HTMLElement, ctx: IOSAppContext): AppInstance {
  const count = IOS_WALLPAPERS.length;

  function viewer(start: number): void {
    let at = start;
    let show: ReturnType<typeof setInterval> | undefined;
    const strip = h('div', { className: 'photos__strip' }, IOS_WALLPAPERS.map((id) =>
      h('img', { attrs: { src: wallpaperUrl(id), alt: `Photo ${id}`, loading: 'lazy', draggable: 'false' } })));

    const tool = (icon: string, label: string, onTap: () => void) => {
      const btn = h('button', { attrs: { type: 'button', 'aria-label': label, 'data-icon': icon } });
      btn.addEventListener('click', onTap);
      return btn;
    };
    const go = (i: number, smooth = true) => {
      strip.scrollTo?.({ left: Math.max(0, Math.min(count - 1, i)) * 320, behavior: smooth ? 'smooth' : 'instant' });
    };
    const stop = () => {
      clearInterval(show);
      show = undefined;
      view.dataset.bars = 'true';
      nav.el.dataset.bars = 'true';
    };
    const toggleBars = () => {
      const on = view.dataset.bars !== 'true';
      view.dataset.bars = nav.el.dataset.bars = String(on);
    };
    const bar = h('div', { className: 'photos__tools' }, [
      tool('action', 'Use as Wallpaper', () => actionSheet('', [
        { label: 'Use As Wallpaper', onTap: () => ctx.prefs.set({ iosWallpaper: IOS_WALLPAPERS[at]! }) },
        { label: 'Cancel', style: 'cancel' },
      ])),
      tool('left', 'Previous photo', () => go(at - 1)),
      tool('play', 'Play slideshow', () => {
        view.dataset.bars = nav.el.dataset.bars = 'false';
        show = setInterval(() => (at === count - 1 ? go(0) : go(at + 1)), 3000);
      }),
      tool('right', 'Next photo', () => go(at + 1)),
    ]);
    const view = h('div', { className: 'photos__viewer', attrs: { 'data-bars': 'true' } }, [strip, bar]);
    const screen = {
      title: '',
      view,
      onRemove: () => {
        clearInterval(show);
        nav.el.dataset.bars = 'true';
      },
    };
    const caption = () => {
      screen.title = `${at + 1} of ${count}`;
    };
    caption();
    strip.addEventListener('scroll', () => {
      const next = Math.round(strip.scrollLeft / 320);
      if (next === at || nav.top() !== screen) return;
      at = next;
      caption();
      nav.refresh();
    }, { passive: true });
    // A tap hides the bars; a tap during a slideshow ends it.
    strip.addEventListener('click', () => (show ? stop() : toggleBars()));
    nav.push(screen);
    requestAnimationFrame(() => go(start, false));
  }

  const album = () => scrollView([
    h('div', { className: 'photos__grid' }, IOS_WALLPAPERS.map((id, i) => {
      const btn = h('button', { attrs: { type: 'button', 'aria-label': `Photo ${i + 1} of ${count}` } }, [
        h('img', { attrs: { src: wallpaperThumb(id), alt: '' } }),
      ]);
      btn.addEventListener('click', () => viewer(i));
      return btn;
    })),
    h('p', { className: 'photos__count', text: `${count} Photos` }),
  ], 'photos__album');

  const nav = createNav({
    title: 'Photo Albums',
    view: plainTable([{
      cells: [{
        label: `Wallpaper (${count})`,
        icon: wallpaperThumb(IOS_WALLPAPERS[0]!),
        chevron: true,
        className: 'photos__row',
        onTap: () => nav.push({ title: 'Wallpaper', view: album() }),
      }],
    }]),
  }, 'translucent');
  nav.el.dataset.bars = 'true';
  container.append(nav.el);
  return { back: nav.pop, unmount: nav.destroy };
}
