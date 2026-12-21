# iPhone OS shell: measured fidelity

**Goal (Rafa, 2026-12-21):** "mimic the iphone os behaviour 100%, pixel perfect, hyper
accurate." The first version ran the desktop apps under a nav bar. This one is rebuilt
from the operating system itself.

## Reference

The iPod Touch NAND dump in `reference/firmware/` turned out to hold a complete,
mountable iPhone OS 1.1 filesystem, and the emulator boots it to a usable home screen.
That gives four sources, in order of authority:

1. Screens captured from the running system (`reference/shots/iphoneos/`).
2. Constants read out of SpringBoard and UIKit (grid, durations, fonts).
3. Apple's own artwork, by name, out of the bundles and `Other.artwork`.
4. `DemoApp.app`, which ships four populated iPhone screenshots.

## Rules

- The screen is exactly 320x480 points and is only ever scaled as a whole.
- A bitmap that exists in the system is used as is, never redrawn.
- A number comes from the binary or a capture. If neither has it, say so in a comment.
- Nothing appears that does not work, and no OS app appears that has no reference.

## Decisions

| Question | Call |
| --- | --- |
| iPhone or iPod | iPhone layout: signal and carrier, 91pt metal Dock. The code for both is in the binary |
| Tall modern phones | Real 3:2 screen on a black face, with the physical Home button under it |
| Getting out of an app | Home button, browser Back, or the Home key. No "Home" item in the nav bar, there never was one |
| Wallpaper | On the lock screen and, unlike 1.1, the home screen too (Rafa, 2026-12-21): the lock screen shows once, so setting one seemed to do nothing |
| Full screen | From a Home Screen icon the phone fills the display, with the real status and swipe bars left clear (Rafa, 2026-12-21). Where the browser allows it, Settings has a Full Screen switch and the desktop's View menu a command; neither system had one |
| Site apps | Resume and Projects are real UIKit table apps. Preview leaves this shell; the PDF opens from Resume |
| New system apps | Calculator, Clock, Calendar, Photos. YouTube is a link, like Lap Times |
| Apps with no artwork in the dump | Not built: SMS, Mail, Phone, Stocks, Maps, Weather, Notes, Camera |
| Editing | Bookmarks and Contacts can be edited as on the phone. What a visitor adds stays in their browser. Rafa's own card has no Edit, and the built-in bookmarks can only be deleted, as Apple's could |
| Left out of editing | Custom labels, instant messages, addresses laid out per country |
| Fonts | Helvetica from the visitor's device. Apple's font files are not shipped |

## Approaches considered

- **Restyle the shared desktop apps with CSS.** Cheapest, but a column browser and an
  iTunes window cannot become table views.
- **A separate rendition per app (chosen).** `manifest.ios.load()` returns an iPhone
  version; content still comes from `src/content`. Apps without one still mount.
- **Run the emulator in the page.** Truly exact, and it would mean publishing Apple's OS.

## Verification

`reference/iphoneos/compare.mjs` renders each screen at 320x480 and diffs it against the
capture, and `labels.mjs` does the same for each piece of text. Results, and what is known
to differ, are in `reference/IPHONEOS.md`.

**Text (2026-12-21).** Antialiasing turned out to be most of what still differed, so the
shell paints its own text the way CoreGraphics 1.1 did (`src/shells/iphoneos/text/`). The
real text stays in the page, unseen, for screen readers, search and layout. Embedding
Helvetica's outlines would have been closer still and was rejected: they are licensed.
