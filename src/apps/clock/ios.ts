import type { AppInstance } from '../types';
import type { IOSAppContext } from '../../shells/iphoneos/types';
import { clockParts } from '../../shells/iphoneos/clock';
import { h } from '../../ui/aqua';
import {
  alertPopup, createNav, glassButton, picker, plainTable, scrollView, switchControl, tabBar, wheel,
} from '../../shells/iphoneos/uikit';
import type { Screen } from '../../shells/iphoneos/uikit';
import { CITIES, formatCountdown, formatStopwatch, relativeDay, timeIn } from './time';

// The stopwatch and the timer outlive the app, as they did: close it and they run on.
const stopwatch = { startedAt: 0, banked: 0, lapFrom: 0, laps: [] as number[] };
const timer = { endsAt: 0, handle: 0 as unknown as ReturnType<typeof setTimeout> };
let lastTab = 0;

const elapsed = () => stopwatch.banked + (stopwatch.startedAt ? Date.now() - stopwatch.startedAt : 0);

function face(time: Date): HTMLElement {
  const pm = time.getHours() >= 12;
  const hand = (kind: string, deg: number) =>
    h('i', { className: `clock__hand clock__hand--${kind}`, style: { transform: `rotate(${deg}deg)` } });
  const m = time.getMinutes() + time.getSeconds() / 60;
  return h('span', { className: 'clock__face', attrs: { 'data-pm': String(pm), 'aria-hidden': 'true' } }, [
    hand('hour', (time.getHours() % 12) * 30 + m / 2),
    hand('minute', m * 6),
    hand('second', time.getSeconds() * 6),
  ]);
}

