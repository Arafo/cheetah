/**
 * Aqua-style application icons.
 *
 * Apple's originals are copyrighted artwork and are not reproduced here. These are
 * hand-drawn homages in the house style, and they follow the rule that actually makes
 * Aqua icons read as Aqua: an icon is an *object*, not a glyph on a rounded rect.
 * Finder is a face, Terminal is a screen, Safari is a compass.
 *
 * Shared treatment across all of them: a saturated vertical gradient, a specular
 * highlight across the upper third, reflected light along the bottom edge, and a soft
 * contact shadow. Emitted as data URIs so the Dock costs no extra requests.
 */

const NS = 'http://www.w3.org/2000/svg';

/** Gloss, shadow and reflected-light defs shared by every icon. */
const DEFS =
  `<defs>` +
  `<linearGradient id="gloss" x1="0" y1="0" x2="0" y2="1">` +
  `<stop offset="0" stop-color="#fff" stop-opacity=".85"/>` +
  `<stop offset="0.55" stop-color="#fff" stop-opacity=".18"/>` +
  `<stop offset="1" stop-color="#fff" stop-opacity="0"/>` +
  `</linearGradient>` +
  `<radialGradient id="bounce" cx="0.5" cy="1" r="0.6">` +
  `<stop offset="0" stop-color="#fff" stop-opacity=".45"/>` +
  `<stop offset="1" stop-color="#fff" stop-opacity="0"/>` +
  `</radialGradient>` +
  `<filter id="drop" x="-25%" y="-25%" width="150%" height="150%">` +
  `<feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#000" flood-opacity=".38"/>` +
  `</filter>` +
  `</defs>`;

function svg(body: string): string {
  const doc =
    `<svg xmlns="${NS}" viewBox="0 0 128 128">${DEFS}<g filter="url(#drop)">${body}</g></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(doc)}`;
}

/** Vertical two-stop gradient, declared inline so each icon owns its own ramp. */
const ramp = (id: string, top: string, bottom: string) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">` +
  `<stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient>`;

