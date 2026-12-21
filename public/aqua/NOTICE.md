# Aqua widget assets

**Every file in this directory but four is Apple's own artwork**, read out of a Mac OS X
10.0.3 installation the repository owner made from their own media. `graphite/` holds the
same files in the Graphite appearance; what is not there does not differ.

All of them are written by

    node reference/cheetah/assets.mjs "/Volumes/Macintosh HD"

which names the resource each comes from. Running it again gives the same bytes.

| Files | Source |
| --- | --- |
| `light-*`, `small-*`, `lozenge`, `titlebar*`, `grow` | `Extras.rsrc`: window buttons, title bars, grow box |
| `menu*`, `apple`, `popup*` | `Extras.rsrc`: menu bar, menus, pop-up buttons |
| `button*`, `check`, `radio`, `round-button`, `segments*`, `slider-*`, `tab*`, `progress-on`, `field`, `image-well`, `disclosure`, `header*`, `scroll-*`, `sheet` | `Extras.rsrc`: controls |
| `about.png` | `loginwindow.app/Resources/AboutBox.tiff` |
| `shelf.png` | `System Preferences.app/Contents/Resources/shelf.tif` |
| `poof.png` | `Dock.app/Contents/Resources/poof.pdf` |

`Extras.rsrc` lives at

    /System/Library/Frameworks/Carbon.framework/Versions/A/Frameworks/
      HIToolbox.framework/Versions/A/Resources/Extras.rsrc

and holds 593 named `pxm#` bitmaps, the whole Aqua control set.

The four that are not files of Apple's: `arrow.png` (the pointer) and `view-icon.png`,
`view-list.png`, `view-column.png` are drawn dot for dot by the script from what the running
system shows, because no resource was found for them.

## How the files are laid out

A control's states are rows of one picture, top to bottom. HIToolbox keeps a control as two
end caps and a middle that repeats; the script joins them into one picture that
`border-image` can stretch.

Its bitmaps have their colour already multiplied by their transparency. The files that were
here before were written without undoing that, which left a dark rim around every soft edge.

## Licensing

Apple's copyrighted artwork. Extracting it from an installation you made from
media you own is not permission to redistribute it, and publishing this site
does redistribute it. Same informed decision as the rest of the project.
