# Third-party icon assets

The PNG files in this directory are **not original work**. They were retrieved at the
repository owner's direction from two sources.

## Source 1 — Gettysburg icon archive

    https://cs.gettysburg.edu/~duncjo01/archive/icons/OEM/macintosh/OS X 10.0 Icons/

| File | Original | What it is |
| --- | --- | --- |
| `finder.png` | `Finder.png` | The Mac OS X 10.0 Finder face |
| `sysprefs.png` | `PrefApp.icns` | The System Preferences panel — the 10.0/10.1 switch-and-Apple design, not the later gears |
| `itunes.png` | `iTunes.icns` | The iTunes disc-and-notes icon |

These are Apple's own artwork. `.icns` files were converted with `sips`, which ships
with macOS.

## Source 2 — B00merang-Artwork/Mac-OS-X-Cheetah

    https://github.com/B00merang-Artwork/Mac-OS-X-Cheetah

A GTK icon theme recreating Cheetah, using freedesktop naming.

| File | Original | Used for |
| --- | --- | --- |
| `folder.png` | `places/folder.png` | Folders — the ruled blue 10.0 folder |
| `terminal.png` | `apps/gnome-terminal.png` | Terminal |
| `preview.png` | `apps/image-viewer.png` | Preview |
| `document.png` | `mimetypes/text-x-generic.png` | Résumé, text documents |
| `pdf.png` | `mimetypes/application-pdf.png` | The CV in Finder |
| `contact.png` | `apps/email.png` | Contact |
| `safari.png` | `apps/web-browser.png` | Safari |
| `home.png` | `places/user-home.png` | Finder's Home toolbar item |
| `minesweeper.png` | `apps/gnome-mines.png` | Minesweeper |

Several icons in that theme were rejected as wrong-era: its `computer` is a modern
Cinema Display, its `rhythmbox` is the iTunes 10 circle, and its `preferences-system`
is the later gears rather than the 10.0 panel.

All files were downscaled to 96 px, which keeps them sharp at the Dock's 52 px tiles
while cutting the icon payload from 232 KB to 143 KB.

## Licensing

**Neither source grants redistribution rights.**

Source 1 is Apple's copyrighted artwork, not licensed for redistribution.

Source 2 **carries no licence file at all**. On GitHub that means all rights reserved
by default — the absence of a licence is not permission — and it is a derivative of
Apple's artwork regardless.

Including these in a public repository or on a deployed site redistributes them. Apple
has historically not pursued hobby tribute projects over this, but that is tolerance,
not permission. This was the repository owner's informed decision.

## Removing them

Every icon resolves through one map in `src/ui/icons.ts`. Each bitmap has a hand-drawn
original exported alongside it — `drawnFinder`, `drawnFolder`, `drawnTerminal` and so
on — and a test asserts those fallbacks exist. To drop the bitmaps entirely, point the
`icons` entries at their `drawn*` equivalents and delete this directory. Nothing else
in the codebase references these files.

`about`, `chess` and `doom` have no bitmap and are original work already.
