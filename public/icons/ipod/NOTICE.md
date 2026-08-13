# iPhone OS Springboard icons

Apple's shipping iPhone OS 1.1 artwork, recovered from the repository owner's own
iPod Touch 1G NAND dump — the same firmware the reference rig boots. Not from a
theme, a mockup, or a screenshot.

| File | What it actually is |
| --- | --- |
| `safari.png` | Safari — the compass |
| `contact.png` | Contacts — the leather address book |
| `itunes.png` | iPod — used for the site's iTunes app |
| `sysprefs.png` | Settings — the gears, used for System Preferences |
| `preview.png` | Photos — the sunflower, used for Preview |

Native sizes are kept: 59×60 for the Springboard icons, 55×55 for Photos. These are
the real 1.x dimensions — the 57×57 convention arrived with the 2.0 SDK.

## How they were recovered

The NAND is a page-level dump, not a mountable volume, so `reference/carve-nand.ts`
carves them. Three things make that work:

- File data is page-aligned, so a PNG signature at offset 0 of a page starts a file.
- PNG carries a CRC on every chunk, so a wrong page order cannot produce a file that
  validates. The format checks the guess for us; no FTL knowledge is needed.
- Only two orders occur: consecutive pages in one bank for small files, and striped
  round-robin across banks for larger ones. Adding the striped order took recovery
  from 453 files to 731 of 756.

The carved files are **CgBI**, Apple's iOS PNG variant — raw deflate with no zlib
header, BGRA channel order, premultiplied alpha. Nothing outside Apple's stack will
decode them, which is why they appeared to be broken images at first. The carver
converts them to ordinary RGBA PNG.

The root filesystem DMG inside the IPSW would have been the easy route, but it is
encrypted, and no attempt was made to get around that. The NAND is plaintext.

## What is *not* here

Five of the site's Springboard apps have no iPhone OS 1.1 counterpart — About Me,
Résumé, Projects, Chess, Minesweeper. Rather than dress them in an unrelated app's
icon, they are drawn in the 1.0 idiom in `src/ui/icons.ts` (`iosAbout`, `iosResume`,
`iosProjects`, `iosChess`, `iosMinesweeper`). Borrowing YouTube's television for
"Projects" would have looked authentic and been a lie.

## Licensing

Apple's copyrighted artwork. Extracting it from firmware you own is not permission
to redistribute it, and publishing this site does redistribute it. Same position as
`../NOTICE.md`, and the same informed decision by the repository owner.

The dump itself is never committed — `reference/firmware/` is gitignored.

## Removing them

They resolve through `iosIcons` in `src/ui/icons.ts`. Point those five entries at
drawn equivalents, or delete them from the map: the Springboard falls back to the
desktop icon for anything absent, so nothing breaks.
