/**
 * Application icons.
 *
 * Most are bitmaps. The majority now come straight out of the repository owner's own
 * Mac OS X 10.0 install media, so they are Apple's shipping artwork rather than a
 * recreation of it; a few still come from third-party sources where the media could
 * not supply a usable file. See `public/icons/NOTICE.md` for provenance, licensing
 * and how to remove them. Every bitmap keeps a hand-drawn `drawn*` counterpart below,
 * so they can be dropped at any time without leaving a hole.
 *
 * The drawn icons follow the rule that makes Aqua icons read as Aqua: an icon is an
 * *object*, not a glyph on a rounded rect. They share a treatment — saturated
 * vertical gradient, specular highlight over the upper third, reflected light along
 * the bottom edge, soft contact shadow.
 */

const NS = 'http://www.w3.org/2000/svg';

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
  const doc = `<svg xmlns="${NS}" viewBox="0 0 128 128">${DEFS}<g filter="url(#drop)">${body}</g></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(doc)}`;
}

const ramp = (id: string, top: string, bottom: string) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">` +
  `<stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient>`;

/** The ruled sheets showing through a 10.0 folder's translucent front panel. */
const FOLDER_RULES = Array.from({ length: 7 }, (_, i) =>
  `<rect x="26" y="${58 + i * 7}" width="76" height="3" rx="1.5" fill="#ffffff" opacity=".55"/>`,
).join('');

/* Bitmap assets, served from public/icons. See NOTICE.md. */
const ASSET = {
  finder: 'icons/finder.png',
  sysprefs: 'icons/sysprefs.png',
  itunes: 'icons/itunes.png',
  folder: 'icons/folder.png',
  terminal: 'icons/terminal.png',
  preview: 'icons/preview.png',
  document: 'icons/document.png',
  pdf: 'icons/pdf.png',
  contact: 'icons/contact.png',
  safari: 'icons/safari.png',
  minesweeper: 'icons/minesweeper.png',
  chess: 'icons/chess.png',
  palabro: 'icons/palabro.png',
  doom: 'icons/doom.png',
} as const;

/* ------------------------------------------------------------------ drawn set */

export const drawnFinder = svg(
  `<defs>${ramp('fl', '#5b93cc', '#2f6ba5')}${ramp('fr', '#ffffff', '#d5e2ee')}</defs>` +
    `<path d="M22 30a10 10 0 0 1 10-10h32v88H32a10 10 0 0 1-10-10z" fill="url(#fl)"/>` +
    `<path d="M64 20h32a10 10 0 0 1 10 10v68a10 10 0 0 1-10 10H64z" fill="url(#fr)"/>` +
    `<g fill="#12283d"><ellipse cx="48" cy="56" rx="4.5" ry="6"/><ellipse cx="80" cy="56" rx="4.5" ry="6"/></g>` +
    `<path d="M44 78c10 10 30 10 40 0" fill="none" stroke="#12283d" stroke-width="4.5" stroke-linecap="round"/>` +
    `<path d="M22 30a10 10 0 0 1 10-10h64a10 10 0 0 1 10 10v26H22z" fill="url(#gloss)"/>`,
);

export const drawnSysprefs = svg(
  `<defs>${ramp('sp', '#e6e8eb', '#9ba0a6')}</defs>` +
    `<rect x="16" y="24" width="96" height="80" rx="10" fill="url(#sp)" stroke="#71767c" stroke-width="2"/>` +
    `<circle cx="64" cy="66" r="24" fill="none" stroke="#5d6167" stroke-width="8"/>` +
    `<g stroke="#5d6167" stroke-width="7" stroke-linecap="round">` +
    `<path d="M64 34v10"/><path d="M64 88v10"/><path d="M32 66h10"/><path d="M86 66h10"/>` +
    `<path d="M43 45l7 7"/><path d="M78 82l7 7"/><path d="M85 45l-7 7"/><path d="M50 82l-7 7"/></g>` +
    `<circle cx="64" cy="66" r="7" fill="#5d6167"/>` +
    `<rect x="16" y="24" width="96" height="30" rx="10" fill="url(#gloss)"/>`,
);

