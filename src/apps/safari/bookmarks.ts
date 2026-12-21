import { cv } from '../../content/cv';
import type { IOSBookmark, PrefsStore } from '../../system/prefs';

export interface Entry extends IOSBookmark {
  /** As Apple's own were: can be deleted, but not renamed or moved. */
  builtIn?: boolean;
  /** Refuses to be framed, so it opens in the real browser. */
  outside?: boolean;
}

const BUILT_IN: Entry[] = [
  { label: 'Google', href: 'https://www.google.com/', outside: false },
  { label: 'Palabro', href: 'https://palabro.app/', outside: false },
  ...cv.links.map((l) => ({ label: l.label, href: l.href, outside: l.label !== 'Blog' })),
].map((b) => ({ id: b.href, title: b.label, url: b.href, builtIn: true, outside: b.outside }));

export const host = (url: string) => url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');

let made = 0;
export const newId = () => `${Date.now().toString(36)}-${(made += 1)}`;

const own = (prefs: PrefsStore): IOSBookmark[] =>
  // An earlier version kept bare addresses.
  (prefs.get().iosBookmarks as (IOSBookmark | string)[]).map((b) =>
    typeof b === 'string' ? { id: b, title: host(b), url: b } : b);

/** What is in a folder, or on the first page. */
export function entries(prefs: PrefsStore, parent?: string): Entry[] {
  const mine = own(prefs).filter((b) => b.parent === parent);
  if (parent) return mine;
  const gone = prefs.get().iosDeletedBookmarks;
  return [...BUILT_IN.filter((b) => !gone.includes(b.id)), ...mine];
}

/** Adds it, or replaces the one with the same id. */
export function put(prefs: PrefsStore, bookmark: IOSBookmark): void {
  const all = own(prefs);
  const known = all.some((b) => b.id === bookmark.id);
  prefs.set({ iosBookmarks: known ? all.map((b) => (b.id === bookmark.id ? bookmark : b)) : [...all, bookmark] });
}

/** A folder takes what is in it along. */
export function remove(prefs: PrefsStore, id: string): void {
  if (BUILT_IN.some((b) => b.id === id)) {
    prefs.set({ iosDeletedBookmarks: [...prefs.get().iosDeletedBookmarks, id] });
    return;
  }
  const all = own(prefs);
  const gone = new Set([id]);
  for (let before = 0; before !== gone.size;) {
    before = gone.size;
    for (const b of all) if (b.parent && gone.has(b.parent)) gone.add(b.id);
  }
  prefs.set({ iosBookmarks: all.filter((b) => !gone.has(b.id)) });
}

/** Puts one of the visitor's own at `index` among its neighbours. */
export function move(prefs: PrefsStore, id: string, index: number): void {
  const all = own(prefs);
  const moved = all.find((b) => b.id === id);
  if (!moved) return;
  const rest = all.filter((b) => b.id !== id);
  const next = rest.filter((b) => b.parent === moved.parent)[index];
  rest.splice(next ? rest.indexOf(next) : rest.length, 0, moved);
  prefs.set({ iosBookmarks: rest });
}

export interface FolderChoice {
  id?: string;
  title: string;
  depth: number;
}

/** Every folder in outline order, less `except` and whatever is inside it. */
export function folders(prefs: PrefsStore, except?: string): FolderChoice[] {
  const all = own(prefs).filter((b) => b.url === undefined && b.id !== except);
  const under = (parent: string | undefined, depth: number): FolderChoice[] =>
    all.filter((b) => b.parent === parent).flatMap((b) => [{ id: b.id, title: b.title, depth }, ...under(b.id, depth + 1)]);
  return [{ title: 'Bookmarks', depth: 0 }, ...under(undefined, 1)];
}
