# Reference rig

A local Mac OS X 10.0 under QEMU, for **measuring** the real interface. Nothing here
ships with the site.

## Why this is not the site

The obvious idea - just run the real OS in the browser - does not work, for three
reasons that are each individually fatal:

1. **10.0 is PowerPC.** On an Apple Silicon or Intel Mac that is pure software
   emulation with no acceleration. It is fine for taking screenshots and hopeless as
   an interactive experience.
2. **In a browser it would need QEMU-PPC compiled to WebAssembly** - minutes to boot
   at single-digit frame rates.
3. **It would mean shipping a Mac OS X disk image**, which is Apple's entire operating
   system. That is a categorically larger problem than icons or wallpapers.

The practical objection matters most: someone opens a CV and waits three minutes for
a beachball. The recreation exists so the site is instant.

## What this is for

Aqua is built almost entirely from vertical gradients. Reading the actual colour ramp
out of a screenshot beats guessing hex values, and the same goes for control geometry
and animation timing. Measure, then correct the CSS.

## Setup

```bash
brew install qemu
```

You need Mac OS X 10.0 install media. **This repository does not include it and
cannot**: Apple has never distributed 10.0 freely, and it is not ours to pass on. You
need your own copy - original media, or a disc you own imaged to ISO.

```bash
# First run: install to a fresh 6 GB disk
CHEETAH_CD=/path/to/cheetah.iso ./reference/run-cheetah.sh --install

# Afterwards
./reference/run-cheetah.sh
```

Both `cheetah.qcow2` and any ISO in this directory are gitignored.

## The pointer

**Do not add `via=pmu`.** It is widely repeated advice for running Mac OS X under
QEMU, and it is wrong for 10.0 specifically: it breaks the mouse outright. The
emaculation moderators put it plainly - *"mac99,via=pmu will not allow the mouse to
work with OSX 10.0"*.

Plain `-M mac99` uses CUDA, and 10.0 drives its ADB mouse correctly. `info mice` over
the monitor should show:

```
* Mouse #2: QEMU ADB Mouse
```

No USB tablet is attached, deliberately. 10.0 predates absolute USB HID and cannot
drive one; adding it just gives QEMU a second pointing device to route to by mistake.
`CHEETAH_MOUSE=tablet` adds one anyway for experimenting with later releases, and
`CHEETAH_VIA=pmu` restores the flag if a later release needs it.

This cost several rounds of chasing symptoms - USB tablets, input routing, VNC -
all downstream of one wrong flag.

## Known rough edges

- **10.0 is the fussiest release to virtualise.** 10.2–10.4 boot far more reliably on
  `mac99`. Be careful using a later release as a stand-in: much of what we are
  matching *changed* between versions - the Finder sidebar arrived in 10.3, brushed
  metal spread, the Apple menu moved. A later release is a fine reference for a
  gradient ramp and a misleading one for layout.
- Sound generally does not work. It does not matter here.
- Expect single-digit frame rates. That is the point at which you stop and take a
  screenshot.

## Measuring

Screenshot the QEMU window, then read pixels out of it:

```bash
# The colour ramp down a title bar
node reference/sample.ts shot.png --column 400 --from 20 --to 46

# Across a button
node reference/sample.ts shot.png --row 300 --from 100 --to 220
```

It prints only where the colour *changes*, so a gradient comes out as its stops
rather than a thousand identical lines. Feed those into `src/styles/tokens.css`.

### Measured so far

The chrome rows were taken from the installer and Setup Assistant, which are real
Aqua before the OS is even up; the Dock rows from the running desktop.

Agreements are recorded alongside corrections on purpose. A measurement that
confirms what is already shipped is still evidence, and without writing it down
someone re-measures it later looking for a bug that is not there.

| What | Measured | Site | |
| --- | --- | --- | --- |
| Window title bar | 21 px + 1 px `#7f7f7f` separator | 22 px, `--titlebar-border: #7f7f7f` | ✓ |
| Title bar fill | 4 px pinstripe beat over a ramp, base ≈ `#f8f8f8` → `#dedede` | pinstripe over `#f4f4f4` → `#dcdcdc` | ✓ within 1.5% |
| Body pinstripe | `#ffffff, #f1f1f1, #eaeaea, #f1f1f1`, 4 px period | `--pinstripe-light`, identical | ✓ exact |
| Scrollbar track width | 15 px (x 753–767) | `::-webkit-scrollbar { width: 15px }` | ✓ exact |
| Push button height | 21 px, borders `#838383` top / `#959595` bottom | 9-slice from the real asset | ✓ |
| Push button ramp | rise to `#dddddd`, waist `#cbcbcb`, lower lobe to `#fdfdfd` | ditto, from the asset | ✓ |
| Dock icon | 64 px, edge to edge, at the default size | 64 px | fixed |
| Dock shelf | 74 px, flush to the screen bottom | 74 px | ✓ exact |
| Dock separator | 1 px, in a gap between the applications and the Trash | same | fixed |
| Dock label | white with a black shadow, no plate | same | fixed |

Whole screens are now compared pixel by pixel instead: see `cheetah/RESULTS.md`.

The button ramp is worth knowing explicitly even though the asset carries it: the
lower lobe is *brighter* than the top one, which is the thing hand-drawn Aqua
imitations usually get backwards. The traffic-light orbs share that property.

**The Dock's cells are the icons.** Earlier notes here read 56 px icons 8 px apart. The
artwork is 64 px with a transparent margin of its own, drawn edge to edge.

**Magnification is a lens over the row**, not a size per icon: each point moves away from the
pointer along a sine that ends three icons out. `src/system/magnify.ts` has the formula and
fits every icon edge to within a pixel.

