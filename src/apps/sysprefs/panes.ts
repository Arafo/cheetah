import type { AppContext } from '../types';
import { aquaButton, h } from '../../ui/aqua';
import { at, check, name, rule, scale, slider, tabs } from '../../ui/controls';
import { popUp } from '../../ui/popup';
import type { Prefs, PrefsStore } from '../../system/prefs';
import { canFullscreen, isFullscreen, setFullscreen } from '../../system/fullscreen';

export interface Pane {
  id: string;
  name: string;
  /** Of the whole window, which grows and shrinks to fit each pane. */
  height: number;
  render(ctx: AppContext): HTMLElement[];
}

function choose<K extends keyof Prefs>(prefs: PrefsStore, key: K, label: string, options: [value: string, label: string][]): HTMLSelectElement {
  const el = h('select', { attrs: { 'aria-label': label } },
    options.map(([value, text]) => h('option', { text, attrs: { value } })));
  el.dataset.pref = key;
  el.value = String(prefs.get()[key]);
  el.addEventListener('change', () => prefs.set({ [key]: el.value } as Partial<Prefs>));
  return popUp(el);
}

function toggle<K extends keyof Prefs>(prefs: PrefsStore, key: K, label: string): HTMLElement {
  const el = check('checkbox', label, Boolean(prefs.get()[key]), (on) => prefs.set({ [key]: on } as Partial<Prefs>));
  el.querySelector('input')!.dataset.pref = key;
  return el;
}

const hint = (text: string) => h('span', { className: 'hint', text });
const lock = (y: number) => at(h('div', { className: 'pref__lock' }, [h('i'), hint('Click the lock to prevent further changes.')]), 30, y);

const APPEARANCES: [string, string][] = [['blue', 'Blue'], ['graphite', 'Graphite']];
const COLOURS: [string, string][] = [
  ['graphite', 'Graphite'], ['silver', 'Silver'], ['blue', 'Blue'], ['yellow', 'Yellow'],
  ['orange', 'Orange'], ['green', 'Green'], ['purple', 'Purple'],
];

function general({ prefs }: AppContext): HTMLElement[] {
  // An appearance's swatch is shaded like a button of it, a highlight's is flat.
  const swatched = (select: HTMLSelectElement, sheen: '' | 'sheen-') => {
    const swatch = h('i', { className: 'swatch' });
    const paint = () => { swatch.dataset.colour = sheen + select.value; };
    for (const o of select.options) o.dataset.swatch = sheen + o.value;
    select.addEventListener('change', paint);
    paint();
    select.style.paddingLeft = '36px';
    return h('span', {}, [select, swatch]);
  };
  const appearance = choose(prefs, 'appearance', 'Appearance', APPEARANCES);
  const highlight = choose(prefs, 'highlight', 'Highlight color', COLOURS);
  if (!highlight.value) highlight.value = 'graphite';
  appearance.style.width = highlight.style.width = '207px';
  return [
    name('Appearance:', 228, 18), at(swatched(appearance, 'sheen-'), 235, 16),
    at(hint('for the overall look of buttons, menus and windows'), 236, 42),
    name('Highlight color:', 227, 74), at(swatched(highlight, ''), 235, 72),
    at(hint('for selected text and lists'), 236, 98),
    rule(12, 130, 570),
    name('Click in the scroll bar to:', 227, 148),
    at(check('radio', 'Jump to next page', true, undefined, 'scroll'), 233, 148),
    at(check('radio', 'Scroll to here', false, undefined, 'scroll'), 233, 169),
  ];
}

function dock({ prefs }: AppContext): HTMLElement[] {
  const p = prefs.get();
  const size = slider('Dock Size', { min: 16, max: 128, value: p.dockSize }, (dockSize) => prefs.set({ dockSize }));
  size.dataset.pref = 'dockSize';
  const large = slider('Magnification', { min: 16, max: 128, value: p.dockLargeSize }, (dockLargeSize) => prefs.set({ dockLargeSize }));
  large.dataset.pref = 'dockLargeSize';
  return [
    name('Dock Size:', 224, 21), at(size, 232, 22, 204), at(scale(204, 2, ['Small', 'Large']), 232, 44),
    at(toggle(prefs, 'dockMagnification', 'Magnification:'), 115, 75), at(large, 232, 75, 204), at(scale(204, 2, ['Min', 'Max']), 232, 97),
    at(toggle(prefs, 'dockHiding', 'Automatically hide and show the Dock'), 115, 131),
    rule(96, 167, 404),
    at(toggle(prefs, 'dockAnimateOpening', 'Animate opening applications'), 115, 186),
  ];
}

/** Which system the site starts as. */
const SYSTEMS: { value: Prefs['shellOverride']; label: string; icon: string }[] = [
  { value: 'aqua', label: 'Mac OS X, 10.0.3\non Macintosh HD', icon: 'icons/folder.png' },
  { value: 'iphoneos', label: 'iPhone OS, 1.1\non iPhone', icon: 'icons/folder.png' },
  { value: 'auto', label: 'Automatic,\nby screen', icon: 'icons/network.png' },
];

