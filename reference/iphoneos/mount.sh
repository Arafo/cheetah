#!/usr/bin/env bash
#
# Rebuilds the iPod's system volume from the NAND dump and mounts it read-only.
#
#   ./reference/iphoneos/mount.sh          mounts at $RIG/mnt
#   hdiutil detach "$RIG/mnt"              when finished
#
# The system partition is laid out plainly: logical page N lives in bank N % 8 at page
# 25856 + N / 8, so no FTL is needed. Pages an emulator run wrote (_new) are ignored.
#
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
RIG="${RIG:-$HERE/../firmware-rig}"
NAND="${IT_NAND:-$HERE/../firmware/nand}"

mkdir -p "$RIG/mnt"
python3 - "$NAND" "$RIG/root.dmg" <<'PY'
import os, sys

nand, out = sys.argv[1:]
BASE, DATA = 25856, 2048
GPT = 3  # pages of partition table before the volume starts

with open(out, 'wb') as image:
    for bank in range(8):
        for name in os.listdir(f'{nand}/bank{bank}'):
            stem, ext = os.path.splitext(name)
            if ext != '.page' or not stem.isdigit() or not BASE <= int(stem) < 100000:
                continue
            index = (int(stem) - BASE) * 8 + bank - GPT
            if index < 0:
                continue
            with open(f'{nand}/bank{bank}/{name}', 'rb') as page:
                image.seek(index * DATA)
                image.write(page.read(DATA))
PY
hdiutil attach -readonly -nobrowse -noverify -mountpoint "$RIG/mnt" \
  -imagekey diskimage-class=CRawDiskImage "$RIG/root.dmg"
