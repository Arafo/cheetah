import type { AppInstance } from '../types';
import type { IOSAppContext } from '../../shells/iphoneos/types';
import { h } from '../../ui/aqua';
import { barButton, createNav, scrollView, segmented } from '../../shells/iphoneos/uikit';
import { monthGrid, sameDay } from './month';

const HOURS = Array.from({ length: 24 }, (_, i) => i);

/** Month, Day and List over an empty diary: the calendar is real, the events are none. */
export function mount(container: HTMLElement, ctx: IOSAppContext): AppInstance {
  let view = 2;
  let selected = new Date();
  const body = h('div', { className: 'cal' });

  const arrow = (dir: -1 | 1, label: string, step: () => void) => {
    const btn = h('button', {
      className: 'cal__arrow',
      attrs: { type: 'button', 'aria-label': label, 'data-dir': String(dir) },
    });
    btn.addEventListener('click', step);
    return btn;
  };

  const moveMonth = (by: number) => () => {
    const now = new Date();
    const first = new Date(selected.getFullYear(), selected.getMonth() + by, 1);
    const isThis = first.getFullYear() === now.getFullYear() && first.getMonth() === now.getMonth();
    selected = isThis ? now : first;
    paint();
  };
  const moveDay = (by: number) => () => {
    selected = new Date(selected.getFullYear(), selected.getMonth(), selected.getDate() + by);
    paint();
  };

  function monthView(): HTMLElement {
    const now = new Date();
    const grid = h('div', { className: 'cal__grid' }, monthGrid(selected).map(({ date, inMonth }) => {
      const cell = h('button', {
        text: String(date.getDate()),
        attrs: {
          type: 'button',
          'aria-label': date.toLocaleDateString('en-US', { dateStyle: 'full' }),
          'aria-pressed': String(sameDay(date, selected)),
        },
      });
      cell.dataset.month = String(inMonth);
      cell.dataset.today = String(sameDay(date, now));
      cell.addEventListener('click', () => {
        selected = date;
        paint();
      });
      return cell;
    }));
    return h('div', { className: 'cal__month' }, [
      h('div', { className: 'cal__head' }, [
        arrow(-1, 'Previous month', moveMonth(-1)),
        h('h2', { text: selected.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) }),
        arrow(1, 'Next month', moveMonth(1)),
        h('div', { className: 'cal__dow' }, ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => h('span', { text: d }))),
      ]),
      grid,
      h('div', { className: 'cal__events' }, [h('p', { text: 'No events' })]),
    ]);
  }

  function dayView(): HTMLElement {
    const scroller = scrollView(HOURS.map((hour) => {
      const row = h('div', { className: 'cal__hour' });
      if (hour === 12) row.append(h('b', { text: 'Noon' }));
      else if (ctx.prefs.get().ios24Hour) row.append(h('b', { text: `${String(hour).padStart(2, '0')}:00` }));
      else row.append(h('b', { text: String(hour % 12 || 12) }), h('i', { text: hour < 12 ? 'AM' : 'PM' }));
      return row;
    }));
    requestAnimationFrame(() => {
      scroller.firstElementChild!.scrollTop = 45 * 6.6;
    });
    return h('div', { className: 'cal__day' }, [
      h('div', { className: 'cal__banner' }, [
        arrow(-1, 'Previous day', moveDay(-1)),
        h('b', { text: selected.toLocaleDateString('en-US', { weekday: 'long' }) }),
        h('b', { text: selected.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).replace(',', '') }),
        arrow(1, 'Next day', moveDay(1)),
      ]),
      scroller,
    ]);
  }

  const paint = () => {
    body.replaceChildren(
      view === 2 ? monthView() : view === 1 ? dayView() : h('div', { className: 'cal__list ios-plain__rest' }),
    );
  };

  const titleView = h('div', { className: 'cal__bar' }, [
    barButton({
      label: 'Today',
      onTap: () => {
        selected = new Date();
        paint();
      },
    }),
    segmented(['List', 'Day', 'Month'], view, (i) => {
      view = i;
      paint();
    }),
  ]);

  const nav = createNav({ title: 'Calendar', view: body, titleView });
  paint();
  container.append(nav.el);
  return { unmount: nav.destroy };
}
