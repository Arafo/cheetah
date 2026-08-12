export interface Prefs {
  appearance: 'blue' | 'graphite';
  dockPosition: 'bottom' | 'left' | 'right';
  dockMagnification: boolean;
  wallpaper: string;
  centeredAppleMenu: boolean;
  hasBooted: boolean;
  /** 'auto' picks by viewport and pointer; the others force a shell. */
  shellOverride: 'auto' | 'aqua' | 'iphoneos';
}

export const DEFAULT_PREFS: Prefs = {
  appearance: 'blue',
  dockPosition: 'bottom',
  dockMagnification: true,
  wallpaper: 'aqua-blue',
  centeredAppleMenu: false,
  hasBooted: false,
  shellOverride: 'auto',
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
        // Private browsing or quota exceeded — preferences degrade to session-only.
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
