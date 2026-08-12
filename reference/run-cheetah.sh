#!/usr/bin/env bash
#
# Boots Mac OS X 10.0 under QEMU as a *reference rig* — something to measure the
# real interface against, not something to ship. See reference/README.md.
#
#   ./reference/run-cheetah.sh              boot from the disk image
#   ./reference/run-cheetah.sh --install    boot from the install CD
#
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DISK="${CHEETAH_DISK:-$HERE/cheetah.qcow2}"
CD="${CHEETAH_CD:-$HERE/cheetah-install.iso}"
QEMU="${QEMU:-qemu-system-ppc}"

if ! command -v "$QEMU" >/dev/null 2>&1; then
  echo "error: $QEMU not found. Install it with: brew install qemu" >&2
  exit 1
fi

# mac99 emulates a Power Macintosh G4, the machine 10.0 actually ran on.
# via=pmu matters: 10.0 expects the PMU rather than CUDA and will hang without it.
COMMON=(
  -M mac99,via=pmu
  -cpu g4
  -m 1024
  -g 1024x768x32
  -device VGA,edid=on
  -rtc base=localtime
  -name "Mac OS X 10.0 (reference)"
)

if [[ "${1:-}" == "--install" ]]; then
  if [[ ! -f "$CD" ]]; then
    echo "error: no install media at $CD" >&2
    echo "Set CHEETAH_CD=/path/to/image.iso, or see reference/README.md." >&2
    exit 1
  fi
  if [[ ! -f "$DISK" ]]; then
    echo "Creating a blank 6 GB disk at $DISK"
    qemu-img create -f qcow2 "$DISK" 6G >/dev/null
  fi
  exec "$QEMU" "${COMMON[@]}" \
    -drive file="$DISK",format=qcow2,media=disk \
    -drive file="$CD",format=raw,media=cdrom \
    -boot d
fi

if [[ ! -f "$DISK" ]]; then
  echo "error: no disk image at $DISK" >&2
  echo "Run with --install first, or set CHEETAH_DISK. See reference/README.md." >&2
  exit 1
fi

exec "$QEMU" "${COMMON[@]}" \
  -drive file="$DISK",format=qcow2,media=disk \
  -boot c
