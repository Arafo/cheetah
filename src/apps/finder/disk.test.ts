import { describe, it, expect } from 'vitest';
import { PLACES, placeAt } from './disk';

describe('placeAt', () => {
  const names = (path: string) => placeAt(path)?.map((i) => i.name);

  it('finds a folder from the top of the disk', () => {
    expect(names('/Applications')).toEqual(["rafa's Computer", 'Macintosh HD', 'Applications']);
  });

  it('knows ~ and forgives case and a trailing slash', () => {
    expect(names('~/documents/')).toEqual(names('/Users/rafa/Documents'));
  });

  it('is the disk itself for /', () => {
    expect(names('/')!.at(-1)).toBe('Macintosh HD');
  });

  it('refuses what is not a folder', () => {
    expect(placeAt('/Nowhere')).toBeNull();
    expect(placeAt('/Applications/Terminal')).toBeNull();
  });
});

describe('PLACES', () => {
  it('leads down from one folder to the next', () => {
    for (const path of Object.values(PLACES)) {
      path.slice(1).forEach((item, i) => expect(path[i]!.children).toContain(item));
    }
  });
});
