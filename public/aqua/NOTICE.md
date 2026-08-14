# Aqua widget assets

The PNG files in this directory are widget slices from the **Mac OS X Cheetah GTK
theme**, retrieved at the repository owner's direction:

    https://github.com/B00merang-Project/Mac-OS-X-Cheetah

| File | Original | Used for |
| --- | --- | --- |
| `scroll-thumb-v.png`, `scroll-thumb-h.png` | `gtk-2.0/Scrollbars/slider-*` | The gel scrollbar thumb, 9-sliced |
| `scroll-track-v.png`, `scroll-track-h.png` | `gtk-2.0/Scrollbars/trough-*` | The pinstriped scrollbar track |
| `scroll-up/down/left/right.png` | `gtk-2.0/Scrollbars/stepper-*` | Scroll arrows |
| `button.png`, `button-hover.png`, `button-pressed.png` | `gtk-2.0/Buttons/button-*` | The gel lozenge button, 9-sliced |
| `light-close/min/zoom/off/close-down.png` | `gtk-3.0/buttons/*` | Window traffic lights |
| `check-off.png`, `check-on.png` | `gtk-2.0/Check-Radio/check*` | Checkboxes |

## Licensing — read this before deploying

This theme is **GPL-3.0**, unlike the other asset sources in this project. That is
good news and a real obligation, in that order.

**Good news:** GPL-3.0 explicitly grants the right to use and redistribute these
files. This is the only asset source here that gives actual permission rather than
relying on nobody minding.

**The obligation:** GPL-3.0 is copyleft. Distributing these assets means distributing
them under GPL-3.0, keeping the copyright notices, and telling recipients of their
rights. Whether shipping them alongside this site makes the site itself a derivative
work is a genuinely debatable question — they are unmodified data files referenced by
CSS, not linked code — but it is not a question to wave away. If that is unwelcome,
delete this directory (see below) and nothing else changes.

The upstream `LICENSE.md` and `CREDITS` should be preserved alongside these files if
they are redistributed.

## Removing them

Every reference lives in `src/styles/aqua.css`, in the traffic-light, scrollbar,
button and checkbox blocks. Each was a hand-written CSS gradient before these assets
arrived, and git history has those versions — `git log -p src/styles/aqua.css` — so
reverting is a matter of restoring four blocks and deleting this directory.

The default (blue, pulsing) button is still drawn in CSS regardless: the theme ships
no blue default-button asset.


## The traffic lights are Apple's own

`light-{close,min,zoom}[-over|-down|-off].png` are not from the GTK theme and are
not drawings. They are Apple's bitmaps, read out of the installed system at

    /System/Library/Frameworks/Carbon.framework/Versions/A/Frameworks/
      HIToolbox.framework/Versions/A/Resources/Extras.rsrc

which holds every Aqua control as a named `pxm#` resource — "WindowLargeCloseBox",
"WindowLargeCollapse", "WindowLargeZoom" among 593 others. `reference/extras-rsrc.ts`
lists and extracts them and documents the format.

Four states each: normal, with its glyph (shown on title-bar hover, as in 10.0),
pressed, and the pale unfocused frame that reads as a hollow ring. 17x17 around a
13px orb — the extra two pixels each side are the soft halo the artwork carries,
which is the shadow that appears under each orb on screen.

The GTK theme's versions went first, and so did the drawings that replaced them.
Both were approximations of something that turned out to be sitting in the image
all along.

Same licensing position as everything else here: Apple's artwork, extracted from
media the repository owner has, not licensed for redistribution.


## The scrollbars are Apple's too

`scroll-thumb-{v,h}.png`, `scroll-track-{v,h}.png` and `scroll-{up,down,left,right}.png`
come from the same `Extras.rsrc`, out of these named resources:

| Resource | Size | Used for |
| --- | --- | --- |
| `V/H Scroll Thumb Caps - Active` | 15x26 | The gel thumb's two ends |
| `V/H Scroll Thumb Fill - Active` | 15x16 | One tile row stretched between them |
| `V/H Scroll Track Fill` | 15x8 | The track, repeated |
| `ScrollArrowsStd{Up,Down,Left,Right}` | 15x28 | 15px of button plus a 13px cap of its neighbour |

Composed into 9-sliceable images: 13px of cap at each end with a single stretched
tile row between, which is what `border-image: ... 13 0 fill stretch` wants.

The scrollbar is 15px wide, which is what measuring the real Finder window gave
before any of this was extracted — a useful confirmation that the pieces were
assembled the right way round.

The GTK theme's grey thumb is gone. Apple's is blue gel, and that difference is
not subtle.
