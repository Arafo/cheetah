import type { AppManifest } from '../types';

export const demoManifest: AppManifest = {
  id: 'demo',
  name: 'About Me',
  icon: 'icons/demo.png',
  defaultSize: { w: 420, h: 300 },
  minSize: { w: 280, h: 180 },
  resizable: true,
  shells: ['aqua', 'iphoneos'],
  inDock: true,
  load: () => import('./index'),
};