function startup({ prefs }: AppContext): HTMLElement[] {
  const list = h('div', { className: 'pref__systems well', attrs: { role: 'radiogroup', 'aria-label': 'Startup system' } });
  let chosen = prefs.get().shellOverride;
  const paint = () => list.replaceChildren(...SYSTEMS.map((s) => {
    const b = h('button', { className: 'pref__system', attrs: { type: 'button', role: 'radio', 'aria-checked': String(s.value === chosen) } }, [
      h('img', { attrs: { src: s.icon, alt: '', width: '32', height: '32' } }),
      h('span', { text: s.label }),
    ]);
    b.dataset.system = s.value;
    b.addEventListener('click', () => {
      chosen = s.value;
      paint();
    });
    return b;
  }));
  paint();
  return [
    at(h('span', { text: 'Select the System Folder to use to start up your computer:' }), 26, 18),
    at(list, 24, 50, 548),
    at(hint('Automatic is iPhone OS on a touch screen or in a narrow window.'), 26, 158),
    lock(192),
    at(aquaButton('Restart', () => prefs.set({ shellOverride: chosen }), { isDefault: true }), 490, 192),
  ];
}

/** Today, on a page of a calendar and on a clock that runs. */
function dateTime(): HTMLElement[] {
  const now = new Date();
  const first = new Date(now.getFullYear(), now.getMonth(), 1).getDay();
  const days = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const page = h('div', { className: 'pref__month' }, [
    ...'SMTWTFS'.split('').map((d) => h('b', { text: d })),
    ...Array.from({ length: first }, () => h('span')),
    ...Array.from({ length: days }, (_, i) => h('span', { text: String(i + 1), className: i + 1 === now.getDate() ? 'pref__today' : '' })),
  ]);
  const hands = ['hour', 'minute', 'second'].map((x) => h('i', { className: `pref__hand pref__hand--${x}` }));
  const digits = h('span', { className: 'pref__digits' });
  const half = h('span', { className: 'pref__half' });
  const tick = () => {
    const t = new Date();
    const [hr, m, s] = [t.getHours(), t.getMinutes(), t.getSeconds()];
    [(hr % 12) * 30 + m / 2, m * 6 + s / 10, s * 6].forEach((deg, i) => { hands[i]!.style.transform = `rotate(${deg}deg)`; });
    digits.textContent = [hr, m, s].map((n) => String(n).padStart(2, '0')).join(' : ');
    half.textContent = hr < 12 ? 'AM' : 'PM';
  };
  tick();
  const timer = setInterval(() => {
    if (digits.isConnected) tick();
    else clearInterval(timer);
  }, 1000);
  const face = h('div', { className: 'pref__clock' }, [
    ...Array.from({ length: 12 }, (_, i) => {
      const a = ((i + 1) * Math.PI) / 6;
      return h('b', { text: String(i + 1), style: { left: `${60 + 42 * Math.sin(a)}px`, top: `${60 - 42 * Math.cos(a)}px` } });
    }),
    // A dot for every minute that has no number.
    ...Array.from({ length: 60 }, (_, i) => i).filter((i) => i % 5).map((i) => h('u', { style: { left: `${57 + 51 * Math.sin((i * Math.PI) / 30)}px`, top: `${57 - 51 * Math.cos((i * Math.PI) / 30)}px` } })),
    ...hands,
  ]);
  const centred = (el: HTMLElement, x: number, y: number) => {
    el.style.textAlign = 'center';
    return at(el, x - 80, y, 160);
  };
  const strong = (text: string) => h('b', { text });
  const today = tabs([
    {
      title: 'Date & Time',
      render: () => [
        centred(strong('Today’s Date'), 167, 27),
        centred(h('span', { text: now.toLocaleDateString('en-US', { month: 'long' }) }), 166, 50),
        centred(h('span', { text: String(now.getFullYear()) }), 165, 71),
        at(page, 104, 106),
        centred(strong('Current Time'), 386, 27),
        at(digits, 347, 55, 79), at(face, 327, 99), at(half, 419, 210),
        at(hint('The date and time come from the computer this page is on.'), 102, 228),
      ],
    },
    {
      title: 'Time Zone',
      render: () => [at(h('span', { text: `Time Zone: ${Intl.DateTimeFormat().resolvedOptions().timeZone}` }), 40, 40)],
    },
    {
      title: 'Network Time',
      render: () => [at(h('span', { text: 'The computer this page is on keeps its own time.' }), 40, 40)],
    },
    {
      title: 'Menu Bar Clock',
      render: () => [at(h('span', { text: 'Click the clock in the menu bar to see the date.' }), 40, 40)],
    },
  ], 285);
  return [at(today, 25, 15, 545), lock(341)];
}

/** The words under a slider, where they do not sit under its end marks. */
const small = (text: string, x: number, y: number) => at(h('span', { className: 'small', text }), x, y);