**The bounce** is a parabola 26.5% of the icon's height, every 690 ms. **The genie** bends the
sides along a cosine and then slides the window between them; Shift slows it down, which is how
it was measured (`src/system/effects.ts`).

### Driving the guest

`cheetah/drive.mjs` is the one to use: it places the pointer, types, waits for the screen to
settle and saves frames. `point.sh` is the older shell version and places the pointer at an absolute position and can click. It exists
because the ADB mouse is relative and three things get in the way - acceleration, nc
closing the socket at EOF, and ADB's 7-bit delta clamping coalesced moves. The header
of that script documents each with its measurement. `find-cursor.ts` reads the
pointer back out of the framebuffer, which is what turns aiming into a closed loop.

Two rules learned the hard way:

- **Seek over plain desktop.** The cursor is found by its black-under-white outline,
  and menu text, window text and Dock tile labels all match that too.
- **Move down before across in a menu.** Travelling x first slides along the menu bar
  and opens the neighbouring menu instead.
- **Click in one connection.** Press and release sent as two `nc` calls land ~1.2s
  apart, which reads as press-hold-release and closes a menu instead of opening it.

Magnification was measured this way: Apple menu → Dock → Dock Preferences, slider to
Max, then hover a middle tile.

## Aqua's widget artwork is inside the image

Every Aqua control in 10.0 is a bitmap in one file on the *installed* system -
not on the install CD:

    /System/Library/Frameworks/Carbon.framework/Versions/A/Frameworks/
      HIToolbox.framework/Versions/A/Resources/Extras.rsrc

3.5 MB, 593 `pxm#` resources, and every one of them is **named**:
"WindowLargeCloseBox", "Bevel Button Corners", "Checkbox", "GrowBoxRight".
`reference/extras-rsrc.ts --list` prints them; `--extract <id> --out <prefix>`
writes PNGs.

It also carries non-bitmap resources. `tinf` ("Theme Information") and `tmet`
between them hold Apple's own widget metrics: `tinf` is a table of 16-byte records
`[flags][0x40000000][offset][4-char key]`, and the offset points into `tmet`, whose
records are 6 bytes apart.

**The value encoding is only half solved.** Some entries read as plain integers and
some as 16.16 fixed point, and the four-char keys (`mbht`, `mtop`, `lvth`, `hslt`,
`shtw`, `svth`, `mvth`, `recd`, `pwlo`, `pwro`, …) are not public API names, so most
of them cannot be attributed with confidence. Do not ship numbers out of this table
without a pixel to check them against.

One that *was* checkable: `mbht` = 20, and the real menu bar is exactly 20 rows of
pinstripe followed by one `#d4d4d4` row and a 1px `#757575` border. Fitting the
22px total to the border alone had implied a 21px field, which was wrong by a row.
That is the useful shape of this table - a tie-breaker for measurements that are
ambiguous, not a replacement for measuring.

Getting at it means mounting the disk image on the host:

```bash
qemu-img convert -U -O raw reference/cheetah.qcow2 /tmp/cheetah.dmg
hdiutil attach -readonly -nobrowse -imagekey diskimage-class=CRawDiskImage /tmp/cheetah.dmg
```

`-U` is needed to read the qcow2 while QEMU holds its write lock, and the
`diskimage-class` hint is needed or hdiutil refuses the raw image outright.

Two things about the payload that cost time:

- The frames are **RGBA**, not the ARGB a QuickDraw-era format suggests. Reading
  it as ARGB gives recognisable but blue-violet orbs, which is a useful signal:
  geometry right, channel order wrong.
- The frames sit at the **end** of the resource, after the header and the 1-bit
  masks, so count back from the end rather than forward from a guessed offset.

**Measure first, then look for the file.** The measurements were not wasted - they
are what confirmed the extraction was correct, and what caught the channel order.
But everything hand-drawn from them could have been the real bitmaps sooner.

## Other things on the disk

- `Dock.app/Contents/Resources/poof.pdf` - the real poof animation, five 128x128
  cells each stored beside its own mask, in one 256x640 page.
- `Dock.app/.../left.pdf`, `middle.pdf`, `right.pdf` - the Dock shelf as vector
  end caps and a tileable middle. Their MediaBox is 8x8pt, so they are meant to be
  stretched rather than rendered once; the site's shelf is still CSS.
- `/Library/Desktop Pictures/` - all 35 originals, including the four the site
  ships and the wide-screen cuts.
- `/System/Library/Sounds/` - all 13 alert sounds, Sosumi included.
- `/System/Library/Screen Savers/` - including `Aqua Icons.saver`.

## Where the rig is now

Installed, set up, and sitting on the desktop. `./reference/run-cheetah.sh` boots it.

The display sleeps. A black `screendump` means the screen blanked, not that the VM
died - wake it and re-capture:

```bash
printf 'sendkey shift\n' | nc -U reference/monitor.sock
./reference/capture.sh desktop
```

### Two things that bite when driving it

**The pointer has to be steered.** The ADB mouse is *relative* and the guest accelerates it,
so one large `mouse_move` overshoots. `drive.mjs` moves, finds the pointer in the frame, and
corrects until it is there.

**It sleeps, and nothing here wakes it.** Once the guest sleeps, `sendkey` and
`mouse_move` over the monitor socket do not bring it back - every capture is pure
black while `info status` still says running. Wake is a PMU job, and the rig runs
CUDA deliberately (see the pointer section), so this is the price of a working mouse.
The only way back is `quit` and reboot. Capture what you need in one sitting.

**`-g` does not set the resolution the OS uses.** It sizes the OpenBIOS framebuffer;
Mac OS X then switches to its own stored mode. `CHEETAH_RES=1280x1024` shows a
1280x1024 boot screen and a 1024x768 desktop. Changing it for real means System
Preferences → Displays inside the guest.
