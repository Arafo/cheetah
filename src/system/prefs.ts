/** Without an address it is a folder. `parent` is the folder it is in, if any. */
export interface IOSBookmark {
  id: string;
  title: string;
  url?: string;
  parent?: string;
}

export interface IOSContact {
  id: string;
  /** A wallpaper id, from the phone's only album. */
  photo?: string;
  items: { kind: string; label?: string; value: string }[];
}

export interface Prefs {
  appearance: 'blue' | 'graphite';
  dockPosition: 'bottom' | 'left' | 'right';
  dockMagnification: boolean;
  wallpaper: string;
  centeredAppleMenu: boolean;
  hasBooted: boolean;
  /** 'auto' picks by viewport and pointer; the others force a shell. */
  shellOverride: 'auto' | 'aqua' | 'iphoneos';
  /** A file name from /Library/Wallpaper; the home and lock screens show it. */
  iosWallpaper: string;
  /** 0 to 1, as the Settings slider has it. */
  iosBrightness: number;
  ios24Hour: boolean;
  /** The visitor's own, in order. The ones Safari comes with are not stored. */
  iosBookmarks: IOSBookmark[];
  /** Addresses of the built-in bookmarks they deleted. */
  iosDeletedBookmarks: string[];
  /** People they added; the card the phone comes with is not stored. */
  iosContacts: IOSContact[];
  /** Time zone ids on the World Clock tab. */
  iosCities: string[];
  iosAlarms: { hour: number; minute: number; on: boolean }[];
}

export const DEFAULT_PREFS: Prefs = {
  appearance: 'blue',
  dockPosition: 'bottom',
  dockMagnification: true,
  wallpaper: 'aqua-blue',
  centeredAppleMenu: false,
  hasBooted: false,
  shellOverride: 'auto',
  iosWallpaper: '101',
  iosBrightness: 1,
  ios24Hour: false,
  iosBookmarks: [],
  iosDeletedBookmarks: [],
  iosContacts: [],
  iosCities: ['America/Los_Angeles', 'Europe/Madrid'],
  iosAlarms: [],
};

const KEY = 'aqua.prefs';

export interface PrefsStore {
  get(): Prefs;
  set(patch: Partial<Prefs>): void;
  subscribe(fn: (p: Prefs) => void): () => void;
}

function load(): Prefs {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULT_PREFS };
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const out = { ...DEFAULT_PREFS };
    for (const key of Object.keys(DEFAULT_PREFS) as (keyof Prefs)[]) {
      if (key in parsed) (out[key] as unknown) = parsed[key];
    }
    return out;
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export function createPrefs(): PrefsStore {
  let state = load();
  const subscribers = new Set<(p: Prefs) => void>();

  return {
    get: () => state,
    set(patch) {
      state = { ...state, ...patch };
      try {
        localStorage.setItem(KEY, JSON.stringify(state));
      } catch {
        // Private browsing or quota exceeded - preferences degrade to session-only.
      }
      for (const fn of subscribers) fn(state);
    },
    subscribe(fn) {
      subscribers.add(fn);
      return () => {
        subscribers.delete(fn);
      };
    },
  };
}