export function mount(container: HTMLElement, ctx: IOSAppContext): AppInstance {
  const { prefs } = ctx;
  const stage = h('div', { className: 'clock__stage' });
  let cleanup = () => {};

  /** A nav-bar tab: the bar sits above its own content and below nothing. */
  const show = (screen: Screen) => {
    const nav = createNav(screen);
    stage.replaceChildren(nav.el);
    cleanup = nav.destroy;
    return nav;
  };

  function world(): void {
    let editing = false;
    const list = h('div', { className: 'clock__world' });
    const paint = () => {
      const now = new Date();
      list.replaceChildren(...prefs.get().iosCities.flatMap((zone) => {
        const city = CITIES.find((c) => c.zone === zone);
        if (!city) return [];
        const there = timeIn(zone, now);
        const { time, suffix } = clockParts(there, prefs.get());
        const row = h('div', { className: 'clock__city' }, [
          h('b', { text: city.name }),
          face(there),
          h('span', {}, [
            h('strong', { text: time }),
            h('em', { text: suffix }),
            h('small', { text: relativeDay(there, now) }),
          ]),
        ]);
        if (editing) {
          const remove = h('button', {
            className: 'clock__remove',
            attrs: { type: 'button', 'aria-label': `Delete ${city.name}` },
          });
          remove.addEventListener('click', () => {
            prefs.set({ iosCities: prefs.get().iosCities.filter((z) => z !== zone) });
            paint();
          });
          row.prepend(remove);
        }
        return [row];
      }));
    };
    const edit = () => {
      editing = !editing;
      screen.left = { label: editing ? 'Done' : 'Edit', style: editing ? 'done' : 'default', onTap: edit };
      nav.refresh();
      paint();
    };
    const add = () => {
      const left = CITIES.filter((c) => !prefs.get().iosCities.includes(c.zone));
      nav.push({
        title: 'Add City',
        view: plainTable([{
          cells: left.map((c) => ({
            label: c.name,
            onTap: () => {
              prefs.set({ iosCities: [...prefs.get().iosCities, c.zone] });
              paint();
              nav.pop();
            },
          })),
        }]),
      });
    };
    const screen: Screen = {
      title: 'World Clock',
      view: h('div', { className: 'clock__blue clock__blue--map' }, [scrollView([list])]),
      left: { label: 'Edit', onTap: edit },
      right: { label: 'Add', icon: 'add', onTap: add },
    };
    const nav = show(screen);
    paint();
    const tick = setInterval(paint, 1000);
    cleanup = () => {
      clearInterval(tick);
      nav.destroy();
    };
  }

  function alarms(): void {
    const list = h('div', { className: 'clock__alarms' });
    const paint = () => {
      const all = prefs.get().iosAlarms;
      if (!all.length) return list.replaceChildren(h('p', { className: 'clock__none', text: 'No Alarms' }));
      list.replaceChildren(...all.map((alarm, i) => {
        const at = new Date();
        at.setHours(alarm.hour, alarm.minute);
        const { time, suffix } = clockParts(at, prefs.get());
        const remove = h('button', {
          className: 'clock__remove',
          attrs: { type: 'button', 'aria-label': `Delete alarm at ${time}` },
        });
        remove.addEventListener('click', () => {
          prefs.set({ iosAlarms: prefs.get().iosAlarms.filter((_, j) => j !== i) });
          paint();
        });
        return h('div', { className: 'clock__alarm' }, [
          remove,
          h('span', {}, [h('strong', { text: time }), h('em', { text: suffix })]),
          switchControl(`Alarm at ${time}`, alarm.on, (on) =>
            prefs.set({ iosAlarms: prefs.get().iosAlarms.map((a, j) => (j === i ? { ...a, on } : a)) })),
        ]);
      }));
    };
    const add = () => {
      const now = new Date();
      const hours = wheel('Hour', Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0')), now.getHours());
      const minutes = wheel('Minute', Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0')), now.getMinutes());
      nav.push({
        title: 'Add Alarm',
        view: h('div', { className: 'clock__blue clock__add' }, [picker([hours, minutes])]),
        left: { label: 'Cancel', onTap: () => void nav.pop() },
        right: {
          label: 'Save',
          style: 'done',
          onTap: () => {
            const next = { hour: hours.value(), minute: minutes.value(), on: true };
            prefs.set({
              iosAlarms: [...prefs.get().iosAlarms, next].sort((a, b) => a.hour - b.hour || a.minute - b.minute),
            });
            paint();
            nav.pop();
          },
        },
      });
    };
    const nav = show({
      title: 'Alarm',
      view: h('div', { className: 'clock__blue' }, [scrollView([list])]),
      right: { label: 'Add', icon: 'add', onTap: add },
    });
    paint();
  }

  function stopwatchTab(): void {
    const digits = h('div', { className: 'clock__digits', attrs: { role: 'timer' } });
    const buttons = h('div', { className: 'clock__buttons' });
    const laps = h('div', { className: 'clock__laps' });
    let frame = 0;

    const tick = () => {
      digits.textContent = formatStopwatch(elapsed());
      const current = laps.querySelector('b');
      if (current) current.textContent = formatStopwatch(elapsed() - stopwatch.lapFrom);
      if (stopwatch.startedAt) frame = requestAnimationFrame(tick);
    };
    const paint = () => {
      cancelAnimationFrame(frame);
      const running = stopwatch.startedAt > 0;
      const right = glassButton(running ? 'Lap' : 'Reset', 'silver', () => {
        if (running) {
          stopwatch.laps.unshift(elapsed() - stopwatch.lapFrom);
          stopwatch.lapFrom = elapsed();
        } else Object.assign(stopwatch, { banked: 0, lapFrom: 0, laps: [] });
        paint();
      });
      right.disabled = !running && elapsed() === 0;
      buttons.replaceChildren(
        glassButton(running ? 'Stop' : 'Start', running ? 'red' : 'green', () => {
          stopwatch.banked = elapsed();
          stopwatch.startedAt = running ? 0 : Date.now();
          paint();
        }),
        right,
      );
      const lap = (n: number, ms: number) =>
        h('div', { className: 'clock__lap' }, [h('span', { text: `lap ${n}` }), h('b', { text: formatStopwatch(ms) })]);
      const count = stopwatch.laps.length;
      laps.replaceChildren(
        ...(elapsed() || running ? [lap(count + 1, elapsed() - stopwatch.lapFrom)] : []),
        ...stopwatch.laps.map((ms, i) => lap(count - i, ms)),
      );
      tick();
    };
    stage.replaceChildren(h('div', { className: 'clock__stopwatch' }, [
      h('div', { className: 'clock__panel' }, [digits, buttons]),
      scrollView([laps]),
    ]));
    paint();
    cleanup = () => cancelAnimationFrame(frame);
  }

  function timerTab(): void {
    let tick: ReturnType<typeof setInterval>;
    const root = h('div', { className: 'clock__timer' });
    const paint = () => {
      clearInterval(tick);
      if (timer.endsAt > Date.now()) {
        const digits = h('div', { className: 'clock__countdown', attrs: { role: 'timer' } });
        const update = () => {
          if (timer.endsAt <= Date.now()) return paint();
          digits.textContent = formatCountdown(timer.endsAt - Date.now());
        };
        root.replaceChildren(digits, h('div', { className: 'clock__go' }, [glassButton('Cancel', 'red', () => {
          clearTimeout(timer.handle);
          timer.endsAt = 0;
          paint();
        })]));
        tick = setInterval(update, 200);
        update();
        return;
      }
      const hours = wheel('Hours', Array.from({ length: 24 }, (_, i) => String(i)), 0, { unit: 'hours' });
      const minutes = wheel('Minutes', Array.from({ length: 60 }, (_, i) => String(i)), 15, { unit: 'mins' });
      root.replaceChildren(picker([hours, minutes]), h('div', { className: 'clock__go' }, [glassButton('Start', 'green', () => {
        const ms = (hours.value() * 60 + minutes.value()) * 60_000;
        if (!ms) return;
        timer.endsAt = Date.now() + ms;
        timer.handle = setTimeout(() => {
          timer.endsAt = 0;
          alertPopup('Timer Done', '');
        }, ms);
        paint();
      })]));
    };
    stage.replaceChildren(root);
    paint();
    cleanup = () => clearInterval(tick);
  }

  const views = [world, alarms, stopwatchTab, timerTab];
  const tabs = tabBar(
    [
      { label: 'World Clock', icon: 'worldclock' },
      { label: 'Alarm', icon: 'alarmclock' },
      { label: 'Stopwatch', icon: 'stopwatch' },
      { label: 'Timer', icon: 'timer' },
    ],
    (i) => {
      lastTab = i;
      cleanup();
      views[i]!();
    },
  );
  container.append(h('div', { className: 'clock' }, [stage, tabs.el]));
  tabs.select(lastTab);

  return {
    unmount() {
      cleanup();
      container.innerHTML = '';
    },
  };
}
