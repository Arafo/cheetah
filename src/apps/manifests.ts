import type { AppManifest, LinkAppManifest, WindowedAppManifest } from './types';
import { icons, iosIcons } from '../ui/icons';
import { cv } from '../content/cv';

export const resumeManifest: WindowedAppManifest = {
  id: 'resume',
  name: 'Résumé',
  icon: icons.resume,
  iconIOS: iosIcons['resume'],
  defaultSize: { w: 560, h: 560 },
  minSize: { w: 340, h: 260 },
  resizable: true,
  ios: { load: () => import('./resume/ios') },
  shells: ['aqua', 'iphoneos'],
  inDock: true,
  load: () => import('./resume/index'),
};

export const projectsManifest: WindowedAppManifest = {
  id: 'projects',
  name: 'Projects',
  icon: icons.projects,
  iconIOS: iosIcons['projects'],
  defaultSize: { w: 520, h: 460 },
  minSize: { w: 320, h: 280 },
  resizable: true,
  ios: { load: () => import('./projects/ios') },
  shells: ['aqua', 'iphoneos'],
  inDock: true,
  load: () => import('./projects/index'),
};

export const contactManifest: WindowedAppManifest = {
  id: 'contact',
  name: 'Contact',
  icon: icons.contact,
  iconIOS: iosIcons['contact'],
  defaultSize: { w: 440, h: 340 },
  minSize: { w: 300, h: 220 },
  resizable: true,
  ios: { name: 'Contacts', load: () => import('./contact/ios') },
  shells: ['aqua', 'iphoneos'],
  inDock: true,
  load: () => import('./contact/index'),
};

export const previewManifest: WindowedAppManifest = {
  id: 'preview',
  name: 'Preview',
  icon: icons.preview,
  defaultSize: { w: 600, h: 640 },
  minSize: { w: 320, h: 300 },
  resizable: true,
  // iPhone OS had no Preview. Its Résumé app opens the PDF itself.
  shells: ['aqua'],
  inDock: true,
  load: () => import('./preview/index'),
};

export const finderManifest: WindowedAppManifest = {
  id: 'finder',
  name: 'Finder',
  icon: icons.finder,
  // The size 10.0 opens its first window at.
  defaultSize: { w: 543, h: 427 },
  minSize: { w: 360, h: 240 },
  resizable: true,
  toolbar: true,
  shells: ['aqua'],
  inDock: true,
  load: () => import('./finder/index'),
};

export const safariManifest: WindowedAppManifest = {
  id: 'safari',
  name: 'Safari',
  icon: icons.safari,
  iconIOS: iosIcons['safari'],
  defaultSize: { w: 620, h: 480 },
  minSize: { w: 340, h: 260 },
  resizable: true,
  ios: { load: () => import('./safari/ios') },
  shells: ['aqua', 'iphoneos'],
  inDock: true,
  load: () => import('./safari/index'),
};

export const terminalManifest: WindowedAppManifest = {
  id: 'terminal',
  name: 'Terminal',
  icon: icons.terminal,
  defaultSize: { w: 503, h: 388 },
  minSize: { w: 320, h: 200 },
  resizable: true,
  // iPhone OS 1.0 had no Terminal, so it simply does not exist on that shell.
  shells: ['aqua'],
  inDock: true,
  load: () => import('./terminal/index'),
};

export const sysprefsManifest: WindowedAppManifest = {
  id: 'sysprefs',
  name: 'System Preferences',
  icon: icons.sysprefs,
  iconIOS: iosIcons['sysprefs'],
  menuName: 'System Prefs',
  defaultSize: { w: 595, h: 333 },
  minSize: { w: 595, h: 200 },
  resizable: false,
  ios: { name: 'Settings', load: () => import('./sysprefs/ios') },
  shells: ['aqua', 'iphoneos'],
  inDock: true,
  load: () => import('./sysprefs/index'),
};

export const itunesManifest: WindowedAppManifest = {
  id: 'itunes',
  name: 'iTunes',
  icon: icons.itunes,
  iconIOS: iosIcons['itunes'],
  defaultSize: { w: 540, h: 400 },
  minSize: { w: 320, h: 240 },
  resizable: true,
  ios: { name: 'iPod', load: () => import('./itunes/ios') },
  shells: ['aqua', 'iphoneos'],
  inDock: true,
  load: () => import('./itunes/index'),
};

export const doomManifest: WindowedAppManifest = {
  id: 'doom',
  name: 'Doom',
  icon: icons.doom,
  defaultSize: { w: 640, h: 440 },
  minSize: { w: 320, h: 240 },
  resizable: true,
  shells: ['aqua'],
  inDock: true,
  load: () => import('./doom/index'),
};

export const palabroManifest: WindowedAppManifest = {
  id: 'palabro',
  name: 'Palabro',
  icon: icons.palabro,
  iconIOS: iosIcons['palabro'],
  // Roughly the shape the game lays itself out at, so it needs no scrolling.
  defaultSize: { w: 420, h: 620 },
  minSize: { w: 320, h: 440 },
  resizable: true,
  ios: { statusBar: 'black' },
  shells: ['aqua', 'iphoneos'],
  inDock: true,
  load: () => import('./palabro/index'),
};

export const lapTimesManifest: LinkAppManifest = {
  id: 'laptimes',
  name: 'Lap Times',
  icon: icons.laptimes,
  iconIOS: iosIcons['laptimes'],
  // A native iOS app has nothing to run in a browser window, so its tile is a
  // way to the App Store listing.
  href: 'https://apps.apple.com/app/lap-times/id6757886837',
  shells: ['aqua', 'iphoneos'],
  inDock: true,
};

/** Apps that only ever existed on the phone. They have no window to size. */
const phoneOnly = (
  id: string,
  name: string,
  load: WindowedAppManifest['load'],
  statusBar: 'default' | 'black' | 'translucent' = 'default',
): WindowedAppManifest => ({
  id,
  name,
  icon: iosIcons[id]!,
  iconIOS: iosIcons[id],
  ios: { statusBar },
  defaultSize: { w: 320, h: 460 },
  minSize: { w: 320, h: 460 },
  resizable: false,
  shells: ['iphoneos'],
  inDock: false,
  load,
});

export const calculatorManifest = phoneOnly('calculator', 'Calculator', () => import('./calculator/ios'), 'black');
export const calendarManifest = phoneOnly('calendar', 'Calendar', () => import('./calendar/ios'));
export const clockManifest = phoneOnly('clock', 'Clock', () => import('./clock/ios'));
export const photosManifest = phoneOnly('photos', 'Photos', () => import('./photos/ios'), 'translucent');

export const youtubeManifest: LinkAppManifest = {
  id: 'youtube',
  name: 'YouTube',
  icon: iosIcons['youtube']!,
  iconIOS: iosIcons['youtube'],
  href: cv.links.find((l) => l.label === 'YouTube')!.href,
  shells: ['iphoneos'],
  inDock: false,
};

export const coreApps: AppManifest[] = [
  finderManifest,
  resumeManifest,
  projectsManifest,
  contactManifest,
  previewManifest,
  safariManifest,
  terminalManifest,
  itunesManifest,
  palabroManifest,
  lapTimesManifest,
  doomManifest,
  sysprefsManifest,
  calculatorManifest,
  calendarManifest,
  clockManifest,
  photosManifest,
  youtubeManifest,
];
