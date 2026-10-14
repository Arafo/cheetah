import { describe, it, expect } from 'vitest';
import { coreApps } from '../apps/manifests';
import {
  iosIcons, icons, drawnFinder, drawnSysprefs, drawnItunes, drawnFolder, drawnResume,
  drawnContact, drawnPreview, drawnSafari, drawnTerminal, drawnPalabro, drawnLapTimes, drawnDoom,
} from './icons';

/** Icons are either an inline drawn SVG or a path to an Apple asset (see NOTICE.md). */
const drawn = Object.entries(icons).filter(([, uri]) => uri.startsWith('data:'));
const assets = Object.entries(icons).filter(([, uri]) => !uri.startsWith('data:'));

const source = (uri: string) => decodeURIComponent(uri.replace('data:image/svg+xml,', ''));

describe('icons', () => {
  it('provides an icon for every core app', () => {
    for (const id of [
      'resume', 'projects', 'contact', 'preview', 'finder',
      'safari', 'terminal', 'sysprefs', 'itunes', 'palabro', 'laptimes', 'doom',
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
      palabro: drawnPalabro,
      laptimes: drawnLapTimes,
      doom: drawnDoom,
    };

    for (const [id] of assets) {
      const fallback = fallbacks[id];
      expect(fallback, `${id} ships a bitmap with no drawn counterpart`).toBeDefined();
      expect(fallback!.startsWith('data:image/svg+xml,')).toBe(true);
    }
    // And nothing listed here has quietly stopped being a bitmap.
    expect(Object.keys(fallbacks).sort()).toEqual(assets.map(([id]) => id).sort());
  });

  it('ships every desktop icon as real artwork', () => {
    // Nothing is drawn any more: every app on the desktop now has either Apple's
    // own icon or the app's own mark. The drawn set is kept as the fallback the
    // test above checks, not as anything the site loads.
    expect(drawn).toEqual([]);
  });

  it('draws only well-formed colour values', () => {
    // A mistyped hex renders as a silently missing fill rather than an error.
    const everyDrawn = Object.entries({
      drawnFinder, drawnSysprefs, drawnItunes, drawnFolder, drawnResume, drawnContact,
      drawnPreview, drawnSafari, drawnTerminal, drawnPalabro, drawnLapTimes, drawnDoom,
    });
    for (const [id, uri] of everyDrawn) {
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
    for (const [id, uri] of Object.entries({
      drawnFinder, drawnSysprefs, drawnItunes, drawnFolder, drawnResume, drawnContact,
      drawnPreview, drawnSafari, drawnTerminal, drawnPalabro, drawnLapTimes, drawnDoom,
    })) {
      const doc = new DOMParser().parseFromString(source(uri), 'image/svg+xml');
      expect(doc.querySelector('parsererror'), `${id} is not valid SVG`).toBeNull();
    }
  });

  it('percent-encodes drawn payloads so they survive inside an attribute', () => {
    for (const uri of [drawnFinder, drawnSysprefs, drawnItunes, drawnFolder, drawnResume,
      drawnContact, drawnPreview, drawnSafari, drawnTerminal, drawnPalabro, drawnLapTimes, drawnDoom]) {
      expect(uri).not.toContain('"');
    }
  });
});

describe('iosIcons', () => {
  const iosDrawn = Object.entries(iosIcons).filter(([, u]) => u.startsWith('data:'));

  it('covers every app the Springboard can show', () => {
    // A missing plate is not fatal - the shell falls back to the desktop icon -
    // but an Aqua icon among the plates is exactly the thing this set exists to
    // stop, so it should fail here rather than be noticed in a screenshot.
    for (const m of coreApps.filter((a) => a.shells.includes('iphoneos'))) {
      expect(iosIcons[m.id], `${m.id} has no Springboard icon`).toBeTruthy();
      expect(m.iconIOS).toBe(iosIcons[m.id]);
    }
  });

  it('gives each app a distinct plate', () => {
    const v = Object.values(iosIcons);
    expect(new Set(v).size).toBe(v.length);
  });

  it('resolves bitmap plates to a path under icons/', () => {
    for (const [id, uri] of Object.entries(iosIcons)) {
      if (uri.startsWith('data:')) continue;
      // The carved iPhone OS icons live in icons/ipod/; Palabro and Lap Times reuse
      // their own app icons, which are already rounded squares and need no plate.
      expect(uri, id).toMatch(/^icons\/(ipod\/)?[a-z0-9-]+\.png$/);
    }
  });

  it('draws only well-formed colours and valid XML', () => {
    for (const [id, uri] of iosDrawn) {
      const src = source(uri);
      for (const m of src.matchAll(/(?:fill|stroke|stop-color)="(#[^"]*)"/g)) {
        expect(m[1], `${id} has a malformed colour ${m[1]}`).toMatch(
          /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i,
        );
      }
      const doc = new DOMParser().parseFromString(src, 'image/svg+xml');
      expect(doc.querySelector('parsererror'), `${id} is not valid SVG`).toBeNull();
    }
  });

  it('draws plates on the 57px grid, not the 128px desktop one', () => {
    for (const [id, uri] of iosDrawn) {
      expect(source(uri), id).toContain('viewBox="0 0 57 57"');
    }
  });
});