export const drawnItunes = svg(
  `<defs>${ramp('cd', '#cbb5ee', '#6f4fae')}</defs>` +
    `<circle cx="64" cy="64" r="50" fill="url(#cd)" stroke="#4c3382" stroke-width="2"/>` +
    `<circle cx="64" cy="64" r="34" fill="#f6f3fc"/>` +
    `<path d="M78 40v30a10 9 0 1 1-6-8V50l-18 5v25a10 9 0 1 1-6-8V45z" fill="#4c3382"/>` +
    `<circle cx="64" cy="64" r="7" fill="#cbb5ee" stroke="#4c3382" stroke-width="2"/>` +
    `<path d="M64 14a50 50 0 0 1 50 50H14A50 50 0 0 1 64 14z" fill="url(#gloss)"/>`,
);

/** A pale ruled sheet behind a translucent blue front panel, drawn slightly from above. */
export const drawnFolder = svg(
  `<defs>${ramp('fb', '#eef4f9', '#c6d6e4')}${ramp('ff', '#bcdcf4', '#6aa8d8')}${ramp('tab', '#dbe8f3', '#a8c6de')}</defs>` +
    `<path d="M16 40a6 6 0 0 1 6-6h28l9 10h47a6 6 0 0 1 6 6v10H16z" fill="url(#tab)" stroke="#5e88a8" stroke-width="2"/>` +
    `<rect x="24" y="48" width="80" height="52" rx="4" fill="url(#fb)" stroke="#93a8ba" stroke-width="1.5"/>` +
    FOLDER_RULES +
    `<path d="M16 54h96v40a8 8 0 0 1-8 8H24a8 8 0 0 1-8-8z" fill="url(#ff)" opacity=".92" stroke="#4f88b4" stroke-width="2"/>` +
    `<path d="M16 54h96v18H16z" fill="url(#gloss)"/>` +
    `<path d="M22 98h84" stroke="url(#bounce)" stroke-width="7"/>`,
);

export const drawnResume = svg(
  `<defs>${ramp('pg', '#ffffff', '#dfe3e8')}</defs>` +
    `<path d="M30 16h48l22 22v74a6 6 0 0 1-6 6H30a6 6 0 0 1-6-6V22a6 6 0 0 1 6-6z" fill="url(#pg)" stroke="#9aa2ab" stroke-width="2"/>` +
    `<path d="M78 16v22h22z" fill="#c3cad1" stroke="#9aa2ab" stroke-width="2"/>` +
    `<g stroke="#4a7ab0" stroke-width="4" stroke-linecap="round">` +
    `<path d="M38 56h44"/><path d="M38 70h44"/><path d="M38 84h44"/><path d="M38 98h26"/></g>` +
    `<path d="M30 16h48l22 22v14H24V22a6 6 0 0 1 6-6z" fill="url(#gloss)"/>`,
);

export const drawnContact = svg(
  `<defs>${ramp('st', '#bfe6b0', '#4e9236')}</defs>` +
    `<rect x="18" y="28" width="92" height="72" rx="7" fill="url(#st)" stroke="#376b25" stroke-width="2"/>` +
    `<path d="M22 36l42 32 42-32" fill="none" stroke="#fff" stroke-width="6" stroke-linejoin="round"/>` +
    `<path d="M22 94l30-26M106 94L76 68" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".85"/>` +
    `<path d="M18 35a7 7 0 0 1 7-7h78a7 7 0 0 1 7 7v22H18z" fill="url(#gloss)"/>`,
);

export const drawnPreview = svg(
  `<defs>${ramp('pv', '#ffffff', '#dfe3e8')}${ramp('sky', '#9ed2f5', '#4f9ad6')}</defs>` +
    `<rect x="16" y="24" width="96" height="80" rx="7" fill="url(#pv)" stroke="#9aa2ab" stroke-width="2"/>` +
    `<rect x="24" y="32" width="80" height="52" rx="3" fill="url(#sky)"/>` +
    `<circle cx="44" cy="48" r="7" fill="#ffe89a"/>` +
    `<path d="M24 84l24-26 16 16 12-11 28 21z" fill="#4f8a4a"/>` +
    `<rect x="62" y="76" width="50" height="28" rx="5" fill="#c2483c" stroke="#8f2f26" stroke-width="2"/>` +
    `<text x="87" y="96" font-family="Helvetica,Arial,sans-serif" font-size="16" font-weight="bold" fill="#fff" text-anchor="middle">PDF</text>` +
    `<rect x="16" y="24" width="96" height="30" rx="7" fill="url(#gloss)"/>`,
);

