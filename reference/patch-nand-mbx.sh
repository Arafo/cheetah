#!/usr/bin/env bash
#
# Makes SpringBoard start with LK_ENABLE_MBX2D=0, so LayerKit renders in software
# instead of trying to initialise OpenGL ES on the unimplemented MBX GPU.
#
# Without this the iPod Touch 1G boots to a black screen below the status bar, with
# "LayerKit: OpenGLES can't init: 0x3003" on the guest console. Upstream issue #29.
#
# The NAND ships with two versions of SpringBoard's launchd plist — the FTL keeps old
# and new copies of a logical page — and only one of them carries the environment
# variable. This copies the data from the version that has it over the version that
# does not, leaving each page's 64-byte spare area untouched.
#
# Safe to re-run. Originals are kept as .page.orig.
#
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
NAND="${IT_NAND:-$HERE/firmware/nand}"

[[ -d "$NAND" ]] || { echo "error: no NAND at $NAND" >&2; exit 1; }

python3 - "$NAND" <<'PY'
import sys, os, glob, re, shutil

nand = sys.argv[1]
KEY = b"LK_ENABLE_MBX2D"
DATA = 2048          # bytes per page, excluding the 64-byte spare area
VALUE = b"\x51\x30"  # bplist: ASCII string, length 1, "0"

pages = []
for path in glob.glob(os.path.join(nand, "bank*", "*.page")):
    with open(path, "rb") as f:
        blob = f.read()
    if blob[:6] != b"bplist" or KEY not in blob:
        continue
    i = blob.find(KEY) + len(KEY)
    pages.append((path, blob, blob[i:i + 2] == VALUE))

if not pages:
    sys.exit("no SpringBoard plist pages found in the NAND")

good = [p for p in pages if p[2]]
bad = [p for p in pages if not p[2]]

print(f"SpringBoard plist pages: {len(pages)}")
for path, _, ok in pages:
    print(f"  {'has' if ok else 'MISSING'} LK_ENABLE_MBX2D=0  {os.path.relpath(path, nand)}")

if not good:
    sys.exit("\nno page carries the value; this patch cannot source it")
if not bad:
    print("\nEvery copy already carries it — nothing to do.")
    sys.exit(0)

source = good[0][1][:DATA]
for path, blob, _ in bad:
    if not os.path.exists(path + ".orig"):
        shutil.copy2(path, path + ".orig")
    # Keep this page's own spare area: it holds the FTL mark.
    with open(path, "wb") as f:
        f.write(source + blob[DATA:])
    print(f"\npatched {os.path.relpath(path, nand)} (backup at {os.path.basename(path)}.orig)")
PY
