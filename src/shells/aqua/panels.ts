import { aquaButton, h } from '../../ui/aqua';
import { WALLPAPERS, wallpaperCss } from '../../ui/wallpapers';
import { at, check, name, rule, scale, slider } from '../../ui/controls';
import { pickFrom } from '../../ui/popup';
import type { PrefsStore } from '../../system/prefs';
import type { Registry } from '../../apps/registry';
import type { AppWindow } from '../../apps/types';

/** The windows 10.0 opens for itself: no application to load, one of each at most. */
export interface Panel {
  key: string;
  appId: string;
  title: string;
  /** With the title bar. */
  size: { w: number; h: number };
  /** How far down it opens, as a share of the room above and below it. */
  drop: number;
  /** Which buttons work besides closing. */
  buttons?: 'close' | 'close-min';
  small?: boolean;
  resizable?: boolean;
  mount(body: HTMLElement, win: AppWindow, close: () => void): void | (() => void);
}

export const aboutThisMac: Panel = {
  key: 'about-mac',
  appId: 'finder',
  title: 'About This Mac',
  size: { w: 267, h: 312 },
  drop: 0.2522,
  buttons: 'close',
  mount(body) {
    body.append(h('div', { className: 'about-mac' }, [
      h('img', { attrs: { src: 'aqua/about.png', alt: 'Mac OS X', width: '146', height: '169' } }),
      h('p', { className: 'about-mac__version', text: 'Version 10.0.3 (Build 4P13)' }),
      h('dl', { className: 'about-mac__facts' }, [
        h('dt', { text: 'Memory:' }), h('dd', { text: '1024 MB' }),
        h('dt', { text: 'Processor:' }), h('dd', { text: 'PowerPC G4' }),
      ]),
      h('p', { className: 'about-mac__legal', text: '™ & © Apple Computer. Inc. 1983-2001' }),
    ]));
  },
};

export function aboutApp(registry: Registry, appId: string): Panel {
  const app = registry.get(appId);
  const finder = appId === 'finder';
  const title = app?.menuName ?? app?.name ?? 'Finder';
  const lines = finder
    ? ['Finder', 'Mac OS X (v10.0)', '™ and © 2001 Apple Computer, Inc.\nAll Rights Reserved.']
    : [title, 'Version 1.0', 'Part of rafamarcen.com'];
  return {
    key: `about-${appId}`,
    appId,
    title: finder ? 'About The Finder' : `About ${title}`,
    size: { w: 288, h: 206 },
    drop: 0.2314,
    buttons: 'close-min',
    mount(body) {
      body.append(h('div', { className: 'about' }, [
        h('img', { className: 'about__icon', attrs: { src: app?.icon ?? 'icons/finder.png', alt: '' } }),
        ...lines.map((text) => h('p', { text, style: { whiteSpace: 'pre-line' } })),
      ]));
    },
  };
}

export interface RunningApp { id: string; name: string; icon: string }

export function forceQuit(running: () => RunningApp[], quit: (id: string) => void, relaunchFinder: () => void, watch: (fn: () => void) => () => void): Panel {
  return {
    key: 'force-quit',
    appId: 'finder',
    title: 'Force Quit Applications',
    size: { w: 346, h: 284 },
    drop: 0.2666,
    resizable: true,
    small: true,
    mount(body, win) {
      let chosen = 'finder';
      const list = h('div', { className: 'force__list well', attrs: { role: 'listbox', 'aria-label': 'Applications' } });
      const button = aquaButton('Force Quit', () => {
        const app = running().find((a) => a.id === chosen);
        if (!app) return;
        if (app.id === 'finder') return relaunchFinder();
        void win.sheet({
          text: `Do you want to force ${app.name} to quit?`,
          info: 'You will lose any unsaved changes.',
          buttons: ['Cancel', 'Force Quit'],
        }).then((answer) => { if (answer === 'Force Quit') quit(app.id); });
      });
      const paint = () => {
        const apps = running();
        if (!apps.some((a) => a.id === chosen)) chosen = apps[0]?.id ?? 'finder';
        list.replaceChildren(...apps.map((a) => {
          const row = h('button', { className: 'force__row', attrs: { type: 'button', role: 'option', 'aria-selected': String(a.id === chosen) } }, [
            h('img', { attrs: { src: a.icon, alt: '' } }),
            h('span', { text: a.name }),
          ]);
          row.addEventListener('click', () => {
            chosen = a.id;
            paint();
          });
          return row;
        }));
        button.textContent = chosen === 'finder' ? 'Relaunch' : 'Force Quit';
      };
      paint();
      body.append(h('div', { className: 'force laid-out' }, [
        at(h('p', { text: "If an application doesn't respond for a while, select its name and click Force Quit.", style: { margin: '0', lineHeight: '17px' } }), 22, 13, 300),
        at(list, 20, 59, 306),
        at(h('small', { text: 'You can open this window by pressing\nCommand+Option+Escape.' }), 22, 228),
        at(button, 244, 228, 82),
      ]));
      return watch(paint);
    },
  };
}

export function finderPreferences(prefs: PrefsStore): Panel {
  return {
    key: 'finder-preferences',
    appId: 'finder',
    title: 'Finder Preferences',
    size: { w: 444, h: 357 },
    drop: 0.5256,
    buttons: 'close-min',
    mount(body) {
      const picture = h('span');
      const show = () => { picture.style.backgroundImage = wallpaperCss(prefs.get().wallpaper); };
      show();

      const pick = aquaButton('Select Picture…', () => {
        const now = prefs.get().wallpaper;
        pickFrom(pick, WALLPAPERS.map((w) => ({ value: w.id, label: w.name })), now, (wallpaper) => prefs.set({ wallpaper }));
      });

      const { desktopIconSize, desktopDisks } = prefs.get();
      const size = slider('Icon Size', { min: 16, max: 128, value: desktopIconSize }, (value) => prefs.set({ desktopIconSize: value }));
      size.step = '16';
      const same = check('checkbox', 'Keep the same view when you open a folder in the same window', false);
      same.lastElementChild!.setAttribute('style', 'line-height: 17px; padding-top: 1px');

      body.append(h('div', { className: 'fprefs laid-out' }, [
        name('Desktop Picture:', 147, 44), at(h('span', { className: 'fprefs__well' }, [picture]), 157, 17), at(pick, 265, 42, 128),
        name('Icon Size:', 147, 105), at(size, 156, 104, 128), at(scale(128, 8, ['Small', 'Large']), 156, 126),
        name('Icon Arrangement:', 147, 164),
        at(check('radio', 'None', true, undefined, 'arrange'), 156, 164),
        at(check('radio', 'Always snap to grid', false, undefined, 'arrange'), 156, 184),
        name('Disks:', 147, 219),
        at(check('checkbox', 'Show disks on the Desktop', desktopDisks, (on) => prefs.set({ desktopDisks: on })), 156, 219),
        at(h('span', { className: 'hint', text: 'Disks include hard disks, servers and CDs.' }), 176, 237),
        rule(12, 266, 420),
        at(same, 28, 280, 350),
      ]));
      return prefs.subscribe(show);
    },
  };
}
