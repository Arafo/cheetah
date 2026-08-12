# Third-party icon assets

The PNG files in this directory are **Apple artwork**, extracted from Mac OS X 10.0 and
retrieved from a public icon archive at the repository owner's direction:

    https://cs.gettysburg.edu/~duncjo01/archive/icons/OEM/macintosh/OS X 10.0 Icons/

| File | Source file | What it is |
| --- | --- | --- |
| `finder.png` | `Finder.png` | The Mac OS X 10.0 Finder face |
| `sysprefs.png` | `PrefApp.icns` | The System Preferences panel icon |
| `itunes.png` | `iTunes.icns` | The iTunes disc-and-notes icon (slightly later than 1.0) |

`.icns` files were converted to PNG with `sips`, which ships with macOS.

## What this means

These are copyrighted works owned by Apple Inc. They are not licensed for
redistribution. Including them in a public repository or on a deployed site
redistributes them. Apple has historically not pursued hobby tribute projects over
this, but that is a tolerance, not a permission.

## Removing them

Every icon in the app resolves through one map, `src/ui/icons.ts`. Each entry here has
a hand-drawn original alongside it in that file. To drop the Apple assets entirely,
point those three entries at their `drawn*` equivalents and delete this directory —
nothing else in the codebase references these files.

Everything not listed above — Terminal, Safari, Preview, Contact, the folder, Chess,
Minesweeper, Doom, About, Résumé, Projects — is original work, not Apple's.
