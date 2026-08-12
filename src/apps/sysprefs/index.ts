import type { AppContext, AppInstance } from '../types';
import { h } from '../../ui/aqua';
import type { Prefs, PrefsStore } from '../../system/prefs';
import { WALLPAPERS } from '../../ui/wallpapers';

/**
 * System Preferences, Mac OS X 10.0.
 *
 * The original is a two-level app: a categorised grid of pane icons, and a "Show All"
 * toolbar button to get back to it. A flat settings form would be the modern shape,
 * not this one.
 */

interface Pane {
  id: string;
  name: string;
  category: string;
  glyph: string;
  tint: string;
  render(prefs: PrefsStore): (Node | null)[];
}

function row(label: string, control: HTMLElement, hint?: string): HTMLElement {
  return h('div', { className: 'pref__row' }, [
    h('span', { className: 'pref__label', text: label }),
    h('div', { className: 'pref__control' }, [
      control,
      hint ? h('p', { className: 'pref__hint', text: hint }) : null,
    ]),
  ]);
}

function select<K extends keyof Prefs>(
  prefs: PrefsStore,
  key: K,
  label: string,
  options: { value: string; label: string }[],
): HTMLSelectElement {
  const el = h('select', { className: 'pref__select', attrs: { 'aria-label': label } });
  el.dataset.pref = String(key);
  for (const o of options) el.append(h('option', { text: o.label, attrs: { value: o.value } }));
  el.value = String(prefs.get()[key]);
  el.addEventListener('change', () => prefs.set({ [key]: el.value } as unknown as Partial<Prefs>));
  return el;
}

function toggle<K extends keyof Prefs>(prefs: PrefsStore, key: K, label: string): HTMLElement {
  const box = h('input', { attrs: { type: 'checkbox', 'aria-label': label } });
  box.dataset.pref = String(key);
  box.checked = Boolean(prefs.get()[key]);
  box.addEventListener('change', () => prefs.set({ [key]: box.checked } as unknown as Partial<Prefs>));
  return h('label', { className: 'pref__check' }, [box, h('span', { text: label })]);
}

