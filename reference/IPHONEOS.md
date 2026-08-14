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

## Running

```bash
./reference/run-iphoneos.sh
```

The launcher checks for each file and names what is missing rather than failing
obscurely.

## Current state: boots, black screen - cause identified

iPhone OS 1.1 boots. SpringBoard starts, configures for N45AP, passes lockdown and
draws its status bar at a genuine 320x480. Nothing else appears.

The cause is not a timeout or a missing file. From the guest console:

```
SpringBoard: Standard Out/Error: MBX is non-VGP, framework compiled for VGP
SpringBoard: Standard Out/Error: LayerKit: OpenGLES can't init: 0x3003.
```

LayerKit tries to initialise OpenGL ES on the MBX - the PowerVR GPU in the 1G -
which the emulator does not implement, and compositing fails with EGL_BAD_ALLOC.
The status bar survives because it is drawn straight to the framebuffer; everything
else on the home screen goes through LayerKit.

This is upstream issue #29, word for word. devos50's answer there: SpringBoard must
be started with `LK_ENABLE_MBX2D=0` so LayerKit renders in software.

**Capture the guest console.** The launcher writes it to `reference/ios-console.log`.
Without it this looks like an unexplained hang; with it the cause is one grep away.
devos50's documented command uses `-serial mon:stdio` for the same reason.

### Applying the fix is not straightforward

`LK_ENABLE_MBX2D` is an environment variable inside the guest, so it has to go into
SpringBoard's launchd plist in the NAND - and the NAND is a page-level dump, eight
banks of ~16,600 2112-byte `.page` files, not a mountable volume.

The strings are stored in the clear, so the relevant pages are findable:

```bash
grep -rl "LK_ENABLE_MBX2D" reference/firmware/nand
```

That turns up the SpringBoard launchd plist in `bank1` and `bank5`, and LayerKit's
own string table in `bank7`. Curiously `bank1` already reads `LK_ENABLE_MBX2DQ0` -
in binary-plist encoding `0x51` introduces a one-character string, so that copy
already carries the value `"0"`. NAND retains multiple versions of a page, so the
live filesystem is evidently reading a different one.

The emulator does no ECC or checksum validation - `itnand` just `fread`s 2048 data
bytes plus a 64-byte spare - so a length-preserving edit is mechanically safe.

**Attempted, and it does not work.** `patch-nand-mbx.sh` copies the 2048 data bytes
from the page that carries the value over the page that does not, keeping each page's
own spare area. The result was worse: the status bar stopped drawing too, and the
guest console filled with kernel thread continuations. Reverting the page restored
the previous behaviour exactly.

So the two pages are not simply old and new copies of one logical page with
interchangeable contents. Either they are different logical pages, or the spare area
carries FTL metadata that has to correspond to the data it accompanies. Overwriting
one with the other's bytes breaks something the filesystem depends on.

The script is kept because it is reversible, self-verifying, and documents the
approach - but it should not be run expecting a fix. Reverting is:

```bash
find reference/firmware/nand -name '*.page.orig' -exec sh -c 'mv "$1" "${1%.orig}"' _ {} \;
```

Getting further probably needs upstream: the finding that one plist copy already
carries `LK_ENABLE_MBX2D=0` while the live one does not is worth reporting on
issue #29.

### Also seen, and harmless

- `Apple80211GetIfListCopy failed` - WiFi polling against an unimplemented SDIO
  controller. Noisy, not fatal.
- `pmu go hib` at the end - the device putting itself to sleep, upstream issue #19.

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
