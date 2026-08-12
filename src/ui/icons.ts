/**
 * Aqua-flavoured app icons.
 *
 * The originals were photorealistic 3D renders and cannot be reproduced faithfully
 * in SVG. These are honest approximations of the house style — glossy rounded rect,
 * top highlight, simple glyph — emitted as data URIs so the Dock costs no extra
 * requests and there are no binary assets in the repo.
 */

interface IconSpec {
  light: string;
  dark: string;
  stroke: string;
  glyph: string;
}

function render(spec: IconSpec): string {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">` +
    `<defs>` +
    `<linearGradient id="b" x1="0" y1="0" x2="0" y2="1">` +
    `<stop offset="0" stop-color="${spec.light}"/><stop offset="1" stop-color="${spec.dark}"/>` +
    `</linearGradient>` +
    `<linearGradient id="g" x1="0" y1="0" x2="0" y2="1">` +
    `<stop offset="0" stop-color="#ffffff" stop-opacity="0.75"/>` +
    `<stop offset="1" stop-color="#ffffff" stop-opacity="0"/>` +
    `</linearGradient>` +
    `</defs>` +
    `<rect x="8" y="8" width="112" height="112" rx="27" fill="url(#b)" stroke="${spec.stroke}" stroke-width="2"/>` +
    `<rect x="17" y="15" width="94" height="46" rx="21" fill="url(#g)"/>` +
    spec.glyph +
    `</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

const W = '#ffffff';

export const icons = {
  about: render({
    light: '#9fc4ea',
    dark: '#3d6ca8',
    stroke: '#2c5183',
    glyph:
      `<circle cx="64" cy="52" r="16" fill="${W}"/>` +
      `<path d="M36 96c0-16 12.5-25 28-25s28 9 28 25z" fill="${W}"/>`,
  }),

  resume: render({
    light: '#f2f2f0',
    dark: '#c2c2be',
    stroke: '#8e8e8a',
    glyph:
      `<path d="M40 30h34l16 16v52a4 4 0 0 1-4 4H40a4 4 0 0 1-4-4V34a4 4 0 0 1 4-4z" fill="${W}" stroke="#9a9a96" stroke-width="2"/>` +
      `<path d="M74 30v16h16" fill="none" stroke="#9a9a96" stroke-width="2"/>` +
      `<g stroke="#5b7fa8" stroke-width="3" stroke-linecap="round">` +
      `<path d="M46 58h34"/><path d="M46 68h34"/><path d="M46 78h22"/></g>`,
  }),

  projects: render({
    light: '#ffd88a',
    dark: '#d79a2c',
    stroke: '#a8741c',
    glyph:
      `<path d="M32 44a4 4 0 0 1 4-4h18l8 9h30a4 4 0 0 1 4 4v39a4 4 0 0 1-4 4H36a4 4 0 0 1-4-4z" fill="${W}" fill-opacity="0.92"/>` +
      `<path d="M32 60h64v32a4 4 0 0 1-4 4H36a4 4 0 0 1-4-4z" fill="#f7e2b4"/>`,
  }),

  contact: render({
    light: '#bfe6b0',
    dark: '#579a3c',
    stroke: '#3f752c',
    glyph:
      `<rect x="32" y="44" width="64" height="42" rx="5" fill="${W}"/>` +
      `<path d="M34 48l30 22 30-22" fill="none" stroke="#579a3c" stroke-width="4" stroke-linejoin="round"/>`,
  }),

  preview: render({
    light: '#f6b9b2',
    dark: '#c2483c',
    stroke: '#963428',
    glyph:
      `<path d="M42 28h30l14 14v58a4 4 0 0 1-4 4H42a4 4 0 0 1-4-4V32a4 4 0 0 1 4-4z" fill="${W}"/>` +
      `<path d="M72 28v14h14" fill="none" stroke="#c2483c" stroke-width="2"/>` +
      `<text x="62" y="84" font-family="Helvetica, Arial, sans-serif" font-size="22" font-weight="bold" fill="#c2483c" text-anchor="middle">PDF</text>`,
  }),

  safari: render({
    light: '#dfe9f4',
    dark: '#7d94ad',
    stroke: '#5b7086',
    glyph:
      `<circle cx="64" cy="64" r="34" fill="${W}" stroke="#5b7086" stroke-width="2"/>` +
      `<circle cx="64" cy="64" r="27" fill="#eaf1f8"/>` +
      `<path d="M84 44L58 58 44 84l26-14z" fill="#d94f45"/>` +
      `<path d="M58 58l12 12-26 14z" fill="#c9ccd1"/>`,
  }),

  terminal: render({
    light: '#6a6a6a',
    dark: '#1e1e1e',
    stroke: '#0d0d0d',
    glyph:
      `<rect x="28" y="34" width="72" height="60" rx="5" fill="#111" stroke="#4a4a4a" stroke-width="2"/>` +
      `<path d="M38 50l12 10-12 10" fill="none" stroke="#8fe08f" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="M56 74h22" stroke="#8fe08f" stroke-width="4" stroke-linecap="round"/>`,
  }),

  sysprefs: render({
    light: '#d8d8d8',
    dark: '#8a8a8a',
    stroke: '#6a6a6a',
    glyph:
      `<circle cx="64" cy="64" r="26" fill="none" stroke="${W}" stroke-width="9"/>` +
      `<g stroke="${W}" stroke-width="8" stroke-linecap="round">` +
      `<path d="M64 26v12"/><path d="M64 90v12"/><path d="M26 64h12"/><path d="M90 64h12"/>` +
      `<path d="M37 37l9 9"/><path d="M82 82l9 9"/><path d="M91 37l-9 9"/><path d="M46 82l-9 9"/></g>`,
  }),

  itunes: render({
    light: '#c9b4ea',
    dark: '#6b4fa8',
    stroke: '#4e3880',
    glyph:
      `<circle cx="64" cy="64" r="32" fill="${W}"/>` +
      `<circle cx="64" cy="64" r="7" fill="#6b4fa8"/>` +
      `<path d="M74 44v26a9 8 0 1 1-5-7V50l-16 4v22a9 8 0 1 1-5-7V48z" fill="#4e3880"/>`,
  }),

  chess: render({
    light: '#e8dcc4',
    dark: '#a07f55',
    stroke: '#6b5539',
    glyph:
      `<g fill="#2c2118">` +
      `<path d="M52 44h24v6l-6 6 4 22h-20l4-22-6-6z"/>` +
      `<rect x="42" y="80" width="44" height="8" rx="3"/></g>` +
      `<circle cx="64" cy="38" r="9" fill="#2c2118"/>`,
  }),

  minesweeper: render({
    light: '#e4e7ec',
    dark: '#9aa1ab',
    stroke: '#71787f',
    glyph:
      `<circle cx="62" cy="70" r="24" fill="#1f2429"/>` +
      `<g stroke="#1f2429" stroke-width="6" stroke-linecap="round">` +
      `<path d="M62 34v10"/><path d="M32 70h-6"/><path d="M98 70h-6"/>` +
      `<path d="M41 49l-5-5"/><path d="M83 49l5-5"/></g>` +
      `<path d="M62 40c8-10 18-8 22-2" fill="none" stroke="#c2483c" stroke-width="5" stroke-linecap="round"/>` +
      `<circle cx="54" cy="62" r="5" fill="#8b939c"/>`,
  }),

  doom: render({
    light: '#c2483c',
    dark: '#7a1c14',
    stroke: '#4d120c',
    glyph:
      `<path d="M40 40c0-8 10-14 24-14s24 6 24 14v26c0 14-11 24-24 30-13-6-24-16-24-30z" fill="#b8352a"/>` +
      `<g fill="#2c0f0b"><path d="M48 52l14 6-14 6z"/><path d="M80 52l-14 6 14 6z"/></g>` +
      `<path d="M50 82c8 6 20 6 28 0" fill="none" stroke="#2c0f0b" stroke-width="5" stroke-linecap="round"/>`,
  }),

  finder: render({
    light: '#cfe3f7',
    dark: '#5a8fc4',
    stroke: '#3d6a99',
    glyph:
      `<path d="M64 26v76H36a4 4 0 0 1-4-4V30a4 4 0 0 1 4-4z" fill="#4a80b8"/>` +
      `<path d="M64 26h28a4 4 0 0 1 4 4v68a4 4 0 0 1-4 4H64z" fill="${W}"/>` +
      `<g fill="#22415f"><circle cx="50" cy="56" r="4"/><circle cx="78" cy="56" r="4"/></g>` +
      `<path d="M48 76c8 8 24 8 32 0" fill="none" stroke="#22415f" stroke-width="4" stroke-linecap="round"/>`,
  }),
} as const;

export type IconId = keyof typeof icons;
