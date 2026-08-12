import type { AppContext, AppInstance } from '../types';
import { h, section } from '../../ui/aqua';
import type { Prefs, PrefsStore } from '../../system/prefs';

function row(label: string, control: HTMLElement): HTMLElement {
  return h('div', { className: 'cv-field', style: { alignItems: 'center', padding: '4px 0' } }, [
    h('span', { className: 'cv-field__label', text: label, style: { minWidth: '124px' } }),
    control,
  ]);
}

function select<K extends keyof Prefs>(
  prefs: PrefsStore,
  key: K,
  label: string,
  options: { value: string; label: string }[],
): HTMLSelectElement {
  const el = h('select', { attrs: { 'aria-label': label } });
  el.dataset.pref = String(key);
  for (const option of options) {
    el.append(h('option', { text: option.label, attrs: { value: option.value } }));
  }
  el.value = String(prefs.get()[key]);
  el.addEventListener('change', () => {
    prefs.set({ [key]: el.value } as unknown as Partial<Prefs>);
  });
  return el;
}

function toggle<K extends keyof Prefs>(prefs: PrefsStore, key: K, label: string): HTMLElement {
  const box = h('input', { attrs: { type: 'checkbox', 'aria-label': label } });
  box.dataset.pref = String(key);
  box.checked = Boolean(prefs.get()[key]);
  box.addEventListener('change', () => {
    prefs.set({ [key]: box.checked } as unknown as Partial<Prefs>);
  });
  return h('label', { style: { display: 'flex', gap: '6px', alignItems: 'center', padding: '3px 0' } }, [
    box,
    h('span', { text: label }),
  ]);
}

export function mount(container: HTMLElement, ctx: AppContext): AppInstance {
  const { prefs } = ctx;

  container.append(
    section('Appearance', [
      row(
        'Appearance',
        select(prefs, 'appearance', 'Appearance', [
          { value: 'blue', label: 'Blue' },
          { value: 'graphite', label: 'Graphite' },
        ]),
      ),
      toggle(prefs, 'centeredAppleMenu', 'Center the Apple menu (Public Beta style)'),
    ]),

    section('Dock', [
      row(
        'Position on screen',
        select(prefs, 'dockPosition', 'Dock position', [
          { value: 'bottom', label: 'Bottom' },
          { value: 'left', label: 'Left' },
          { value: 'right', label: 'Right' },
        ]),
      ),
      toggle(prefs, 'dockMagnification', 'Magnification'),
    ]),

    section('Interface', [
      row(
        'Shell',
        select(prefs, 'shellOverride', 'Shell', [
          { value: 'auto', label: 'Automatic' },
          { value: 'aqua', label: 'Mac OS X 10.0' },
          { value: 'iphoneos', label: 'iPhone OS 1.0' },
        ]),
      ),
      h('p', {
        text: 'Automatic uses iPhone OS below 768 px, or on any touch device.',
        style: { fontSize: '11px', color: 'var(--text-dim)', margin: '4px 0 0' },
      }),
    ]),
  );

  return {
    unmount() {
      container.innerHTML = '';
    },
  };
}