export const icons = {
  /** Finder: the two-tone face. Split square, dark left, light right, eyes and a smile. */
  finder: svg(
    `<defs>${ramp('fl', '#5b93cc', '#2f6ba5')}${ramp('fr', '#ffffff', '#d5e2ee')}</defs>` +
      `<path d="M22 30a10 10 0 0 1 10-10h32v88H32a10 10 0 0 1-10-10z" fill="url(#fl)"/>` +
      `<path d="M64 20h32a10 10 0 0 1 10 10v68a10 10 0 0 1-10 10H64z" fill="url(#fr)"/>` +
      `<g fill="#12283d"><ellipse cx="48" cy="56" rx="4.5" ry="6"/><ellipse cx="80" cy="56" rx="4.5" ry="6"/></g>` +
      `<path d="M44 78c10 10 30 10 40 0" fill="none" stroke="#12283d" stroke-width="4.5" stroke-linecap="round"/>` +
      `<path d="M22 30a10 10 0 0 1 10-10h64a10 10 0 0 1 10 10v26H22z" fill="url(#gloss)"/>`,
  ),

  /** About: a single-user card. */
  about: svg(
    `<defs>${ramp('ab', '#a8c8ea', '#3f6fa8')}</defs>` +
      `<rect x="18" y="26" width="92" height="76" rx="9" fill="url(#ab)" stroke="#2b527d" stroke-width="2"/>` +
      `<circle cx="47" cy="56" r="13" fill="#fff"/>` +
      `<path d="M27 88c0-12 9-19 20-19s20 7 20 19z" fill="#fff"/>` +
      `<g fill="#fff" opacity=".92"><rect x="74" y="50" width="26" height="5" rx="2.5"/>` +
      `<rect x="74" y="62" width="26" height="5" rx="2.5"/><rect x="74" y="74" width="18" height="5" rx="2.5"/></g>` +
      `<path d="M18 35a9 9 0 0 1 9-9h74a9 9 0 0 1 9 9v22H18z" fill="url(#gloss)"/>`,
  ),

  /** Résumé: a sheet of paper with a folded corner. */
  resume: svg(
    `<defs>${ramp('pg', '#ffffff', '#dfe3e8')}</defs>` +
      `<path d="M30 16h48l22 22v74a6 6 0 0 1-6 6H30a6 6 0 0 1-6-6V22a6 6 0 0 1 6-6z" fill="url(#pg)" stroke="#9aa2ab" stroke-width="2"/>` +
      `<path d="M78 16v22h22z" fill="#c3cad1" stroke="#9aa2ab" stroke-width="2"/>` +
      `<g stroke="#4a7ab0" stroke-width="4" stroke-linecap="round">` +
      `<path d="M38 56h44"/><path d="M38 70h44"/><path d="M38 84h44"/><path d="M38 98h26"/></g>` +
      `<path d="M30 16h48l22 22v14H24V22a6 6 0 0 1 6-6z" fill="url(#gloss)"/>`,
  ),

  /** Projects: the Aqua folder — a lipped front panel over a back tab. */
  projects: svg(
    `<defs>${ramp('fb', '#a9d3f0', '#5c9ccb')}${ramp('ff', '#cfe8fb', '#79b4dd')}</defs>` +
      `<path d="M14 40a7 7 0 0 1 7-7h29l10 11h47a7 7 0 0 1 7 7v9H14z" fill="url(#fb)" stroke="#3f7ba8" stroke-width="2"/>` +
      `<path d="M14 50h100v46a7 7 0 0 1-7 7H21a7 7 0 0 1-7-7z" fill="url(#ff)" stroke="#3f7ba8" stroke-width="2"/>` +
      `<path d="M14 50h100v20H14z" fill="url(#gloss)"/>` +
      `<path d="M18 96h92" stroke="url(#bounce)" stroke-width="8"/>`,
  ),

  /** Contact: a postage stamp, in the spirit of Mail 1.0. */
  contact: svg(
    `<defs>${ramp('st', '#bfe6b0', '#4e9236')}</defs>` +
      `<rect x="18" y="28" width="92" height="72" rx="7" fill="url(#st)" stroke="#376b25" stroke-width="2"/>` +
      `<path d="M22 36l42 32 42-32" fill="none" stroke="#fff" stroke-width="6" stroke-linejoin="round"/>` +
      `<path d="M22 94l30-26M106 94L76 68" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".85"/>` +
      `<path d="M18 35a7 7 0 0 1 7-7h78a7 7 0 0 1 7 7v22H18z" fill="url(#gloss)"/>`,
  ),

  /** Preview: a photo with a PDF badge. */
  preview: svg(
    `<defs>${ramp('pv', '#ffffff', '#dfe3e8')}${ramp('sky', '#9ed2f5', '#4f9ad6')}</defs>` +
      `<rect x="16" y="24" width="96" height="80" rx="7" fill="url(#pv)" stroke="#9aa2ab" stroke-width="2"/>` +
      `<rect x="24" y="32" width="80" height="52" rx="3" fill="url(#sky)"/>` +
      `<circle cx="44" cy="48" r="7" fill="#ffe89a"/>` +
      `<path d="M24 84l24-26 16 16 12-11 28 21z" fill="#4f8a4a"/>` +
      `<rect x="62" y="76" width="50" height="28" rx="5" fill="#c2483c" stroke="#8f2f26" stroke-width="2"/>` +
      `<text x="87" y="96" font-family="Helvetica,Arial,sans-serif" font-size="16" font-weight="bold" fill="#fff" text-anchor="middle">PDF</text>` +
      `<rect x="16" y="24" width="96" height="30" rx="7" fill="url(#gloss)"/>`,
  ),

  /** Safari: the compass. */
  safari: svg(
    `<defs>${ramp('rim', '#f2f6fa', '#8fa6bc')}${ramp('dial', '#e8f2fb', '#b9d3e8')}</defs>` +
      `<circle cx="64" cy="64" r="50" fill="url(#rim)" stroke="#5d7488" stroke-width="3"/>` +
      `<circle cx="64" cy="64" r="40" fill="url(#dial)" stroke="#8fa6bc" stroke-width="2"/>` +
      `<path d="M92 36L58 58 36 92l34-22z" fill="#d94f45"/>` +
      `<path d="M58 58l12 12-34 22z" fill="#c8ccd1"/>` +
      `<circle cx="64" cy="64" r="4" fill="#5d7488"/>` +
      `<path d="M64 14a50 50 0 0 1 50 50H14A50 50 0 0 1 64 14z" fill="url(#gloss)"/>`,
  ),

  /** Terminal: a CRT showing a prompt. 10.0's Terminal was white-on-black here. */
  terminal: svg(
    `<defs>${ramp('bez', '#d8dade', '#8d9196')}</defs>` +
      `<rect x="14" y="22" width="100" height="84" rx="9" fill="url(#bez)" stroke="#6c7075" stroke-width="2"/>` +
      `<rect x="24" y="32" width="80" height="58" rx="3" fill="#0d0d0d"/>` +
      `<path d="M34 46l12 9-12 9" fill="none" stroke="#e8e8e8" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="M52 68h20" stroke="#e8e8e8" stroke-width="4" stroke-linecap="round"/>` +
      `<rect x="14" y="22" width="100" height="30" rx="9" fill="url(#gloss)"/>` +
      `<path d="M24 98h80" stroke="url(#bounce)" stroke-width="7"/>`,
  ),

  /** System Preferences: a dial panel under a light. */
  sysprefs: svg(
    `<defs>${ramp('sp', '#e6e8eb', '#9ba0a6')}</defs>` +
      `<rect x="16" y="24" width="96" height="80" rx="10" fill="url(#sp)" stroke="#71767c" stroke-width="2"/>` +
      `<circle cx="64" cy="66" r="24" fill="none" stroke="#5d6167" stroke-width="8"/>` +
      `<g stroke="#5d6167" stroke-width="7" stroke-linecap="round">` +
      `<path d="M64 34v10"/><path d="M64 88v10"/><path d="M32 66h10"/><path d="M86 66h10"/>` +
      `<path d="M43 45l7 7"/><path d="M78 82l7 7"/><path d="M85 45l-7 7"/><path d="M50 82l-7 7"/></g>` +
      `<circle cx="64" cy="66" r="7" fill="#5d6167"/>` +
      `<rect x="16" y="24" width="96" height="30" rx="10" fill="url(#gloss)"/>`,
  ),

  /** iTunes: a disc with a note. */
  itunes: svg(
    `<defs>${ramp('cd', '#cbb5ee', '#6f4fae')}</defs>` +
      `<circle cx="64" cy="64" r="50" fill="url(#cd)" stroke="#4c3382" stroke-width="2"/>` +
      `<circle cx="64" cy="64" r="34" fill="#f6f3fc"/>` +
      `<path d="M78 40v30a10 9 0 1 1-6-8V50l-18 5v25a10 9 0 1 1-6-8V45z" fill="#4c3382"/>` +
      `<circle cx="64" cy="64" r="7" fill="#cbb5ee" stroke="#4c3382" stroke-width="2"/>` +
      `<path d="M64 14a50 50 0 0 1 50 50H14A50 50 0 0 1 64 14z" fill="url(#gloss)"/>`,
  ),

  /** Chess: a knight on a base. */
  chess: svg(
    `<defs>${ramp('bd', '#f0e2c6', '#b9925f')}</defs>` +
      `<rect x="16" y="24" width="96" height="80" rx="8" fill="url(#bd)" stroke="#7d6238" stroke-width="2"/>` +
      `<g fill="#3a2a17">` +
      `<path d="M56 40c-12 6-20 18-20 32h12c0-8 4-14 10-18l-4 10 10-4-2 10h22V62c0-12-8-20-18-22z"/>` +
      `<rect x="38" y="76" width="46" height="8" rx="3"/><rect x="32" y="86" width="58" height="9" rx="4"/></g>` +
      `<rect x="16" y="24" width="96" height="30" rx="8" fill="url(#gloss)"/>`,
  ),

  /** Minesweeper: the bomb. */
  minesweeper: svg(
    `<defs>${ramp('mn', '#8e959d', '#4a5158')}</defs>` +
      `<rect x="14" y="22" width="100" height="84" rx="9" fill="url(#mn)" stroke="#3a4046" stroke-width="2"/>` +
      `<circle cx="60" cy="72" r="24" fill="#15191d"/>` +
      `<g stroke="#15191d" stroke-width="7" stroke-linecap="round">` +
      `<path d="M60 34v10"/><path d="M28 72h-6"/><path d="M98 72h-6"/><path d="M38 50l-6-6"/><path d="M82 50l6-6"/></g>` +
      `<path d="M60 40c8-11 20-9 25-2" fill="none" stroke="#d94f45" stroke-width="6" stroke-linecap="round"/>` +
      `<circle cx="52" cy="64" r="6" fill="#6d747b"/>` +
      `<rect x="14" y="22" width="100" height="30" rx="9" fill="url(#gloss)"/>`,
  ),

  /** Doom. */
  doom: svg(
    `<defs>${ramp('dm', '#d5584a', '#7a1c14')}</defs>` +
      `<rect x="14" y="22" width="100" height="84" rx="10" fill="url(#dm)" stroke="#521009" stroke-width="2"/>` +
      `<path d="M40 44c0-9 11-16 24-16s24 7 24 16v24c0 15-11 26-24 33-13-7-24-18-24-33z" fill="#f0d9a8"/>` +
      `<g fill="#3a1008"><path d="M50 58l13 6-13 6z"/><path d="M78 58l-13 6 13 6z"/></g>` +
      `<path d="M52 84c8 6 16 6 24 0" fill="none" stroke="#3a1008" stroke-width="5" stroke-linecap="round"/>` +
      `<rect x="14" y="22" width="100" height="30" rx="10" fill="url(#gloss)"/>`,
  ),
} as const;

export type IconId = keyof typeof icons;
