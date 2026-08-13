#!/usr/bin/env bash
#
# Points QEMU at the absolute tablet instead of the relative mouse.
#
# Attaching `-device usb-tablet` is not enough on mac99: the machine also creates
# its own relative USB mouse, and QEMU keeps routing input to that one. `info mice`
# marks the active device with a '*'. This moves it.
#
# Safe to run at any time, including mid-install.
#
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
MONITOR="${CHEETAH_MONITOR:-$HERE/monitor.sock}"

if [[ ! -S "$MONITOR" ]]; then
  echo "error: no monitor socket at $MONITOR — is the VM running?" >&2
  exit 1
fi

strip() { python3 -c "
import re,sys
d=sys.stdin.buffer.read().decode('utf8','replace')
print(re.sub(r'\x1b\[[0-9;]*[A-Za-z]','',d).replace('\x1b',''))
"; }

index=$({ printf 'info mice\n'; sleep 1; } | nc -U "$MONITOR" 2>/dev/null | strip \
  | awk '/Tablet/ { for (i=1;i<=NF;i++) if ($i ~ /^#[0-9]+:?$/) { gsub(/[#:]/,"",$i); print $i; exit } }')

if [[ -z "${index:-}" ]]; then
  echo "error: no tablet listed — was the VM started without -device usb-tablet?" >&2
  exit 1
fi

{ printf 'mouse_set %s\n' "$index"; sleep 1; printf 'info mice\n'; sleep 1; } \
  | nc -U "$MONITOR" 2>/dev/null | strip | grep 'Mouse #' || true
