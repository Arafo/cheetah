/**
 * Desktop backgrounds.
 *
 * Apple's shipped wallpapers are copyrighted images and are not reproduced. These
 * are CSS recreations of the era's look — the layered blue glow that Cheetah booted
 * into, plus the graphite variant and a couple of period-plausible alternatives.
 *
 * Built from stacked radial gradients rather than bitmaps: no assets to download,
 * sharp at any resolution, and the whole set costs nothing.
 */

export interface Wallpaper {
  id: string;
  name: string;
  css: string;
}

export const WALLPAPERS: Wallpaper[] = [
  {
    id: 'aqua-blue',
    name: 'Aqua Blue',
    css: [
      // Bright core, cooled towards the edges, with a darkened vignette at the corners.
      'radial-gradient(ellipse 70% 55% at 50% 42%, rgba(255,255,255,.30) 0%, rgba(255,255,255,0) 62%)',
      'radial-gradient(ellipse 95% 80% at 50% 40%, #6fa5d8 0%, #3d6fa8 45%, #24487a 72%, #16305a 100%)',
      'radial-gradient(ellipse 140% 110% at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,.35) 100%)',
    ].reverse().join(','),
  },
  {
    id: 'aqua-graphite',
    name: 'Graphite',
    css: [
      'radial-gradient(ellipse 70% 55% at 50% 42%, rgba(255,255,255,.26) 0%, rgba(255,255,255,0) 62%)',
      'radial-gradient(ellipse 95% 80% at 50% 40%, #9aa0a6 0%, #6e747a 45%, #474c52 72%, #2e3237 100%)',
      'radial-gradient(ellipse 140% 110% at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,.35) 100%)',
    ].reverse().join(','),
  },
  {
    id: 'blue-horizon',
    name: 'Blue Horizon',
    css: [
      'radial-gradient(ellipse 120% 60% at 50% 78%, rgba(255,255,255,.34) 0%, rgba(255,255,255,0) 55%)',
      'linear-gradient(180deg, #123a6b 0%, #2a6ba8 46%, #58a3d4 74%, #9fd0ea 100%)',
    ].reverse().join(','),
  },
  {
    id: 'jaguar-teal',
    name: 'Deep Teal',
    css: [
      'radial-gradient(ellipse 80% 60% at 50% 38%, rgba(255,255,255,.24) 0%, rgba(255,255,255,0) 60%)',
      'radial-gradient(ellipse 95% 85% at 50% 42%, #2f8f8a 0%, #1d6360 45%, #123f3f 76%, #0b2a2b 100%)',
    ].reverse().join(','),
  },
];

const BY_ID = new Map(WALLPAPERS.map((w) => [w.id, w]));

export function wallpaperCss(id: string): string {
  return (BY_ID.get(id) ?? WALLPAPERS[0]!).css;
}
