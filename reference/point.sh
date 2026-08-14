#!/usr/bin/env bash
#
# Puts the guest's mouse pointer at an absolute screen position.
#
#   ./reference/point.sh 368 600            move there
#   ./reference/point.sh 368 600 --click    move there and click
#   ./reference/point.sh --rel 0 45         move by a relative offset, no seeking
#
# You cannot simply ask for a position: the ADB mouse is relative, and three
# separate things get in the way. All three were measured on this rig.
#
#   1. **Acceleration.** One `mouse_move 100 0` lands at 142. Ten moves of 10 land
#      at exactly 100, so travel in steps of 10.
#   2. **nc closes the socket at EOF** and QEMU drops whatever it has not read — a
#      110-command batch was landing about six of them. Hold the pipe open.
#   3. **ADB reports a 7-bit delta.** Moves sent faster than the guest polls get
#      coalesced into one packet and clamped, so a long batch arrives short rather
#      than long. Feeding one move per poll costs ~85% of the requested distance,
#      uniformly in both axes.
#
# Because that last loss is proportional, seeking converges: the pointer is drawn
# into the framebuffer, so find-cursor.ts reads back where it actually landed and
# the error shrinks geometrically.
#
# POINT_RADIUS narrows the search when desktop icons or a window sit within the
# default 260px box and the detector latches onto their text instead.
#
# **Aim at plain desktop.** The cursor is found by its black-under-white outline,
# and Dock tile labels are black text under white highlights, which the detector
# happily locks onto instead. Seek to a point above the Dock, then use `--rel` to
# drop straight down into a tile: a short relative move keeps the x you converged on.
#
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
MONITOR="${CHEETAH_MONITOR:-$HERE/monitor.sock}"
SHOT_NAME="_point"
SHOT="$HERE/shots/$SHOT_NAME.png"

# One move per ADB poll, down a single connection held open past the last write.
paced() {
  { while IFS= read -r c; do printf '%s\n' "$c"; sleep 0.03; done; sleep 1; } \
    | nc -U "$MONITOR" >/dev/null 2>&1 || true
}

steps() {
  local dx=$1 dy=$2 s
  while (( dx != 0 )); do
    if   (( dx >  10 )); then s=10; elif (( dx < -10 )); then s=-10; else s=$dx; fi
    printf 'mouse_move %d 0\n' "$s"; dx=$(( dx - s ))
  done
  while (( dy != 0 )); do
    if   (( dy >  10 )); then s=10; elif (( dy < -10 )); then s=-10; else s=$dy; fi
    printf 'mouse_move 0 %d\n' "$s"; dy=$(( dy - s ))
  done
}

click() {
  printf 'mouse_button 1\n' | nc -U "$MONITOR" >/dev/null 2>&1 || true
  sleep 0.25
  printf 'mouse_button 0\n' | nc -U "$MONITOR" >/dev/null 2>&1 || true
  sleep 0.8
}

if [[ "${1:-}" == "--rel" ]]; then
  steps "${2:?dx}" "${3:?dy}" | paced
  [[ "${4:-}" == "--click" ]] && click
  exit 0
fi

TARGET_X="${1:?usage: point.sh <x> <y> [--click] | point.sh --rel <dx> <dy> [--click]}"
TARGET_Y="${2:?y}"
CLICK="${3:-}"

locate() {
  "$HERE/capture.sh" "$SHOT_NAME" >/dev/null 2>&1
  node "$HERE/find-cursor.ts" "$SHOT" --near "$TARGET_X" "$TARGET_Y" --radius "${POINT_RADIUS:-260}" 2>/dev/null
}

printf 'mouse_move -4000 -4000\n' | nc -U "$MONITOR" >/dev/null 2>&1 || true
sleep 0.6
# Pre-compensate the opening travel for the ~85% response, so the first look is
# already close. Without this a tight POINT_RADIUS cannot see where it landed.
steps "$(( TARGET_X * 100 / 85 ))" "$(( TARGET_Y * 100 / 85 ))" | paced

cx=""; cy=""
for _ in $(seq 1 10); do
  read -r cx cy <<<"$(locate || true)"
  if [[ -z "${cx:-}" ]]; then
    echo "error: lost the pointer near ($TARGET_X, $TARGET_Y) — is it over plain desktop?" >&2
    exit 1
  fi
  dx=$(( TARGET_X - cx )); dy=$(( TARGET_Y - cy ))
  if (( dx >= -1 && dx <= 1 && dy >= -1 && dy <= 1 )); then
    echo "$cx $cy"
    [[ "$CLICK" == "--click" ]] && click
    exit 0
  fi
  steps "$dx" "$dy" | paced
done

echo "error: did not converge on ($TARGET_X, $TARGET_Y); last at $cx $cy" >&2
exit 1