const PANES: Pane[] = [
  {
    id: 'desktop',
    name: 'Desktop',
    category: 'Personal',
    glyph: '▤',
    tint: '#4f86c6',
    render: (prefs) => {
      const grid = h('div', { className: 'pref__wallgrid', attrs: { role: 'radiogroup', 'aria-label': 'Desktop picture' } });
      const paint = () => {
        grid.replaceChildren(
          ...WALLPAPERS.map((w) => {
            const swatch = h('button', {
              className: 'pref__wall',
              attrs: {
                type: 'button',
                role: 'radio',
                'aria-checked': String(prefs.get().wallpaper === w.id),
                'aria-label': w.name,
              },
            });
            swatch.dataset.wallpaper = w.id;
            swatch.style.backgroundImage = w.css;
            swatch.append(h('span', { className: 'pref__wallname', text: w.name }));
            swatch.addEventListener('click', () => {
              prefs.set({ wallpaper: w.id });
              paint();
            });
            return swatch;
          }),
        );
      };
      paint();
      return [h('h3', { className: 'pref__title', text: 'Desktop Picture' }), grid];
    },
  },
  {
    id: 'general',
    name: 'General',
    category: 'Personal',
    glyph: '◐',
    tint: '#8a8f95',
    render: (prefs) => [
      h('h3', { className: 'pref__title', text: 'Appearance' }),
      row(
        'Appearance:',
        select(prefs, 'appearance', 'Appearance', [
          { value: 'blue', label: 'Blue' },
          { value: 'graphite', label: 'Graphite' },
        ]),
        'For the overall look of buttons, menus and windows.',
      ),
      row('Apple menu:', toggle(prefs, 'centeredAppleMenu', 'Center it, as in the Public Beta'),
        'Cheetah moved the Apple menu back to the left after the Public Beta centered it.'),
    ],
  },
  {
    id: 'dock',
    name: 'Dock',
    category: 'Personal',
    glyph: '▭',
    tint: '#3f9a6a',
    render: (prefs) => [
      h('h3', { className: 'pref__title', text: 'Dock' }),
      row(
        'Position on screen:',
        select(prefs, 'dockPosition', 'Dock position', [
          { value: 'bottom', label: 'Bottom' },
          { value: 'left', label: 'Left' },
          { value: 'right', label: 'Right' },
        ]),
      ),
      row('Magnification:', toggle(prefs, 'dockMagnification', 'Magnify icons on hover')),
    ],
  },
  {
    id: 'displays',
    name: 'Displays',
    category: 'Hardware',
    glyph: '▣',
    tint: '#c2843c',
    render: (prefs) => [
      h('h3', { className: 'pref__title', text: 'Display' }),
      row(
        'Interface:',
        select(prefs, 'shellOverride', 'Shell', [
          { value: 'auto', label: 'Automatic' },
          { value: 'aqua', label: 'Mac OS X 10.0' },
          { value: 'iphoneos', label: 'iPhone OS 1.0' },
        ]),
        'Automatic uses iPhone OS below 768 px, or on any touch device.',
      ),
    ],
  },
  {
    id: 'about',
    name: 'About',
    category: 'System',
    glyph: '◉',
    tint: '#6f5fae',
    render: () => [
      h('h3', { className: 'pref__title', text: 'About This Mac' }),
      h('dl', { className: 'pref__about' }, [
        h('dt', { text: 'System' }), h('dd', { text: 'Mac OS X 10.0 (Cheetah)' }),
        h('dt', { text: 'Build' }), h('dd', { text: '4K78' }),
        h('dt', { text: 'Processor' }), h('dd', { text: 'PowerPC G4' }),
        h('dt', { text: 'Memory' }), h('dd', { text: '256 MB SDRAM' }),
      ]),
      h('p', {
        className: 'pref__hint',
        text: 'A tribute, not an emulator. Built from scratch in TypeScript.',
      }),
    ],
  },
];

const CATEGORIES = ['Personal', 'Hardware', 'System'];

export function mount(container: HTMLElement, ctx: AppContext): AppInstance {
  container.style.padding = '0';
  const { prefs } = ctx;

  const body = h('div', { className: 'pref__body' });

  const showAll = h('button', {
    className: 'pref__toolbtn',
    text: 'Show All',
    attrs: { type: 'button' },
  });
  const title = h('span', { className: 'pref__windowtitle' });

  function showGrid(): void {
    title.textContent = 'System Preferences';
    showAll.disabled = true;

    body.replaceChildren(
      ...CATEGORIES.map((category) =>
        h('section', { className: 'pref__category' }, [
          h('h2', { className: 'pref__cattitle', text: category }),
          h(
            'div',
            { className: 'pref__grid' },
            PANES.filter((p) => p.category === category).map((pane) => {
              const btn = h('button', {
                className: 'pref__pane',
                attrs: { type: 'button', 'aria-label': pane.name },
              });
              btn.dataset.pane = pane.id;
              const badge = h('span', { className: 'pref__paneicon', text: pane.glyph });
              badge.style.background = `linear-gradient(180deg, ${pane.tint}, ${pane.tint}bb)`;
              btn.append(badge, h('span', { text: pane.name }));
              btn.addEventListener('click', () => showPane(pane));
              return btn;
            }),
          ),
        ]),
      ),
    );
  }

  function showPane(pane: Pane): void {
    title.textContent = pane.name;
    showAll.disabled = false;
    body.replaceChildren(h('div', { className: 'pref__pane-body' }, pane.render(prefs)));
  }

  showAll.addEventListener('click', showGrid);

  container.append(
    h('div', { className: 'pref' }, [
      h('div', { className: 'pref__toolbar' }, [showAll, title]),
      body,
    ]),
  );

  showGrid();

  return {
    unmount() {
      container.innerHTML = '';
      container.removeAttribute('style');
    },
  };
}
