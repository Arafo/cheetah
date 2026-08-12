import { describe, it, expect, beforeEach } from 'vitest';
import { createPrefs, DEFAULT_PREFS } from './prefs';

beforeEach(() => localStorage.clear());

describe('createPrefs', () => {
  it('starts from defaults when storage is empty', () => {
    expect(createPrefs().get()).toEqual(DEFAULT_PREFS);
  });

  it('persists a change across instances', () => {
    createPrefs().set({ appearance: 'graphite' });
    expect(createPrefs().get().appearance).toBe('graphite');
  });

  it('merges partial updates instead of replacing', () => {
    const p = createPrefs();
    p.set({ appearance: 'graphite' });
    p.set({ dockPosition: 'left' });
    expect(p.get()).toMatchObject({ appearance: 'graphite', dockPosition: 'left' });
  });

  it('notifies subscribers on change', () => {
    const p = createPrefs();
    let seen = 0;
    p.subscribe(() => seen++);
    p.set({ appearance: 'graphite' });
    expect(seen).toBe(1);
  });

  it('stops notifying after unsubscribe', () => {
    const p = createPrefs();
    let seen = 0;
    const off = p.subscribe(() => seen++);
    off();
    p.set({ appearance: 'graphite' });
    expect(seen).toBe(0);
  });

  it('falls back to defaults when stored JSON is corrupt', () => {
    localStorage.setItem('aqua.prefs', '{not json');
    expect(createPrefs().get()).toEqual(DEFAULT_PREFS);
  });

  it('drops unknown keys from stored data', () => {
    localStorage.setItem('aqua.prefs', JSON.stringify({ appearance: 'graphite', bogus: 1 }));
    expect(createPrefs().get()).not.toHaveProperty('bogus');
  });
});
