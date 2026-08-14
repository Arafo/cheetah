import type { AppManifest } from './types';
import { icons, iosIcons } from '../ui/icons';

export const aboutManifest: AppManifest = {
  id: 'about',
  name: 'About Me',
  icon: icons.about,
  iconIOS: iosIcons['about'],
  defaultSize: { w: 460, h: 420 },
  minSize: { w: 320, h: 240 },
  resizable: true,
  shells: ['aqua', 'iphoneos'],
  inDock: true,
  load: () => import('./about/index'),
};

export const resumeManifest: AppManifest = {
  id: 'resume',
  name: 'Résumé',
  icon: icons.resume,
  iconIOS: iosIcons['resume'],
  defaultSize: { w: 560, h: 560 },
  minSize: { w: 340, h: 260 },
  resizable: true,
  shells: ['aqua', 'iphoneos'],
  inDock: true,
  load: () => import('./resume/index'),
};

export const projectsManifest: AppManifest = {
  id: 'projects',
  name: 'Projects',
  icon: icons.projects,
  iconIOS: iosIcons['projects'],
  defaultSize: { w: 520, h: 460 },
  minSize: { w: 320, h: 280 },
  resizable: true,
  shells: ['aqua', 'iphoneos'],
  inDock: true,
  load: () => import('./projects/index'),
};

export const contactManifest: AppManifest = {
  id: 'contact',
  name: 'Contact',
  icon: icons.contact,
  iconIOS: iosIcons['contact'],
  defaultSize: { w: 440, h: 340 },
  minSize: { w: 300, h: 220 },
  resizable: true,
  shells: ['aqua', 'iphoneos'],
  inDock: true,
  load: () => import('./contact/index'),
};

export const previewManifest: AppManifest = {
  id: 'preview',
  name: 'Preview',
  icon: icons.preview,
  iconIOS: iosIcons['preview'],
  defaultSize: { w: 600, h: 640 },
  minSize: { w: 320, h: 300 },
  resizable: true,
  shells: ['aqua', 'iphoneos'],
  inDock: true,
  load: () => import('./preview/index'),
};

export const finderManifest: AppManifest = {
  id: 'finder',
  name: 'Finder',
  icon: icons.finder,
  // Wide enough for two columns plus the preview pane without immediately scrolling.
  defaultSize: { w: 660, h: 400 },
  minSize: { w: 360, h: 240 },
  resizable: true,
  shells: ['aqua'],
  inDock: true,
  load: () => import('./finder/index'),
};

export const safariManifest: AppManifest = {
  id: 'safari',
  name: 'Safari',
  icon: icons.safari,
  iconIOS: iosIcons['safari'],
  defaultSize: { w: 620, h: 480 },
  minSize: { w: 340, h: 260 },
  resizable: true,
  shells: ['aqua', 'iphoneos'],
  inDock: true,
  load: () => import('./safari/index'),
};

export const terminalManifest: AppManifest = {
  id: 'terminal',
  name: 'Terminal',
  icon: icons.terminal,
  defaultSize: { w: 560, h: 380 },
  minSize: { w: 320, h: 200 },
  resizable: true,
  // iPhone OS 1.0 had no Terminal, so it simply does not exist on that shell.
  shells: ['aqua'],
  inDock: true,
  load: () => import('./terminal/index'),
};

export const sysprefsManifest: AppManifest = {
  id: 'sysprefs',
  name: 'System Preferences',
  icon: icons.sysprefs,
  iconIOS: iosIcons['sysprefs'],
  defaultSize: { w: 460, h: 460 },
  minSize: { w: 320, h: 280 },
  resizable: true,
  shells: ['aqua', 'iphoneos'],
  inDock: true,
  load: () => import('./sysprefs/index'),
};

export const itunesManifest: AppManifest = {
  id: 'itunes',
  name: 'iTunes',
  icon: icons.itunes,
  iconIOS: iosIcons['itunes'],
  defaultSize: { w: 540, h: 400 },
  minSize: { w: 320, h: 240 },
  resizable: true,
  shells: ['aqua', 'iphoneos'],
  inDock: true,
  load: () => import('./itunes/index'),
};

export const chessManifest: AppManifest = {
  id: 'chess',
  name: 'Chess',
  icon: icons.chess,
  iconIOS: iosIcons['chess'],
  defaultSize: { w: 360, h: 470 },
  minSize: { w: 330, h: 400 },
  resizable: true,
  shells: ['aqua', 'iphoneos'],
  inDock: true,
  load: () => import('./chess/index'),
};

export const minesweeperManifest: AppManifest = {
  id: 'minesweeper',
  name: 'Minesweeper',
  icon: icons.minesweeper,
  iconIOS: iosIcons['minesweeper'],
  defaultSize: { w: 300, h: 340 },
  minSize: { w: 260, h: 300 },
  resizable: true,
  shells: ['aqua', 'iphoneos'],
  inDock: true,
  load: () => import('./minesweeper/index'),
};

export const doomManifest: AppManifest = {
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

export const palabroManifest: AppManifest = {
  id: 'palabro',
  name: 'Palabro',
  icon: icons.palabro,
  iconIOS: iosIcons['palabro'],
  // Roughly the shape the game lays itself out at, so it needs no scrolling.
  defaultSize: { w: 420, h: 620 },
  minSize: { w: 320, h: 440 },
  resizable: true,
  shells: ['aqua', 'iphoneos'],
  inDock: true,
  load: () => import('./palabro/index'),
};

export const coreApps: AppManifest[] = [
  finderManifest,
  aboutManifest,
  resumeManifest,
  projectsManifest,
  contactManifest,
  previewManifest,
  safariManifest,
  terminalManifest,
  itunesManifest,
  chessManifest,
  minesweeperManifest,
  palabroManifest,
  doomManifest,
  sysprefsManifest,
];
