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


## Removed: the traffic lights

`light-close.png`, `light-min.png`, `light-zoom.png`, `light-off.png` and
`light-close-down.png` are gone. Beside the real orbs, measured off 10.0 running
under QEMU, the theme's versions were visibly wrong — flatter, duller, and lit from
the wrong direction. They are drawn in `src/styles/aqua.css` now, from the measured
rim, specular and body ramps, so five files of someone else's GPL-3.0 artwork left
the repository with them.
