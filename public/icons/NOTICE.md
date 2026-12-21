# Third-party icon assets

`app/` is the exception: the site's own Home Screen icon, original work, drawn in
`scripts/app-icon.svg` and rendered to 180, 192 and 512 pixels.

The PNG files in this directory are **not original work**. They come from two
sources, retrieved at the repository owner's direction.

## Source 1 - the Mac OS X 10.0 install media (preferred)

Extracted from the repository owner's own copy of `Mac OS X Install CD.dmg`. These are
Apple's shipping 10.0 icons, taken from the OS itself rather than from a recreation or
a third-party archive, so they are correct by construction.

| File | Original |
| --- | --- |
| `finder.png` | `Finder.app/…/Finder.icns` |
| `sysprefs.png`, `prefs/showall.png` | `System Preferences.app/…/PrefApp.icns` |
| `preview.png`, `pdf.png` | `Preview.app/…/preview.icns`, `PDF.icns` |
| `contact.png` | `Mail.app/…/app.icns`, the 10.0 postage stamp |
| `terminal.png` | `Utilities/Terminal.app/…/icon.icns` |
| `text.png`, `document.png` | `TextEdit.app/…/txt.icns`; the generic document, or `rtf.icns` where it has no small size |
| `folder.png`, `folder-apps.png`, `folder-docs.png`, `home.png` | `HIToolbox.rsrc`, `icns` -3999, -21638, -21640, -21666 |
| `disk.png`, `network.png`, `trash.png`, `caution.png` | `HIToolbox.rsrc`, `icns` -3995, -20785, -3993, -3821 |
| `tb-*.png`, `computer-16.png` | `Finder.app/…/*.icns`; `tb-back.png` is `HIToolbox.rsrc` -20721 |
| `prefs/*.png` | the TIFF inside each `/System/Library/Preferences/*.preference` |
| `safari.png` | `GenericInternetLocation.icns`, the network globe |

`*-16.png` are the small sizes the same files carry: Apple drew them separately, and a list
or a title bar shows them rather than a shrunken large one.

Safari did not exist in 10.0 (the browser was Internet Explorer 5), so its Dock tile is
a stand-in either way; the globe at least comes from the same OS.

All but `safari.png` are written by `node reference/cheetah/assets.mjs "/Volumes/Macintosh HD"`,
at the size they are stored in. `sips` cannot read most of them: they carry no PNG and no
large size, so it renders the 1-bit mask and returns a silhouette. `reference/icns.ts`
unpacks them.

## Source 2 - Gettysburg icon archive

    https://cs.gettysburg.edu/~duncjo01/archive/icons/OEM/macintosh/OS X 10.0 Icons/

| File | Original | What it is |
| --- | --- | --- |
| `itunes.png` | `iTunes.icns` | The iTunes disc-and-notes icon |

Also Apple's artwork. iTunes 1.0 was a separate download, not on the install CD, so it
cannot come from Source 1.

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

**Neither source grants redistribution rights.**

Sources 1 and 2 are Apple's copyrighted artwork. Extracting icons from media you own
is not the same as being licensed to redistribute them, and Source 1 does not improve
the licensing position over Source 2 - only the accuracy.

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