export const drawnSafari = svg(
  `<defs>${ramp('rim', '#f2f6fa', '#8fa6bc')}${ramp('dial', '#e8f2fb', '#b9d3e8')}</defs>` +
    `<circle cx="64" cy="64" r="50" fill="url(#rim)" stroke="#5d7488" stroke-width="3"/>` +
    `<circle cx="64" cy="64" r="40" fill="url(#dial)" stroke="#8fa6bc" stroke-width="2"/>` +
    `<path d="M92 36L58 58 36 92l34-22z" fill="#d94f45"/>` +
    `<path d="M58 58l12 12-34 22z" fill="#c8ccd1"/>` +
    `<circle cx="64" cy="64" r="4" fill="#5d7488"/>` +
    `<path d="M64 14a50 50 0 0 1 50 50H14A50 50 0 0 1 64 14z" fill="url(#gloss)"/>`,
);

export const drawnTerminal = svg(
  `<defs>${ramp('bez', '#e4e6e9', '#95999e')}</defs>` +
    `<rect x="14" y="22" width="100" height="84" rx="9" fill="url(#bez)" stroke="#6c7075" stroke-width="2"/>` +
    `<rect x="24" y="32" width="80" height="58" rx="3" fill="#ffffff" stroke="#7d8186" stroke-width="1.5"/>` +
    `<path d="M34 46l12 9-12 9" fill="none" stroke="#1a1a1a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path d="M52 68h20" stroke="#1a1a1a" stroke-width="4" stroke-linecap="round"/>` +
    `<rect x="14" y="22" width="100" height="30" rx="9" fill="url(#gloss)"/>` +
    `<path d="M24 98h80" stroke="url(#bounce)" stroke-width="7"/>`,
);

export const drawnMinesweeper = svg(
  `<defs>${ramp('mn', '#8e959d', '#4a5158')}</defs>` +
    `<rect x="14" y="22" width="100" height="84" rx="9" fill="url(#mn)" stroke="#3a4046" stroke-width="2"/>` +
    `<circle cx="60" cy="72" r="24" fill="#15191d"/>` +
    `<g stroke="#15191d" stroke-width="7" stroke-linecap="round">` +
    `<path d="M60 34v10"/><path d="M28 72h-6"/><path d="M98 72h-6"/><path d="M38 50l-6-6"/><path d="M82 50l6-6"/></g>` +
    `<path d="M60 40c8-11 20-9 25-2" fill="none" stroke="#d94f45" stroke-width="6" stroke-linecap="round"/>` +
    `<circle cx="52" cy="64" r="6" fill="#6d747b"/>` +
    `<rect x="14" y="22" width="100" height="30" rx="9" fill="url(#gloss)"/>`,
);

export const drawnChess = svg(
  `<defs>${ramp('bd', '#f0e2c6', '#b9925f')}</defs>` +
    `<rect x="16" y="24" width="96" height="80" rx="8" fill="url(#bd)" stroke="#7d6238" stroke-width="2"/>` +
    `<g fill="#3a2a17">` +
    `<path d="M56 40c-12 6-20 18-20 32h12c0-8 4-14 10-18l-4 10 10-4-2 10h22V62c0-12-8-20-18-22z"/>` +
    `<rect x="38" y="76" width="46" height="8" rx="3"/><rect x="32" y="86" width="58" height="9" rx="4"/></g>` +
    `<rect x="16" y="24" width="96" height="30" rx="8" fill="url(#gloss)"/>`,
);

/**
 * The drawn counterpart to Palabro's real icon, kept so every bitmap here has
 * one. A single green tile rather than the app icon's three: at Dock size one
 * letter reads where three turn to mush.
 */
export const drawnPalabro = svg(
  `<defs>${ramp('pb', '#8fd08a', '#3f8f46')}</defs>` +
    `<rect x="18" y="18" width="92" height="92" rx="10" fill="url(#pb)" stroke="#2f6b34" stroke-width="2"/>` +
    `<text x="64" y="88" font-family="Lucida Grande,Helvetica,Arial,sans-serif" font-size="62"` +
    ` font-weight="bold" fill="#ffffff" text-anchor="middle">P</text>` +
    `<path d="M18 28a10 10 0 0 1 10-10h72a10 10 0 0 1 10 10v26H18z" fill="url(#gloss)"/>` +
    `<path d="M26 104h76" stroke="url(#bounce)" stroke-width="7"/>`,
);

