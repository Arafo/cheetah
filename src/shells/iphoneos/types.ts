import type { AppContext } from '../../apps/types';

/** Grey gradient, black, or the translucent black Photos uses. */
export type StatusBarStyle = 'default' | 'black' | 'translucent';

/** What an iPhone rendition may reach for, on top of what every app gets. */
export interface IOSAppContext extends AppContext {
  setStatusBar(style: StatusBarStyle): void;
}
