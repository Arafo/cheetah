import type { AppInstance } from '../types';
import type { IOSAppContext } from '../../shells/iphoneos/types';
import type { Prefs } from '../../system/prefs';
import { DEFAULT_PREFS } from '../../system/prefs';
import { cv } from '../../content/cv';
import { h } from '../../ui/aqua';
import { LIBRARY } from '../itunes/index';
import { canFullscreen, isFullscreen, setFullscreen } from '../../system/fullscreen';
import { actionSheet, createNav, glassButton, groupedTable, prose, scrollView, slider, switchControl } from '../../shells/iphoneos/uikit';
import { IOS_WALLPAPERS, wallpaperThumb, wallpaperUrl } from '../../shells/iphoneos/wallpapers';
import general from '../../shells/iphoneos/art/settings/Settings.png';
import display from '../../shells/iphoneos/art/settings/Settings-Display.png';

const INTERFACES: { value: Prefs['shellOverride']; label: string }[] = [
  { value: 'auto', label: 'Automatic' },
  { value: 'iphoneos', label: 'iPhone' },
  { value: 'aqua', label: 'Mac OS X' },
];

/** Settings. Only rows that change something here made it across from the original. */
export function mount(container: HTMLElement, ctx: IOSAppContext): AppInstance {
  const { prefs } = ctx;

  const brightness = () => groupedTable([{
    cells: [{
      className: 'ios-cell--brightness',
      body: slider('Brightness', prefs.get().iosBrightness, (v) => prefs.set({ iosBrightness: v })),
    }],
  }]);

  function wallpaper(): void {
    const grid = h('div', { className: 'photos__grid' }, IOS_WALLPAPERS.map((id, i) => {
      const btn = h('button', { attrs: { type: 'button', 'aria-label': `Wallpaper ${i + 1}` } }, [
        h('img', { attrs: { src: wallpaperThumb(id), alt: '' } }),
      ]);
      btn.addEventListener('click', () => preview(id));
      return btn;
    }));
    nav.push({ title: 'Wallpaper', view: scrollView([grid], 'photos__album') });
  }

  /** Covers the whole screen, status bar included, as setting one always did. */
  function preview(id: string): void {
    ctx.setStatusBar('translucent');
    const close = () => {
      ctx.setStatusBar('default');
      sheet.remove();
    };
    const cancel = glassButton('Cancel', 'silver', close);
    cancel.dataset.color = 'dark';
    const sheet = h('div', { className: 'wallpaper-preview', attrs: { role: 'dialog', 'aria-label': 'Wallpaper Preview' } }, [
      h('h2', { text: 'Wallpaper Preview' }),
      h('div', {}, [
        cancel,
        glassButton('Set Wallpaper', 'silver', () => {
          prefs.set({ iosWallpaper: id });
          close();
        }),
      ]),
    ]);
    sheet.style.backgroundImage = `url("${wallpaperUrl(id)}")`;
    container.append(sheet);
  }

  const about = () => groupedTable([
    {
      header: 'iPhone',
      cells: [
        { label: 'Network', value: 'adidas' },
        { label: 'Songs', value: String(LIBRARY.length) },
        { label: 'Photos', value: String(IOS_WALLPAPERS.length) },
        { label: 'Version', value: '1.1 (3A101a)' },
        { label: 'Engineer', value: cv.shortName },
      ],
    },
    {
      cells: [{
        label: 'Legal',
        chevron: true,
        onTap: () => nav.push({
          title: 'Legal',
          view: groupedTable([{
            cells: [{
              body: prose(
                'A tribute, not an emulator. Built from scratch in TypeScript, measured against iPhone OS 1.1. ' +
                'iPhone, iPod and the interface artwork belong to Apple Inc.; this site is not affiliated with Apple.',
              ),
            }],
          }]),
        }),
      }],
    },
  ]);

  const dateTime = () => groupedTable([{
    cells: [{
      label: '24-Hour Time',
      control: switchControl('24-Hour Time', prefs.get().ios24Hour, (on) => prefs.set({ ios24Hour: on })),
    }],
  }]);

  /** Switching to Mac OS X swaps the shell at once, taking this app with it. */
  const displayAs = () => groupedTable([{
    cells: INTERFACES.map(({ value, label }) => ({
      label,
      checked: prefs.get().shellOverride === value,
      onTap: (row: HTMLElement) => {
        row.parentElement!.querySelectorAll('.ios-cell__check').forEach((c) => c.remove());
        row.append(h('i', { className: 'ios-cell__check' }));
        interfaceRow().textContent = label;
        prefs.set({ shellOverride: value });
      },
    })),
    footer: 'Automatic shows the iPhone on small screens and touch devices, and Mac OS X everywhere else.',
  }]);
  const interfaceRow = () => root.querySelector<HTMLElement>('.settings-interface .ios-cell__value')!;

  const reset = () => groupedTable([{
    cells: [{
      label: 'Reset All Settings',
      className: 'ios-cell--center',
      onTap: () => actionSheet(
        'This will reset all settings. No data or media will be deleted.',
        [
          {
            label: 'Reset All Settings',
            style: 'destroy',
            onTap: () => {
              // Stay on this shell, already unlocked: a reset is not a first visit.
              prefs.set({ ...DEFAULT_PREFS, shellOverride: prefs.get().shellOverride, hasBooted: true });
              nav.pop();
            },
          },
          { label: 'Cancel', style: 'cancel' },
        ],
      ),
    }],
  }]);

  const generalScreen = () => groupedTable([{
    cells: [
      { label: 'About', chevron: true, onTap: () => nav.push({ title: 'About', view: about() }) },
      { label: 'Date & Time', chevron: true, onTap: () => nav.push({ title: 'Date & Time', view: dateTime() }) },
      { label: 'Reset', chevron: true, onTap: () => nav.push({ title: 'Reset', view: reset() }) },
    ],
  }]);

  // Android can hide its bars from here. An iPhone cannot, so it has no such row.
  const fullScreen = switchControl('Full Screen', isFullscreen(), (on) => void setFullscreen(on).then(syncFullScreen));
  /** The phone's own gestures leave full screen too, and a browser can refuse it. */
  function syncFullScreen(): void {
    fullScreen.setAttribute('aria-checked', String(isFullscreen()));
  }
  document.addEventListener('fullscreenchange', syncFullScreen);
  // Opened from an icon, it may be full screen already, with nothing to switch.
  const offerFullScreen = canFullscreen()
    && (isFullscreen() || !window.matchMedia?.('(display-mode: fullscreen)').matches);

  const interfaceLabel = INTERFACES.find((i) => i.value === prefs.get().shellOverride)?.label ?? 'Automatic';
  const root = groupedTable([
    {
      cells: [
        { label: 'Brightness', icon: display, chevron: true, onTap: () => nav.push({ title: 'Brightness', view: brightness() }) },
        { label: 'Wallpaper', icon: 'icons/ipod/photos.png', chevron: true, onTap: wallpaper },
      ],
    },
    {
      cells: [
        { label: 'General', icon: general, chevron: true, onTap: () => nav.push({ title: 'General', view: generalScreen() }) },
        {
          label: 'Interface',
          icon: 'icons/ipod/finder.png',
          value: interfaceLabel,
          chevron: true,
          className: 'settings-interface',
          onTap: () => nav.push({ title: 'Interface', view: displayAs() }),
        },
        ...(offerFullScreen ? [{ label: 'Full Screen', icon: display, control: fullScreen }] : []),
      ],
    },
  ]);

  const nav = createNav({ title: 'Settings', view: root });
  container.append(nav.el);
  return {
    back() {
      const open = container.querySelector('.wallpaper-preview');
      if (!open) return nav.pop();
      open.remove();
      ctx.setStatusBar('default');
      return true;
    },
    unmount() {
      document.removeEventListener('fullscreenchange', syncFullScreen);
      nav.destroy();
    },
  };
}