/** The drawn counterpart to Doom's box art: a helmeted face, legible at 52px. */
export const drawnDoom = svg(
  `<defs>${ramp('dm', '#d5584a', '#7a1c14')}</defs>` +
    `<rect x="14" y="22" width="100" height="84" rx="10" fill="url(#dm)" stroke="#521009" stroke-width="2"/>` +
    `<path d="M40 44c0-9 11-16 24-16s24 7 24 16v24c0 15-11 26-24 33-13-7-24-18-24-33z" fill="#f0d9a8"/>` +
    `<g fill="#3a1008"><path d="M50 58l13 6-13 6z"/><path d="M78 58l-13 6 13 6z"/></g>` +
    `<path d="M52 84c8 6 16 6 24 0" fill="none" stroke="#3a1008" stroke-width="5" stroke-linecap="round"/>` +
    `<rect x="14" y="22" width="100" height="30" rx="10" fill="url(#gloss)"/>`,
);

/* ------------------------------------------------------------- resolved icons */

export const icons = {
  finder: ASSET.finder,
  sysprefs: ASSET.sysprefs,
  itunes: ASSET.itunes,
  projects: ASSET.folder,
  terminal: ASSET.terminal,
  preview: ASSET.preview,
  resume: ASSET.document,
  contact: ASSET.contact,
  safari: ASSET.safari,
  minesweeper: ASSET.minesweeper,
  chess: ASSET.chess,
  palabro: ASSET.palabro,
  doom: ASSET.doom,

  /* No bitmap available for this one; the drawn version is the shipping art. */
  about: svg(
    `<defs>${ramp('ab', '#a8c8ea', '#3f6fa8')}</defs>` +
      `<rect x="18" y="26" width="92" height="76" rx="9" fill="url(#ab)" stroke="#2b527d" stroke-width="2"/>` +
      `<circle cx="47" cy="56" r="13" fill="#fff"/>` +
      `<path d="M27 88c0-12 9-19 20-19s20 7 20 19z" fill="#fff"/>` +
      `<g fill="#fff" opacity=".92"><rect x="74" y="50" width="26" height="5" rx="2.5"/>` +
      `<rect x="74" y="62" width="26" height="5" rx="2.5"/><rect x="74" y="74" width="18" height="5" rx="2.5"/></g>` +
      `<path d="M18 35a9 9 0 0 1 9-9h74a9 9 0 0 1 9 9v22H18z" fill="url(#gloss)"/>`,
  ),

} as const;

export type IconId = keyof typeof icons;

/* ------------------------------------------------------------- iPhone OS set

   Springboard artwork is not Aqua artwork. A 10.0 icon is a free-floating object
   with a drop shadow; a 1.0 icon is a glyph on a rounded plate with one specular
   sweep across the top. Showing the desktop icons on the Springboard was the
   single most obviously wrong thing about the mobile shell.

   Five of these are the real thing, carved out of the iPod Touch NAND — see
   public/icons/ipod/NOTICE.md. The rest are drawn, because iPhone OS 1.1 has no
   counterpart to a CV or to Minesweeper and borrowing an unrelated app's icon
   would be worse than drawing an honest one. */

const IOS_ASSET = {
  safari: 'icons/ipod/safari.png',
  contact: 'icons/ipod/contact.png',
  itunes: 'icons/ipod/itunes.png',
  sysprefs: 'icons/ipod/sysprefs.png',
  preview: 'icons/ipod/preview.png',
} as const;

/** A 1.0 plate: flat rounded rect, saturated ramp, gloss over the top third. */
function iosIcon(top: string, bottom: string, glyph: string): string {
  const doc =
    `<svg xmlns="${NS}" viewBox="0 0 57 57">` +
    `<defs>` +
    `<linearGradient id="p" x1="0" y1="0" x2="0" y2="1">` +
    `<stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/>` +
    `</linearGradient>` +
    `<linearGradient id="s" x1="0" y1="0" x2="0" y2="1">` +
    `<stop offset="0" stop-color="#fff" stop-opacity=".55"/>` +
    `<stop offset="1" stop-color="#fff" stop-opacity=".06"/>` +
    `</linearGradient>` +
    `</defs>` +
    `<rect width="57" height="57" rx="10" fill="url(#p)"/>` +
    glyph +
    // The sweep: full width at the top, curving away by the halfway line.
    `<path d="M0 0h57v18c-9.5 8-19 12-28.5 12S9.5 26 0 18z" fill="url(#s)"/>` +
    `<rect x=".5" y=".5" width="56" height="56" rx="9.5" fill="none" stroke="#000" stroke-opacity=".22"/>` +
    `</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(doc)}`;
}

