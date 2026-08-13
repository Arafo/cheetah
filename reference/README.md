# Reference rig

A local Mac OS X 10.0 under QEMU, for **measuring** the real interface. Nothing here
ships with the site.

## Why this is not the site

The obvious idea — just run the real OS in the browser — does not work, for three
reasons that are each individually fatal:

1. **10.0 is PowerPC.** On an Apple Silicon or Intel Mac that is pure software
   emulation with no acceleration. It is fine for taking screenshots and hopeless as
   an interactive experience.
2. **In a browser it would need QEMU-PPC compiled to WebAssembly** — minutes to boot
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
need your own copy — original media, or a disc you own imaged to ISO.

```bash
# First run: install to a fresh 6 GB disk
CHEETAH_CD=/path/to/cheetah.iso ./reference/run-cheetah.sh --install

# Afterwards
./reference/run-cheetah.sh
```

Both `cheetah.qcow2` and any ISO in this directory are gitignored.

## The pointer

If the guest cursor drifts away from yours, QEMU is routing input to `mac99`'s own
*relative* mouse rather than the absolute tablet. Fix it without restarting:

```bash
./reference/select-tablet.sh
```

Attaching `-device usb-tablet` alone is not enough — the machine always creates a
relative USB mouse as well, and QEMU keeps routing to that one. `info mice` over the
monitor marks the active device with a `*`; the script moves it to the tablet. There
is no way to suppress the default mouse: `usb=off` removes the entire USB bus, so
the tablet then has nothing to attach to.

## Known rough edges

- **10.0 is the fussiest release to virtualise.** 10.2–10.4 boot far more reliably on
  `mac99`. Be careful using a later release as a stand-in: much of what we are
  matching *changed* between versions — the Finder sidebar arrived in 10.3, brushed
  metal spread, the Apple menu moved. A later release is a fine reference for a
  gradient ramp and a misleading one for layout.
- `via=pmu` is not optional. 10.0 expects the PMU rather than CUDA and hangs without it.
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

Worth measuring, in rough order of payoff:

| What | Why |
| --- | --- |
| Title bar gradient, focused and unfocused | Sets the tone of every window |
| Pinstripe contrast and pitch | Currently judged by eye |
| Scrollbar track and gel ramp | Already using real assets; confirms the surround |
| Menu highlight blue | Appears in every menu and list |
| Default button pulse period | Currently 2.1 s, chosen from memory |
| Genie duration and easing | Currently 340 ms, an approximation |