function mouse(): HTMLElement[] {
  return [
    at(h('span', { text: 'Tracking Speed' }), 120, 26), at(slider('Tracking Speed', { min: 0, max: 9, value: 5 }), 101, 59, 137), at(scale(137, 4, ['', 'Fast']), 101, 80), small('Very Slow', 97, 87),
    at(h('div', { className: 'pref__divider' }), 283, 25),
    at(h('span', { text: 'Double-Click Speed' }), 335, 26), at(slider('Double-Click Speed', { min: 0, max: 3, value: 3 }), 329, 59, 137), at(scale(137, 4, ['', 'Fast']), 329, 80), small('Very Slow', 325, 87),
    at(h('input', { attrs: { type: 'text', value: 'Double-click here to test', 'aria-label': 'Test' } }), 310, 135, 175),
  ];
}

function keyboard(): HTMLElement[] {
  const test = h('input', { attrs: { type: 'text', value: 'Type here to test settings', 'aria-label': 'Test' } });
  // The pane opens ready to type in.
  requestAnimationFrame(() => test.select());
  return [
    at(h('span', { text: 'Key Repeat Rate' }), 127, 16), at(slider('Key Repeat Rate', { min: 0, max: 8, value: 6 }), 103, 48, 149), at(scale(149, 4, ['Slow', 'Fast']), 103, 69),
    at(h('div', { className: 'pref__divider', style: { height: '82px' } }), 297, 20),
    at(h('span', { text: 'Delay Until Repeat' }), 360, 16), at(slider('Delay Until Repeat', { min: 0, max: 4, value: 3 }), 343, 48, 149), at(scale(149, 5, ['Off', 'Short']), 343, 69), small('Long', 372, 76),
    at(test, 211, 119, 174),
  ];
}

function update({ openApp }: AppContext): HTMLElement[] {
  const often = popUp(h('select', { attrs: { 'aria-label': 'Check for updates' } }, ['Daily', 'Weekly', 'Monthly'].map((text) => h('option', { text }))));
  often.value = 'Weekly';
  const log = aquaButton('Show Log…', () => undefined);
  log.disabled = true;
  return [
    at(h('span', { text: 'Software Update checks for new and updated versions of your software based on information about your computer and current software.' }), 40, 21, 520),
    name('Update Software:', 151, 74),
    at(check('radio', 'Manually', false, undefined, 'update'), 153, 74),
    at(check('radio', 'Automatically', true, undefined, 'update'), 153, 93),
    at(h('span', { text: 'Check for updates:' }), 174, 120), at(often, 299, 118, 106),
    small('Checking occurs only when you have a network connection.', 174, 144),
    rule(23, 173, 548),
    name('Status:', 150, 188), at(hint('Software Update has not been used yet.'), 157, 190),
    at(log, 155, 229, 105), at(aquaButton('Update Now', () => openApp('safari')), 366, 229, 105),
  ];
}

function displays({ prefs }: AppContext): HTMLElement[] {
  const full = aquaButton(isFullscreen() ? 'Exit Full Screen' : 'Enter Full Screen', () => {
    void setFullscreen(!isFullscreen()).then(() => {
      full.textContent = isFullscreen() ? 'Exit Full Screen' : 'Enter Full Screen';
    });
  });
  full.disabled = !canFullscreen();
  return [
    name('Resolution:', 227, 21), at(h('span', { text: `${window.innerWidth} x ${window.innerHeight}` }), 236, 22),
    name('Colors:', 227, 47), at(h('span', { text: 'Millions' }), 236, 48),
    at(full, 236, 80),
    // Not in 10.0: the Public Beta's menu bar, which this site keeps as a choice.
    at(toggle(prefs, 'centeredAppleMenu', 'Center the Apple menu, as in the Public Beta'), 233, 112),
  ];
}

const nothing = (what: string) => (): HTMLElement[] => [
  at(h('span', { className: 'pref__nothing', text: `There is nothing for ${what} to set on this computer.` }), 40, 40, 515),
];
const inert = (id: string, title: string): Pane => ({ id, name: title, height: 200, render: nothing(title) });

/** In the order of the original's grid, seven to a row. */
export const PANES: Pane[] = [
  inert('classic', 'Classic'),
  inert('colorsync', 'ColorSync'),
  { id: 'datetime', name: 'Date & Time', height: 452, render: dateTime },
  { id: 'displays', name: 'Displays', height: 220, render: displays },
  { id: 'dock', name: 'Dock', height: 300, render: dock },
  inert('energy', 'Energy Saver'),
  { id: 'general', name: 'General', height: 283, render: general },
  inert('international', 'International'),
  inert('internet', 'Internet'),
  { id: 'keyboard', name: 'Keyboard', height: 248, render: keyboard },
  inert('login', 'Login'),
  { id: 'mouse', name: 'Mouse', height: 273, render: mouse },
  inert('network', 'Network'),
  inert('quicktime', 'QuickTime'),
  inert('screensaver', 'Screen Saver'),
  inert('sharing', 'Sharing'),
  { id: 'update', name: 'Software Update', height: 347, render: update },
  inert('sound', 'Sound'),
  inert('speech', 'Speech'),
  { id: 'startup', name: 'Startup Disk', height: 313, render: startup },
  inert('users', 'Users'),
];
