#!/usr/bin/env bash
#
# Screenshots the running reference VM through QEMU's monitor socket.
#
#   ./reference/capture.sh                  -> reference/shots/<timestamp>.png
#   ./reference/capture.sh finder-column    -> reference/shots/finder-column.png
#
# Going through the monitor beats capturing the Cocoa window from outside: it
# grabs the guest framebuffer exactly, with no window chrome, scaling or colour
# management in the way - which matters when the whole point is reading pixels.
#
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
MONITOR="${CHEETAH_MONITOR:-$HERE/monitor.sock}"
SHOTS="$HERE/shots"
NAME="${1:-$(date +%Y%m%d-%H%M%S)}"

if [[ ! -S "$MONITOR" ]]; then
  echo "error: no monitor socket at $MONITOR - is the VM running?" >&2
  exit 1
fi

mkdir -p "$SHOTS"
PPM="$SHOTS/$NAME.ppm"
PNG="$SHOTS/$NAME.png"

# QEMU's screendump writes PPM; sips turns it into something sample.ts can read.
printf 'screendump %s\n' "$PPM" | nc -U "$MONITOR" >/dev/null 2>&1 || {
  echo "error: could not talk to the monitor socket" >&2
  exit 1
}

for _ in $(seq 1 40); do
  [[ -s "$PPM" ]] && break
  sleep 0.1
done

if [[ ! -s "$PPM" ]]; then
  echo "error: screendump produced nothing" >&2
  exit 1
fi

sips -s format png "$PPM" --out "$PNG" >/dev/null 2>&1
rm -f "$PPM"
echo "$PNG"
