# iPhone OS reference rig

An iPod Touch 1G under [devos50/qemu-ios](https://github.com/devos50/qemu-ios), for
measuring the mobile shell the way `run-cheetah.sh` is used for the desktop.

## Two things to know before relying on it

**It is not the iPhone.** qemu-ios emulates the iPod Touch 1G and 2G. There is no
iPhone target, so **iPhone OS 1.0 cannot be booted** — 1.0 shipped only on the
original iPhone. The iPod Touch 1G shipped with **1.1**.

That is still a good reference for *chrome* — status bar, Springboard grid, icon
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
  The instance that stopped the build (`ipod_touch_sha1.c:55`) is benign — `swapLong`
  takes a `void *` but immediately casts it back to `uint64_t` and never dereferences,
  so the value round-trips correctly on a 64-bit host. Relaxing the check was the
  proportionate fix rather than patching files one at a time, but it does mean any
  genuine pointer bug elsewhere would also be silenced.

## Firmware — you supply this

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

## Running

```bash
./reference/run-iphoneos.sh
```

The launcher checks for each file and names what is missing rather than failing
obscurely.

## Current state: boots, but SpringBoard does not draw

The emulator builds, runs, and boots iPhone OS 1.1 far enough that SpringBoard
starts and renders the status bar — "iPod", the clock, the battery — at a genuine
320x480. Below that the screen stays black indefinitely.

The log shows it spinning on repeated SDIO reads and writes, which is the WiFi
controller, with no panic or error. So the OS is alive and something is polling
hardware the emulator does not fully implement.

That makes it **not yet useful for measurement**. The one thing on screen, the
status bar, cannot be measured reliably either: it reads pure black, but since
nothing drew below it there is no way to tell whether that is the bar's own
background or the undrawn screen behind it.

Worth trying next, roughly in order of effort:

- Leave it running much longer. The poll may eventually time out.
- The `ipod_touch_2g` branch, which is the repository default and the more actively
  maintained target. It runs iPhone OS 2.x, so it is further from 1.0 in content but
  the chrome is closer than nothing.
- Ask upstream. devos50's issue tracker is active.

## Measuring

Same tools as the desktop rig:

```bash
CHEETAH_MONITOR=reference/monitor-ios.sock ./reference/capture.sh springboard
node reference/crop.ts reference/shots/springboard.png out.png --x 0 --y 0 --w 320 --h 40 --scale 6
node reference/sample.ts reference/shots/springboard.png --column 160 --from 0 --to 40
```

Worth measuring first, since all of it is currently built from photographs:

| What | Why |
| --- | --- |
| Status bar height and gradient | 20 px is assumed, not measured |
| Springboard icon size, corner radius, grid spacing | 57 px and the radius are from memory |
| Icon label size and shadow | Guessed |
| Nav bar gradient and height | 44 px assumed |
| Dock shelf gradient | Approximated |
