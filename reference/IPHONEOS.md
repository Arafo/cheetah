# iPhone OS reference rig

An iPod Touch 1G under [devos50/qemu-ios](https://github.com/devos50/qemu-ios), for
measuring the mobile shell the way `run-cheetah.sh` is used for the desktop.

## Two things to know before relying on it

**It is not the iPhone.** qemu-ios emulates the iPod Touch 1G and 2G. There is no
iPhone target, so **iPhone OS 1.0 cannot be booted** - 1.0 shipped only on the
original iPhone. The iPod Touch 1G shipped with **1.1**.

That is still a good reference for *chrome* - status bar, Springboard grid, icon
geometry and spacing, nav bars, slide-to-unlock are all but identical between 1.0 and
1.1. It is a **bad** reference for *content*: the iPod Touch home screen has no Phone,
Mail or SMS, and the app arrangement differs. Measure pixels from it; ignore what is
on them.

**The linked fork is the wrong repo.** `lyntaxxq/qemu-ios` describes itself as "not
the emulator, just wiki's". The emulator is `devos50/qemu-ios`.

## Build

Already done, into `reference/qemu-ios/` (gitignored). To repeat it:

```bash
brew install ninja meson pkg-config glib pixman openssl@3
git clone --depth 1 --branch ipod_touch_1g \
  https://github.com/devos50/qemu-ios.git reference/qemu-ios
cd reference/qemu-ios
SSL="$(brew --prefix openssl@3)"
./configure --target-list=arm-softmmu --disable-werror --enable-cocoa \
  --extra-cflags="-I$SSL/include -Wno-int-conversion -Wno-implicit-function-declaration -Wno-deprecated-declarations" \
  --extra-ldflags="-L$SSL/lib -lcrypto"
git tag -f qemu-ios-local     # the build calls `git describe`; a shallow clone has no tags
ninja -C build -j4
cp build/qemu-system-arm-unsigned build/qemu-system-arm
codesign --force -s - build/qemu-system-arm
```

Two things needed working around, both from building a 2021-era fork with a 2026
compiler:

- **OpenSSL headers.** macOS ships none; hence `openssl@3` and the explicit include path.
- **`-Wno-int-conversion`.** Clang 15+ made implicit int-to-pointer conversion an error.
  The instance that stopped the build (`ipod_touch_sha1.c:55`) is benign - `swapLong`
  takes a `void *` but immediately casts it back to `uint64_t` and never dereferences,
  so the value round-trips correctly on a 64-bit host. Relaxing the check was the
  proportionate fix rather than patching files one at a time, but it does mean any
  genuine pointer bug elsewhere would also be silenced.

## Firmware - you supply this

Not included, and cannot be. This is Apple's copyrighted software, extracted from an
iPod Touch 1G IPSW you own.

```
reference/firmware/
  bootrom_s5l8900     S5L8900 bootrom
  nor.bin             NOR flash image
  nand/               NAND directory
```

devos50 documents extraction here:
<https://devos50.github.io/blog/2022/ipod-touch-qemu-pt2/>

`reference/firmware/` is gitignored.

## Booting it

iPhone OS 1.1 boots to a usable home screen, and its apps run. An earlier version of
this page said the screen stays black because LayerKit cannot start OpenGL ES
(`OpenGLES can't init: 0x3003`, upstream issue #29). That message is real but it is
not the cause: the iPod had simply auto-locked. Pressing Home wakes it.
`patch-nand-mbx.sh` is therefore not needed, and running it makes things worse.

```bash
./reference/iphoneos/boot.sh                                # returns when home is drawn
python3 reference/iphoneos/tap.py tap 130 60 wait 2 shot photos
python3 reference/iphoneos/tap.py home                      # also wakes it from black
kill "$(cat reference/firmware-rig/qemu.pid)"
```

Coordinates are screen pixels, 320x480. Shots land in `reference/firmware-rig/shots/`.
The scripts work on a copy of the firmware in `reference/firmware-rig/` (gitignored;
set `RIG` to put it elsewhere) and never write to the dump. `IT_QEMU` names the emulator
if it is not at `reference/qemu-ios/build/qemu-system-arm-unsigned`; it must be built
from the `ipod_touch_1g` branch. `run-iphoneos.sh` still opens it in a window.

## Reading the file system

The system partition is stored in plain order, so it can be rebuilt and mounted:

```bash
./reference/iphoneos/mount.sh                               # at reference/firmware-rig/mnt
hdiutil detach reference/firmware-rig/mnt
```

| Tool | Does |
| --- | --- |
| `cgbi.py src dst` | Converts Apple's CgBI PNGs to ordinary ones |
| `artwork.py` | Unpacks UIKit's `.artwork` files, whose names are in the binary |
| `dis.py <binary> <regex>` | Disassembles the methods that match, with names and numbers resolved |
| `hands.py <MobileTimer.app> <out>` | Turns Clock's hands, which are PDFs, into SVGs |

Constants the shell uses that no picture shows, such as animation timings, were read
out of SpringBoard and UIKit with `dis.py`.

## Comparing the site with it

```bash
npm run dev
node reference/iphoneos/compare.mjs            # or name screens: calc set-about
```

This renders the site at 1:1 and diffs it against the captures in
`reference/shots/iphoneos/` (gitignored, as they are Apple's screens). `far` is the share
of pixels more than 48/255 off. `EXTRA_CSS` tries a rule without editing anything, `BASE`
and `CHROME` override the address and the browser. The screens are listed in
`screens.mjs`; where a capture shows other words than the site, its `tweak` gives the
site's screen those words, for the comparison only.

`labels.mjs` takes the same screen names and says, for each piece of text, how far it is
from where the real system drew it, to a 32nd of a point.

Where it stood on 2026-12-21:

| Screen | Within 4/255 | More than 48/255 off |
| --- | --- | --- |
| Safari page | 99.8% | 0.00% |
| Contacts | 99.8% | 0.00% |
| Calculator | 99.3% | 0.00% |
| Calculator, a key in use | 99.2% | 0.02% |
| Safari, Bookmarks | 99.1% | 0.01% |
| Safari, Bookmarks being edited | 99.0% | 0.02% |
| Safari, Delete showing | 98.9% | 0.02% |
| New Contact, Add Field | 98.7% | 0.00% |
| Wallpaper preview | 98.2% | 0.01% |
| Clock, Alarm | 98.1% | 0.01% |
| New Contact | 98.1% | 0.09% |
| New Contact, a label | 98.1% | 0.05% |
| Settings, About | 98.0% | 0.03% |
| Settings, General | 97.9% | 0.02% |
| New Contact, with a birthday | 97.7% | 0.17% |
| New Contact, scrolled down | 97.7% | 0.14% |
| Clock, World Clock | 97.5% | 0.19% |
| Clock, Stopwatch | 97.4% | 0.18% |
| Home, seven icons | 97.3% | 0.13% |
| New Contact, Delete showing | 97.3% | 0.26% |
| Settings, Brightness | 97.2% | 0.20% |
| Calendar month | 96.3% | 0.01% |
| Photos, bars | 96.2% | 0.47% |
| New Contact, Edit Birthday | 94.9% | 0.28% |
| Clock, Timer | 94.8% | 0.04% |
| New Contact, Edit Date | 94.7% | 0.30% |

Some areas are left out because the two differ on purpose: the status bar outside Photos,
the Dock and rows of the iPod's home screen, the wallpaper behind the icons, which 1.1 did
not have, and custom labels, which the site has not.
Photos' 0.47% is the iPod's battery, which was not full.

The emulator hangs on anything that opens the keyboard or writes to the disk, such as saving
a contact. The pages for typing a name, a number, an address, a bookmark or a folder have no
capture for that reason: their sizes and colours are the binary's.

The rig is an iPod, so the signal bars and the carrier name have no capture. Nor does the
lock screen, which is built from the artwork and the binary's numbers.

## How it sets text

No browser draws text the way iPhone OS 1.1 did, so `src/shells/iphoneos/text/` paints it.
From CoreGraphics' binary, checked against the captures:

- Same outlines and widths as today's Helvetica, with no kerning and no ligatures.
- Plain area coverage. macOS and iOS now thicken letters; 1.1 did not.
- Letters advance by their natural widths, and each is then drawn on the half pixel below.
- At whole sizes from 7 to 18, `CGFontGetAutohintTransform` stretches letters so small
  letters and capitals end on whole pixels, keeping the strokes at top and bottom. See
  `hinting.ts`.
- The baseline is on a whole pixel. Where a centred line starts was rounded differently
  by each control, which is what `--text-start` in the stylesheets records.

What is left is in the edges of letters at those hinted sizes. The system moved an
outline's points and drew straight between them, where the site stretches everything in
between, so a few edge pixels are up to about 60/255 off. Closing that means shipping
Helvetica's outlines, which are not ours to ship. Devices without Helvetica, mostly
Android, show their own substitute.

Two things to know before changing it. In Safari, copying one canvas to another costs tens
of milliseconds a line, so phones must not go through a scratch canvas. And the
comparison runs at one pixel per point, so it cannot see what goes wrong at a phone's
scale; look there too.
