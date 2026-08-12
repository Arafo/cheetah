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

  it('contains only well-formed colour values', () => {
    // A mistyped hex renders as a silently missing fill rather than an error,
    // so it is worth asserting rather than eyeballing.
    for (const [id, uri] of Object.entries(icons)) {
      const svg = decodeURIComponent(uri.replace('data:image/svg+xml,', ''));
      // Only colour-bearing attributes — `url(#gradientId)` references are not colours.
      const colours = [...svg.matchAll(/(?:fill|stroke|stop-color|flood-color)="(#[^"]*)"/g)]
        .map((m) => m[1]!);
      for (const colour of colours) {
        expect(colour, `${id} has a malformed colour ${colour}`).toMatch(
          /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i,
        );
      }
    }
  });

  it('parses as valid XML', () => {
    for (const [id, uri] of Object.entries(icons)) {
      const svg = decodeURIComponent(uri.replace('data:image/svg+xml,', ''));
      const doc = new DOMParser().parseFromString(svg, 'image/svg+xml');
      expect(doc.querySelector('parsererror'), `${id} is not valid SVG`).toBeNull();
    }
  });

  it('percent-encodes the payload so it survives inside an attribute', () => {
    for (const uri of Object.values(icons)) {
      expect(uri).not.toContain('#');
      expect(uri).not.toContain('"');
    }
  });
});
