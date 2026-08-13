#!/usr/bin/env bash
#
# Boots Mac OS X 10.0 under QEMU as a *reference rig* — something to measure the
# real interface against, not something to ship. See reference/README.md.
#
#   ./reference/run-cheetah.sh              boot from the disk image
#   ./reference/run-cheetah.sh --install    boot from the install CD
#   ./reference/run-cheetah.sh --headless   no window; drive it over VNC/monitor
#
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DISK="${CHEETAH_DISK:-$HERE/cheetah.qcow2}"
CD="${CHEETAH_CD:-$HERE/cheetah-install.iso}"
QEMU="${QEMU:-qemu-system-ppc}"
MONITOR="${CHEETAH_MONITOR:-$HERE/monitor.sock}"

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
  -rtc base=localtime
  -name "Mac OS X 10.0 (reference)"
  # A monitor socket makes screenshots scriptable: `screendump` over this beats
  # trying to capture a Cocoa window from the outside. See capture.sh.
  -monitor "unix:$MONITOR,server,nowait"
)

# Pointer. The mac99 default is an ADB mouse, which is *relative*: QEMU has to grab
# the pointer and the guest cursor drifts out of sync with the host one. A USB
# tablet reports absolute coordinates instead, so the two stay locked together and
# no grabbing is needed. Set CHEETAH_MOUSE=adb to fall back if 10.0 refuses it.
if [[ "${CHEETAH_MOUSE:-tablet}" == "tablet" ]]; then
  COMMON+=(-device usb-tablet)
fi

MODE=("${1:---boot}")
if [[ "${1:-}" == "--headless" || "${2:-}" == "--headless" ]]; then
  COMMON+=(-display none -vnc :1)
fi

rm -f "$MONITOR"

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
  # OpenBIOS needs telling which blessed partition to boot; an Apple install CD
  # will not boot from a bare `-boot d`.
  exec "$QEMU" "${COMMON[@]}" \
    -drive file="$DISK",format=qcow2,media=disk,index=0 \
    -drive file="$CD",format=raw,media=cdrom,index=1 \
    -boot d \
    -prom-env 'auto-boot?=true' \
    -prom-env 'boot-device=cd:,\\:tbxi' \
    -prom-env 'boot-args=-v'
fi

if [[ ! -f "$DISK" ]]; then
  echo "error: no disk image at $DISK" >&2
  echo "Run with --install first, or set CHEETAH_DISK. See reference/README.md." >&2
  exit 1
fi

exec "$QEMU" "${COMMON[@]}" \
  -drive file="$DISK",format=qcow2,media=disk \
  -boot c \
  -prom-env 'auto-boot?=true' \
  -prom-env 'boot-device=hd:,\\:tbxi'
