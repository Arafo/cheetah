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
#
# NOT via=pmu. That flag is the reason the pointer does not work under 10.0 — the
# emaculation moderators are explicit that "mac99,via=pmu will not allow the mouse to
# work with OSX 10.0". Plain mac99 uses CUDA, whose ADB mouse 10.0 drives correctly.
# via=pmu is advice for later releases, and applying it here cost several rounds of
# chasing symptoms with USB tablets and input routing.
#
# CHEETAH_VIA=pmu restores it if a later release ever needs it.
COMMON=(
  -M "mac99${CHEETAH_VIA:+,via=$CHEETAH_VIA}"
  -cpu g4
  -m 1024
  -g 1024x768x32
  -rtc base=localtime
  -name "Mac OS X 10.0 (reference)"
  # A monitor socket makes screenshots scriptable: `screendump` over this beats
  # trying to capture a Cocoa window from the outside. See capture.sh.
  -monitor "unix:$MONITOR,server,nowait"
)

# Pointer.
#
# With plain mac99 the guest drives the ADB mouse and nothing extra is needed. A USB
# tablet is deliberately NOT attached by default: 10.0 predates absolute USB HID, so
# it cannot drive one, and having two pointing devices only confuses QEMU's routing.
#
# CHEETAH_MOUSE=tablet adds one anyway, for experimenting with later releases.
if [[ "${CHEETAH_MOUSE:-adb}" == "tablet" ]]; then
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
