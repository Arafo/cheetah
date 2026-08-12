import type { AppManifest } from './types';
import { icons } from '../ui/icons';

export const aboutManifest: AppManifest = {
  id: 'about',
  name: 'About Me',
  icon: icons.about,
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
  defaultSize: { w: 480, h: 320 },
  minSize: { w: 300, h: 200 },
  resizable: true,
  shells: ['aqua'],
  inDock: true,
  load: () => import('./finder/index'),
};

export const coreApps: AppManifest[] = [
  finderManifest,
  aboutManifest,
  resumeManifest,
  projectsManifest,
  contactManifest,
  previewManifest,
];
