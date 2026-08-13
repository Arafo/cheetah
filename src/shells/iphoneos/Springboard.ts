import { h } from '../../ui/aqua';
import type { Registry } from '../../apps/registry';
import type { AppManifest } from '../../apps/types';

export interface Springboard {
  el: HTMLElement;
}

const DOCK_SIZE = 4;

function appButton(manifest: AppManifest, onOpen: (id: string) => void): HTMLButtonElement {
  const btn = h('button', {
    className: 'ios-app',
    attrs: { type: 'button', 'aria-label': manifest.name },
  });
  btn.dataset.appId = manifest.id;
  btn.append(
    // Falls back to the desktop icon so a new app is never iconless.
    h('img', { attrs: { src: manifest.iconIOS ?? manifest.icon, alt: '' } }),
    h('span', { text: manifest.name }),
  );
  btn.addEventListener('click', () => onOpen(manifest.id));
  return btn;
}

/**
 * iPhone OS 1.0 home screen. Period-accurate omissions: no folders, no
 * multitasking, no App Store, and a fixed single page.
 */
export function createSpringboard(
  registry: Registry,
  onOpen: (appId: string) => void,
): Springboard {
  const apps = registry.forShell('iphoneos');
  const dockApps = apps.slice(0, DOCK_SIZE);
  const gridApps = apps.slice(DOCK_SIZE);

  const el = h('div', { className: 'ios-springboard' }, [
    h(
      'div',
      { className: 'ios-grid', attrs: { role: 'group', 'aria-label': 'Applications' } },
      gridApps.map((m) => appButton(m, onOpen)),
    ),
    h('div', { className: 'ios-dots' }, [h('span', { className: 'ios-dot', attrs: { 'data-active': 'true' } })]),
    h(
      'div',
      { className: 'ios-dock', attrs: { role: 'group', 'aria-label': 'Dock' } },
      dockApps.map((m) => appButton(m, onOpen)),
    ),
  ]);

  return { el };
}
