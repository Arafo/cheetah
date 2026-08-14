#!/usr/bin/env bash
#
# Boots an iPod Touch 1G under devos50/qemu-ios, as a reference rig for the mobile
# shell. Same purpose as run-cheetah.sh: something to measure, not something to ship.
#
#   ./reference/run-iphoneos.sh
#
# Requires firmware you supply yourself - see reference/IPHONEOS.md.
#
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
QEMU="${IT_QEMU:-$HERE/qemu-ios/build/qemu-system-arm}"
FW="${IT_FIRMWARE:-$HERE/firmware}"
MONITOR="${IT_MONITOR:-$HERE/monitor-ios.sock}"

BOOTROM="${IT_BOOTROM:-$FW/bootrom_s5l8900}"
IBOOT="${IT_IBOOT:-$FW/iboot_204_n45ap.bin}"
NOR="${IT_NOR:-$FW/nor_n45ap.bin}"
NAND="${IT_NAND:-$FW/nand}"

if [[ ! -x "$QEMU" ]]; then
  echo "error: emulator not built at $QEMU" >&2
  echo "Build it: see reference/IPHONEOS.md" >&2
  exit 1
fi

missing=0
for f in "$BOOTROM" "$IBOOT" "$NOR"; do
  [[ -f "$f" ]] || { echo "error: missing $f" >&2; missing=1; }
done
[[ -d "$NAND" ]] || { echo "error: missing NAND directory $NAND" >&2; missing=1; }

if [[ $missing -eq 1 ]]; then
  cat >&2 <<'EOF'

The firmware is not included and cannot be: it is Apple's copyrighted software,
extracted from an iPod Touch 1G IPSW. See reference/IPHONEOS.md for what is needed
and where each file comes from.
EOF
  exit 1
fi

rm -f "$MONITOR"

exec "$QEMU" \
  -M iPod-Touch,bootrom="$BOOTROM",iboot="$IBOOT",nand="$NAND" \
  -cpu max \
  -m 1G \
  -pflash "$NOR" \
  -monitor "unix:$MONITOR,server,nowait" \
  -serial "file:$HERE/ios-console.log" \
  -d unimp \
  "$@"
