import { describe, it, expect } from 'vitest';
import { icons } from './icons';

describe('icons', () => {
  it('provides an icon for every core app', () => {
    for (const id of [
      'about', 'resume', 'projects', 'contact', 'preview', 'finder',
      'safari', 'terminal', 'sysprefs', 'itunes', 'chess', 'minesweeper', 'doom',
    ]) {
      expect(icons[id as keyof typeof icons]).toBeTruthy();
    }
  });

  it('returns inline data URIs so nothing extra is fetched', () => {
    for (const uri of Object.values(icons)) {
      expect(uri.startsWith('data:image/svg+xml,')).toBe(true);
    }
  });

  it('gives each app a distinct icon', () => {
    const values = Object.values(icons);
    expect(new Set(values).size).toBe(values.length);
  });

  it('percent-encodes the payload so it survives inside an attribute', () => {
    for (const uri of Object.values(icons)) {
      expect(uri).not.toContain('#');
      expect(uri).not.toContain('"');
    }
  });
});
