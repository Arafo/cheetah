#!/usr/bin/env bash
#
# Boots an iPod Touch 2G (iPhone OS 2.x) under devos50/qemu-ios.
#
# Tried after the 1G stalled on a black screen: LayerKit could not initialise
# OpenGL ES because the 1G branch does not implement the MBX GPU (upstream #29).
# The 2G branch does implement MBX, and is the repository's maintained default.
#
# 2.x is one major version further from the 1.0 the mobile shell imitates, but the
# chrome we measure -- status bar, Springboard grid, nav bars -- is near identical.
# Measure geometry from it; ignore which apps are on screen.
#
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
QEMU="${IT_QEMU:-$HERE/qemu-ios/build/qemu-system-arm}"
FW="${IT_FIRMWARE:-$HERE/firmware-2g}"
MONITOR="${IT_MONITOR:-$HERE/monitor-ios.sock}"

BOOTROM="${IT_BOOTROM:-$FW/bootrom_240_4}"
NOR="${IT_NOR:-$FW/nor_n72ap.bin}"
NAND="${IT_NAND:-$FW/nand}"

[[ -x "$QEMU" ]] || { echo "error: emulator not built at $QEMU" >&2; exit 1; }

missing=0
for f in "$BOOTROM" "$NOR"; do
  [[ -f "$f" ]] || { echo "error: missing $f" >&2; missing=1; }
done
[[ -d "$NAND" ]] || { echo "error: missing NAND directory $NAND" >&2; missing=1; }
[[ $missing -eq 0 ]] || { echo "See reference/IPHONEOS.md." >&2; exit 1; }

rm -f "$MONITOR"

# Guest console to a file: without it a stall is unreadable, which is what made the
# 1G take several rounds to diagnose.
exec "$QEMU" \
  -M iPod-Touch,bootrom="$BOOTROM",nor="$NOR",nand="$NAND" \
  -cpu max \
  -m 2G \
  -monitor "unix:$MONITOR,server,nowait" \
  -serial "file:$HERE/ios-console.log" \
  -d unimp \
  "$@"
