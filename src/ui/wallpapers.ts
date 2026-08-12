/**
 * Desktop backgrounds.
 *
 * The bitmaps are the wallpapers Mac OS X 10.0 actually shipped with, retrieved at the
 * repository owner's direction — provenance and licensing in public/wallpapers/NOTICE.md.
 * Only the selected one is ever fetched, since a background-image that is never applied
 * is never requested.
 *
 * The CSS gradients are kept as originals: they cost nothing, need no network, and are
 * what the picker falls back to if the bitmaps are removed.
 */

export interface Wallpaper {
  id: string;
  name: string;
  /** A full CSS background-image value. */
  css: string;
  /** True for hand-written gradients rather than shipped artwork. */
  drawn?: boolean;
}

const photo = (file: string) => `url("wallpapers/${file}")`;

export const WALLPAPERS: Wallpaper[] = [
  { id: 'aqua-blue', name: 'Aqua Blue', css: photo('aqua-blue.jpg') },
  { id: 'aqua-graphite', name: 'Aqua Graphite', css: photo('aqua-graphite.jpg') },
  { id: 'flow', name: 'Flow', css: photo('flow.jpg') },
  { id: 'water', name: 'Water', css: photo('water.jpg') },

  {
    id: 'drawn-blue',
    name: 'Blue (drawn)',
    drawn: true,
    css: [
      'radial-gradient(ellipse 140% 110% at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,.35) 100%)',
      'radial-gradient(ellipse 95% 80% at 50% 40%, #6fa5d8 0%, #3d6fa8 45%, #24487a 72%, #16305a 100%)',
      'radial-gradient(ellipse 70% 55% at 50% 42%, rgba(255,255,255,.30) 0%, rgba(255,255,255,0) 62%)',
    ].join(','),
  },
  {
    id: 'drawn-graphite',
    name: 'Graphite (drawn)',
    drawn: true,
    css: [
      'radial-gradient(ellipse 140% 110% at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,.35) 100%)',
      'radial-gradient(ellipse 95% 80% at 50% 40%, #9aa0a6 0%, #6e747a 45%, #474c52 72%, #2e3237 100%)',
      'radial-gradient(ellipse 70% 55% at 50% 42%, rgba(255,255,255,.26) 0%, rgba(255,255,255,0) 62%)',
    ].join(','),
  },
];

const BY_ID = new Map(WALLPAPERS.map((w) => [w.id, w]));

export function wallpaperCss(id: string): string {
  return (BY_ID.get(id) ?? WALLPAPERS[0]!).css;
}
