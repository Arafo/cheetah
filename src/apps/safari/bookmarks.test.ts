import { beforeEach, describe, expect, it } from 'vitest';
import { createPrefs } from '../../system/prefs';
import type { PrefsStore } from '../../system/prefs';
import { entries, folders, move, put, remove } from './bookmarks';

let prefs: PrefsStore;
const mine = (parent?: string) => entries(prefs, parent).filter((b) => !b.builtIn).map((b) => b.id);

beforeEach(() => {
  localStorage.clear();
  prefs = createPrefs();
  put(prefs, { id: 'a', title: 'A', url: 'https://a.example/' });
  put(prefs, { id: 'f', title: 'Folder' });
  put(prefs, { id: 'b', title: 'B', url: 'https://b.example/' });
});

describe('Safari bookmarks', () => {
  it('lists the built-in ones first, then the visitor’s', () => {
    const all = entries(prefs);
    expect(all[0]).toMatchObject({ title: 'Google', builtIn: true });
    expect(all.slice(-3).map((b) => b.id)).toEqual(['a', 'f', 'b']);
  });

  it('replaces a bookmark in place', () => {
    put(prefs, { id: 'a', title: 'Renamed', url: 'https://a.example/' });
    expect(mine()).toEqual(['a', 'f', 'b']);
    expect(entries(prefs).find((b) => b.id === 'a')!.title).toBe('Renamed');
  });

  it('remembers that a built-in one was deleted', () => {
    remove(prefs, 'https://www.google.com/');
    expect(entries(createPrefs()).some((b) => b.title === 'Google')).toBe(false);
  });

  it('deletes a folder with everything in it, at any depth', () => {
    put(prefs, { id: 'inner', title: 'Inner', parent: 'f' });
    put(prefs, { id: 'deep', title: 'Deep', url: 'https://d.example/', parent: 'inner' });
    remove(prefs, 'f');
    expect(prefs.get().iosBookmarks.map((b) => b.id)).toEqual(['a', 'b']);
  });

  it('moves a bookmark up and down among its neighbours only', () => {
    put(prefs, { id: 'x', title: 'X', url: 'https://x.example/', parent: 'f' });
    move(prefs, 'b', 0);
    expect(mine()).toEqual(['b', 'a', 'f']);
    move(prefs, 'b', 2);
    expect(mine()).toEqual(['a', 'f', 'b']);
    expect(mine('f')).toEqual(['x']);
  });

  it('never offers a folder as its own home', () => {
    put(prefs, { id: 'inner', title: 'Inner', parent: 'f' });
    expect(folders(prefs).map((f) => [f.title, f.depth])).toEqual([['Bookmarks', 0], ['Folder', 1], ['Inner', 2]]);
    expect(folders(prefs, 'f').map((f) => f.title)).toEqual(['Bookmarks']);
  });

  it('reads the bare addresses an earlier version saved', () => {
    prefs.set({ iosBookmarks: ['https://www.example.com/'] as never });
    expect(entries(prefs).at(-1)).toMatchObject({ title: 'example.com', url: 'https://www.example.com/' });
  });
});
