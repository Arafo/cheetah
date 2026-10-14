import { describe, it, expect } from 'vitest';
import { createRegistry } from './registry';
import type { AppManifest, WindowedAppManifest } from './types';

const app = (id: string, over: Partial<WindowedAppManifest> = {}): AppManifest => ({
  id,
  name: id,
  icon: `${id}.png`,
  defaultSize: { w: 400, h: 300 },
  minSize: { w: 200, h: 120 },
  resizable: true,
  shells: ['aqua', 'iphoneos'],
  inDock: true,
  load: async () => ({ mount: () => ({ unmount() {} }) }),
  ...over,
});

describe('createRegistry', () => {
  it('returns a registered app by id', () => {
    const r = createRegistry([app('resume')]);
    expect(r.get('resume')?.name).toBe('resume');
  });

  it('returns undefined for an unknown id', () => {
    expect(createRegistry([]).get('nope')).toBeUndefined();
  });

  it('rejects duplicate ids', () => {
    expect(() => createRegistry([app('a'), app('a')])).toThrow(/duplicate/i);
  });

  it('filters apps by shell', () => {
    const r = createRegistry([app('terminal', { shells: ['aqua'] }), app('resume')]);
    expect(r.forShell('iphoneos').map((a) => a.id)).toEqual(['resume']);
  });

  it('lists only dock apps in dock order', () => {
    const r = createRegistry([app('a'), app('b', { inDock: false }), app('c')]);
    expect(r.dockApps('aqua').map((x) => x.id)).toEqual(['a', 'c']);
  });

  it('excludes apps from the dock of a shell they do not support', () => {
    const r = createRegistry([app('terminal', { shells: ['aqua'] })]);
    expect(r.dockApps('iphoneos')).toEqual([]);
  });
});
