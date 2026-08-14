# Aqua widget assets

**Every file in this directory is Apple's own artwork**, read out of a Mac OS X
10.0 install the repository owner made from their own media. Nothing here comes
from the B00merang GTK theme any more.

| Files | Source |
| --- | --- |
| `light-*.png` | `Extras.rsrc` - `WindowLargeCloseBox`, `WindowLargeCollapse`, `WindowLargeZoom` |
| `scroll-*.png` | `Extras.rsrc` - the `V/H Scroll Thumb/Track` and `ScrollArrowsStd*` families |
| `button*.png` | `Extras.rsrc` - `Push Button Caps` and `Push Button Fill`, including the blue default |
| `check-*.png` | `Extras.rsrc` - `Checkbox` |
| `poof.png` | `Dock.app/Contents/Resources/poof.pdf` |

`Extras.rsrc` lives at

    /System/Library/Frameworks/Carbon.framework/Versions/A/Frameworks/
      HIToolbox.framework/Versions/A/Resources/Extras.rsrc

and holds 593 named `pxm#` bitmaps - the whole Aqua control set.
`reference/extras-rsrc.ts` lists and extracts them.

## What left, and why

The GTK theme's versions of all of the above were replaced once the originals
were found. Two of them were not merely imprecise but wrong in kind: its
scrollbar thumb is grey where Apple's is blue gel, and it shipped a button
*hover* state, which 10.0 does not have - push buttons there do not react to the
pointer at all. There is no longer any GPL-3.0 artwork in this directory.

## Licensing

Apple's copyrighted artwork. Extracting it from an installation you made from
media you own is not permission to redistribute it, and publishing this site
does redistribute it. Same informed decision as the rest of the project.