export const iosAbout = iosIcon('#8fb4d8', '#2f5f93',
  `<circle cx="28.5" cy="22" r="8" fill="#fff"/>` +
  `<path d="M13 47c0-9 7-14 15.5-14S44 38 44 47z" fill="#fff"/>`);

export const iosResume = iosIcon('#f6dd8e', '#d9a636',
  `<rect x="14" y="10" width="29" height="37" rx="2" fill="#fffdf4"/>` +
  `<g stroke="#8a6a1e" stroke-width="2" stroke-linecap="round">` +
  `<path d="M19 19h19"/><path d="M19 26h19"/><path d="M19 33h19"/><path d="M19 40h11"/></g>`);

export const iosProjects = iosIcon('#7fb9ea', '#28629f',
  `<path d="M11 18a3 3 0 0 1 3-3h9l4 5h16a3 3 0 0 1 3 3v18a3 3 0 0 1-3 3H14a3 3 0 0 1-3-3z" fill="#fff"/>` +
  `<path d="M11 26h35v15a3 3 0 0 1-3 3H14a3 3 0 0 1-3-3z" fill="#dce9f5"/>`);

// A pawn rather than a knight: at 57 px a knight's head turns to mush, and the
// silhouette has to carry the whole icon.
export const iosChess = iosIcon('#a8cf92', '#3d7a37',
  `<circle cx="28.5" cy="16" r="6.5" fill="#fff"/>` +
  `<path d="M22 23h13l-2.5 4c2.5 3 4 7 4.5 12h-17c.5-5 2-9 4.5-12z" fill="#fff"/>` +
  `<rect x="15" y="41" width="27" height="5" rx="2.5" fill="#fff"/>`);

export const iosPalabro = iosIcon('#8fd08a', '#3f8f46',
  `<text x="28.5" y="41" font-family="Helvetica,Arial,sans-serif" font-size="30"` +
  ` font-weight="bold" fill="#ffffff" text-anchor="middle">P</text>`);

export const iosMinesweeper = iosIcon('#c2c9d0', '#5f6a74',
  `<circle cx="27" cy="33" r="12" fill="#1b1f23"/>` +
  `<g stroke="#1b1f23" stroke-width="3.5" stroke-linecap="round">` +
  `<path d="M27 15v5"/><path d="M12 33h-4"/><path d="M46 33h-4"/>` +
  `<path d="M17 23l-3-3"/><path d="M37 23l3-3"/></g>` +
  `<path d="M27 18c4-5 9-4 11-1" fill="none" stroke="#d94f45" stroke-width="3" stroke-linecap="round"/>` +
  `<circle cx="22" cy="28" r="3" fill="#59636c"/>`);

/**
 * What the Springboard shows. Anything absent here falls back to the desktop
 * icon, so a new app is never iconless — it just looks out of place until it
 * gets a plate.
 */
export const iosIcons: Record<string, string> = {
  safari: IOS_ASSET.safari,
  contact: IOS_ASSET.contact,
  itunes: IOS_ASSET.itunes,
  sysprefs: IOS_ASSET.sysprefs,
  preview: IOS_ASSET.preview,
  about: iosAbout,
  resume: iosResume,
  projects: iosProjects,
  chess: iosChess,
  minesweeper: iosMinesweeper,
  palabro: ASSET.palabro,
  doom: ASSET.doom,
};

/** Document icons used by Finder for non-application leaves. */
export const documentIcons = {
  pdf: ASSET.pdf,
  text: ASSET.document,
} as const;

/**
 * Finder's toolbar icons — Apple's own, out of Finder.app/Contents/Resources.
 *
 * These were written off as blank when the install media was first mined: they
 * carry no PNG and no large size, only `ICN#`, `icl8`, `il32` and `l8mk`, so
 * `sips` renders the 1-bit `ICN#` and hands back a two-colour silhouette. The
 * artwork was always there, run-length packed in `il32`. reference/icns.ts
 * unpacks it.
 */
export const toolbarIcons = {
  computer: 'icons/tb-computer.png',
  home: 'icons/tb-home.png',
  favorites: 'icons/tb-favorites.png',
  applications: 'icons/tb-apps.png',
} as const;
