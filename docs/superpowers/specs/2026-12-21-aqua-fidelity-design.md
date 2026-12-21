# The desktop, measured against Mac OS X 10.0

The aim: the desktop version looks and behaves like 10.0 "Cheetah", judged by captures of
the real system running in QEMU and by the bitmaps in its own HIToolbox resources, not by
memory. Method and rig: `reference/cheetah/`. Numbers: `reference/cheetah/RESULTS.md`.

## How it is checked

`reference/cheetah/compare.mjs` opens the site at 1024x768, brings it to the state a capture
shows, and reports the share of pixels within 4/255 (`same`) and more than 48/255 off (`far`).
Before any change:

| Screen | same | far |
|---|---|---|
| Menu bar | 44.5% | 20.36% |
| Dock | 29.0% | 39.24% |
| Finder, icons | 68.8% | 5.78% |
| Finder, list | 57.4% | 14.93% |
| Finder, columns | 63.1% | 8.96% |
| Apple menu | 7.6% | 20.00% |
| File menu | 18.0% | 51.38% |
| System Preferences | 26.2% | 32.16% |
| Dock pane | 18.2% | 27.56% |
| General pane | 13.1% | 28.81% |

## Gaps, most visible first

1. **Menus.** White boxes with a border, ruled separators, 12 px text and a grey-blue
   selection. The real ones are translucent pinstripe, square, borderless, 14 px text on 19 px
   rows, blank 12 px gaps for separators, and the resource's blue for the selection. The
   contents are wrong too: no app menu, no Go menu, wrong Dock submenu.
2. **Dock.** 56 px tiles in 64 px cells where the artwork is 64 px drawn edge to edge; black
   label with a white glow where 10.0 has white with a black shadow; a Gaussian falloff where
   10.0 follows a sine over three tiles; no separator, Trash or minimised thumbnails; no press
   and hold menu; wrong hop height and period.
3. **Windows.** Drawn 1 px border and rounded bottom corners (there are none), wrong shadow,
   inactive title bar opaque blue-grey (it is the same artwork at 75%), CSS lozenge, 11 px
   title without the proxy icon, resizing from every edge (10.0: the grow box only), an opening
   and closing animation 10.0 did not have, a genie that is a clip path and not a funnel.
4. **Controls.** Buttons, pop-ups, radios, sliders, tabs, scroll bars and text fields are
   partly CSS gradients. All of them exist as bitmaps. The bitmaps shipped already were written
   without undoing their premultiplied alpha, so every soft edge is too dark.
5. **Text.** 9 to 12 px where 10.0 uses 10 to 14; subpixel hinting and kerning on.
6. **Finder.** Emoji-like toolbar glyphs, zebra rows, hover highlights, no sort headers.
7. **System Preferences.** An invented categorised grid with invented tiles. The real window
   is a toolbar over one grid of 21 panes.
8. **Desktop.** No disk icon; the wallpaper is a re-encode at another size.
9. **Dialogs.** Force Quit, Log Out, Restart, Shut Down, Sleep and About This Mac do nothing.

## Decisions

- **Bitmaps over CSS** wherever HIToolbox has one, un-premultiplied on extraction.
- **Text stays DOM text.** 10.0 draws plain area coverage without hinting, letters at
  fractional positions. `text-rendering: geometricPrecision`, no kerning, no ligatures and
  greyscale smoothing give the same thing, so there is no canvas typesetter as on the phone.
- **Shared code.** The rules live under `.desktop` or in desktop-only files, because the phone
  loads the same stylesheets.
- **Apps with a real counterpart** (Finder, System Preferences, Terminal, Preview) follow it.
- **The genie** draws the window's picture row by row along the measured edge curve.

## Different on purpose

- `View > Enter Full Screen`, asked for by the owner.
- The Résumé window opens at start-up, and the Dock holds the site's apps.
- Résumé, Projects, Contact, Safari, iTunes, Doom and Palabro have no 10.0 counterpart, or only
  a later one. They keep their content and layout, and get the real chrome and controls.
- The Startup Disk pane chooses between Mac OS X and iPhone OS: the site has no disks.
- The centred Apple menu of the Public Beta stays, as a checkbox in the Displays pane.
- The Finder opens folders in the same window, and its Show Info and Find are greyed.
- Terminal greets with a line about `help`, and its shell knows only the site's commands.
- Shortcuts a browser keeps for itself (⌘W, ⌘Q, ⌘N) are shown in menus but not caught.
- Undo and the rest of the Edit menu work only where the page is allowed to.
- Preference panes that would need a real machine open and say so.
- Dock `left` and `right`: a 10.1 feature, removed; a saved value is ignored.
