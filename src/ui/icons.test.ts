import { describe, it, expect } from 'vitest';
import {
  icons, drawnFinder, drawnSysprefs, drawnItunes, drawnFolder, drawnResume,
  drawnContact, drawnPreview, drawnSafari, drawnTerminal, drawnMinesweeper,
  drawnChess,
} from './icons';

/** Icons are either an inline drawn SVG or a path to an Apple asset (see NOTICE.md). */
const drawn = Object.entries(icons).filter(([, uri]) => uri.startsWith('data:'));
const assets = Object.entries(icons).filter(([, uri]) => !uri.startsWith('data:'));

const source = (uri: string) => decodeURIComponent(uri.replace('data:image/svg+xml,', ''));

describe('icons', () => {
  it('provides an icon for every core app', () => {
    for (const id of [
      'about', 'resume', 'projects', 'contact', 'preview', 'finder',
      'safari', 'terminal', 'sysprefs', 'itunes', 'chess', 'minesweeper', 'doom',
    ]) {
      expect(icons[id as keyof typeof icons]).toBeTruthy();
    }
  });

  it('gives each app a distinct icon', () => {
    const values = Object.values(icons);
    expect(new Set(values).size).toBe(values.length);
  });

  it('resolves Apple assets to a path under icons/', () => {
    for (const [id, uri] of assets) {
      expect(uri, `${id}`).toMatch(/^icons\/[a-z0-9-]+\.png$/);
    }
  });

  it('keeps a drawn fallback for every bitmap asset', () => {
    // So the artwork can be dropped without leaving a hole. See NOTICE.md.
    // Keyed by icon id rather than listed loosely, so adding a bitmap without a
    // counterpart fails here instead of silently leaving a hole to find later.
    const fallbacks: Record<string, string> = {
      finder: drawnFinder,
      sysprefs: drawnSysprefs,
      itunes: drawnItunes,
      projects: drawnFolder,
      resume: drawnResume,
      contact: drawnContact,
      preview: drawnPreview,
      safari: drawnSafari,
      terminal: drawnTerminal,
      minesweeper: drawnMinesweeper,
      chess: drawnChess,
    };

    for (const [id] of assets) {
      const fallback = fallbacks[id];
      expect(fallback, `${id} ships a bitmap with no drawn counterpart`).toBeDefined();
      expect(fallback!.startsWith('data:image/svg+xml,')).toBe(true);
    }
    // And nothing listed here has quietly stopped being a bitmap.
    expect(Object.keys(fallbacks).sort()).toEqual(assets.map(([id]) => id).sort());
  });

  it('inlines every drawn icon so nothing extra is fetched', () => {
    // These two have no counterpart on the install media, so the drawn art ships.
    expect(drawn.map(([id]) => id).sort()).toEqual(['about', 'doom']);
    for (const [, uri] of drawn) {
      expect(uri.startsWith('data:image/svg+xml,')).toBe(true);
    }
  });

  it('draws only well-formed colour values', () => {
    // A mistyped hex renders as a silently missing fill rather than an error.
    for (const [id, uri] of [...drawn, ['drawnFinder', drawnFinder] as const]) {
      const colours = [...source(uri).matchAll(/(?:fill|stroke|stop-color|flood-color)="(#[^"]*)"/g)]
        .map((m) => m[1]!);
      for (const colour of colours) {
        expect(colour, `${id} has a malformed colour ${colour}`).toMatch(
          /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i,
        );
      }
    }
  });

  it('parses every drawn icon as valid XML', () => {
    for (const [id, uri] of drawn) {
      const doc = new DOMParser().parseFromString(source(uri), 'image/svg+xml');
      expect(doc.querySelector('parsererror'), `${id} is not valid SVG`).toBeNull();
    }
  });

  it('percent-encodes drawn payloads so they survive inside an attribute', () => {
    for (const [, uri] of drawn) {
      expect(uri).not.toContain('"');
    }
  });
});
