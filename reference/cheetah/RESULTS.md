# The desktop against the real 10.0

    CHROME=<a Chromium> OUT=<folder> node reference/cheetah/compare.mjs [screen ...]

needs the dev server running and the captures in `reference/shots/cheetah/`, which are not in
git; `drive.mjs` takes them from the emulator. `same` is the share of pixels within 4/255 of the
real screen, `far` the share more than 48/255 off. December 2026, against 10.0.3 at 1024x768.

| Screen | same, before | same, after | far, before | far, after |
| --- | --- | --- | --- | --- |
| `menubar` | 44.5% | 93.8% | 20.36% | 0.62% |
| `dock` | 29.0% | 69.4% | 39.24% | 0.47% |
| `finder-icon` | 68.8% | 96.5% | 5.78% | 0.19% |
| `finder-list` | 57.4% | 89.2% | 14.93% | 1.80% |
| `finder-column` | 63.1% | 93.4% | 8.96% | 1.33% |
| `menu-apple` | 7.6% | 91.9% | 20.00% | 1.94% |
| `menu-file` | 18.0% | 89.9% | 51.38% | 1.80% |
| `sysprefs` | 26.2% | 95.6% | 32.16% | 0.55% |
| `sp-dock` | 18.2% | 96.5% | 27.56% | 0.36% |
| `sp-general` | 13.1% | 96.4% | 28.81% | 0.14% |
| `about-this-mac` | not measured | 95.3% | not measured | 1.60% |
| `about-finder` | not measured | 94.1% | not measured | 3.15% |
| `finder-prefs` | not measured | 95.7% | not measured | 0.75% |
| `force-quit` | not measured | 94.0% | not measured | 1.29% |
| `log-out` | not measured | 89.4% | not measured | 3.61% |
| `inactive` | not measured | 94.3% | not measured | 1.39% |
| `sp-keyboard` | not measured | 95.5% | not measured | 0.76% |
| `sp-mouse` | not measured | 95.9% | not measured | 1.00% |
| `sp-update` | not measured | 94.5% | not measured | 1.16% |
| `sp-date` | not measured | 85.1% | not measured | 4.53% |
| `sp-startup` | not measured | 91.9% | not measured | 2.73% |

In Graphite, which was first captured after the rest:

| Screen | same | far |
| --- | --- | --- |
| `g-menubar` | 92.8% | 1.88% |
| `g-general` | 97.3% | 0.14% |
| `g-popup` | 89.4% | 0.77% |
| `g-sysprefs` | 96.5% | 0.50% |
| `g-dock` | 97.6% | 0.34% |
| `g-date` | 84.9% | 4.97% |
| `g-update` | 95.1% | 1.22% |
| `g-list` | 88.0% | 2.28% |
| `g-menu` | 80.6% | 2.13% |

`g-menu` is a see-through menu, and the captured windows behind it are not on the site.

Both columns leave out the same areas: the site's own icons in the Dock, windows behind the
one compared, the emulator's pointer. One difference remains: for `finder-list` and
`finder-column` the "after" picture carries the captured file names, and the "before" one does
not, so a part of those two gains is only the words.

## What is left

- **Letter edges.** Same font, same positions, but today's macOS blends them a little
  differently. This is most of `same` everywhere, and most of `far` in the text-heavy screens.
- **Dock.** The shelf's rows are within a few levels of the capture, more than 4 in some.
- **Log out.** The dialog's text is the largest share of its area.
- **Date & Time.** The clock's face is drawn with CSS, its numerals are plainer than the real
  ones, and the note under it says something else. `sp-startup` leaves out the list of systems
  and the Restart button, which are the site's own.
- The panes that only say there is nothing to set do not try to match.
- Motion (magnification, genie, bounce) was measured frame by frame when it was written and is
  checked by `src/system/*.test.ts` and `e2e/motion.spec.ts`, not by this script.

## Other browsers and screens

The numbers above are Chromium's at one pixel to a point. By eye, in December 2026:

- **Retina (2x), 125%, 150% and 175%:** checked in Chromium. Windows rest on pixels that the
  page and the screen share (`whole` in `Window.ts`), or a hairline shows where the pieces of a
  stretched picture meet. At other scales, such as a browser zoomed to 110%, it still can.
- **Safari** at 2x: its Adaptive Dark Mode would repaint the site, so `index.html` says it
  handles both schemes. That was tried on a beta of macOS, not on the released one.
- **Firefox** cannot style a scroll bar, so `bars.ts` paints Apple's over the native one, which
  still takes the clicks.
