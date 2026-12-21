# Third-party icon assets

`app/` is the exception: the site's own Home Screen icon, original work, drawn in
`scripts/app-icon.svg` and rendered to 180, 192 and 512 pixels.

The PNG files in this directory are **not original work**. They come from three
sources, retrieved at the repository owner's direction.

## Source 1 - the Mac OS X 10.0 install media (preferred)

Extracted from the repository owner's own copy of `Mac OS X Install CD.dmg`. These are
Apple's shipping 10.0 icons, taken from the OS itself rather than from a recreation or
a third-party archive, so they are correct by construction.

| File | Original `.icns` |
| --- | --- |
| `finder.png` | `System/Library/CoreServices/Finder.app/…/Finder.icns` |
| `sysprefs.png` | `Applications/System Preferences.app/…/SystemPrefApp.icns` |
| `preview.png` | `Applications/Preview.app/…/Preview.icns` |
| `contact.png` | `Applications/Mail.app/…/Mail.icns` - the 10.0 postage stamp |
| `terminal.png` | `Applications/Utilities/Terminal.app/…/Terminal.icns` |
| `document.png` | `…/GenericDocumentIcon.icns` |
| `pdf.png` | `…/PDF.icns` |
| `safari.png` | `…/GenericInternetLocation.icns` - the network globe |

Safari did not exist in 10.0 (the browser was Internet Explorer 5), so its Dock tile is
a stand-in either way; the globe at least comes from the same OS.

How they were extracted, if it needs repeating: mount the ISO read-only, then

```bash
lsbom -s "…/Essentials.pkg/Contents/Resources/Essentials.bom" | grep '\.icns$'
gzcat "…/Essentials.pax.gz" | pax -r -s ',.*,,' …
sips -s format png -Z 96 in.icns --out out.png
```

Six of these came out blank at first - `folder` and the toolbar glyphs `computer`,
`home`, `favorites`, `applications`, `docs` - each with exactly 2 distinct colours
against 2,000–8,000 for the ones above. A colour-count check caught them before any
reached the site.

**That diagnosis was half right.** The cause was not that the icons were empty but
that `sips` cannot read them: they carry no PNG and no large size, so it renders the
1-bit `ICN#` and returns a silhouette. Five of the six are recovered and shipped -
see "Finder's toolbar icons" below. Only `folder` is still third-party.

## Source 2 - Gettysburg icon archive

    https://cs.gettysburg.edu/~duncjo01/archive/icons/OEM/macintosh/OS X 10.0 Icons/

| File | Original | What it is |
| --- | --- | --- |
| `itunes.png` | `iTunes.icns` | The iTunes disc-and-notes icon |

Also Apple's artwork. iTunes 1.0 was a separate download, not on the install CD, so it
cannot come from Source 1.

## Source 3 - B00merang-Artwork/Mac-OS-X-Cheetah

    https://github.com/B00merang-Artwork/Mac-OS-X-Cheetah

A GTK icon theme recreating Cheetah, using freedesktop naming. Now used only where
Source 1 could not supply a usable file.

| File | Original | Used for |
| --- | --- | --- |
| `folder.png` | `places/folder.png` | Folders - the ruled blue 10.0 folder |

Several icons in that theme were rejected as wrong-era: its `computer` is a modern
Cinema Display, its `rhythmbox` is the iTunes 10 circle, and its `preferences-system`
is the later gears rather than the 10.0 panel.

All files are downscaled to 96 px, which keeps them sharp at the Dock's 52 px tiles.

## Finder's toolbar icons

`tb-home.png`, `tb-computer.png`, `tb-favorites.png`, `tb-apps.png` and
`tb-docs.png` are Apple's, from `Finder.app/Contents/Resources/*.icns`.

These were written off as blank the first time the media was mined. They carry no
PNG and no large size - only `ICN#`, `icl8`, `il32` and `l8mk` - so `sips` renders
the 1-bit `ICN#` and returns a two-colour silhouette. The artwork was there all
along, run-length packed in `il32`; `reference/icns.ts` unpacks it.

`new_folder.icns` decodes fine too but carries a **+** badge, being the toolbar's
New Folder button rather than the generic folder, so `folder.png` is still the
B00merang one.

## palabro.png

Palabro's own app icon, from its App Store listing, downscaled to 96 px like the
rest. It is the icon for a framed third-party site, so using the site's own mark
is the honest label for it - a drawn stand-in would misrepresent whose app it is.

`drawnPalabro` in `src/ui/icons.ts` is its counterpart, as every bitmap here has
one: a single green tile rather than the icon's three, because at Dock size one
letter reads where three turn to mush.

## laptimes.png

Lap Times' own App Store icon, from the repository owner's landing-page assets,
downscaled to 96 px with its corners rounded off like Palabro's. It is the
owner's own app, so there is no licensing question for this one.

`drawnLapTimes` in `src/ui/icons.ts` is its counterpart: the red helmet on a
dark plate, simplified to what reads at Dock size.

## doom.png

The classic Doom cover art as a square icon, from SteamGridDB, downscaled to
96 px. id Software's artwork, community-uploaded there; same position as
everything else in this directory.

`drawnDoom` in `src/ui/icons.ts` remains its counterpart - a helmeted face,
which is what stays legible once the cover art is down at a 52 px Dock tile.

## Licensing

**No source grants redistribution rights.**

Sources 1 and 2 are Apple's copyrighted artwork. Extracting icons from media you own
is not the same as being licensed to redistribute them, and Source 1 does not improve
the licensing position over Source 2 - only the accuracy.

Source 3 **carries no licence file at all**. On GitHub that means all rights reserved
by default - the absence of a licence is not permission - and it is a derivative of
Apple's artwork regardless.

Including these in a public repository or on a deployed site redistributes them. Apple
has historically not pursued hobby tribute projects over this, but that is tolerance,
not permission. This was the repository owner's informed decision.

## Removing them

Every icon resolves through one map in `src/ui/icons.ts`. Each bitmap has a hand-drawn
original exported alongside it - `drawnFinder`, `drawnFolder`, `drawnSafari` and so
on - and a test asserts those fallbacks exist. To drop the bitmaps entirely, point the
`icons` entries at their `drawn*` equivalents and delete this directory. Nothing else
in the codebase references these files.

Nothing here is drawn any more: every icon on the desktop is either Apple's own
artwork or the app's own mark. The `drawn*` set exists purely as the fallback.
