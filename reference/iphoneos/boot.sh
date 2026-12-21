#!/usr/bin/env bash
#
# Boots the iPod headless and returns once the home screen is drawn. Drive it with
# tap.py; stop it with: kill "$(cat "$RIG/qemu.pid")"
#
# Works on its own copy of the firmware in $RIG, so the dump is never written to.
# Every boot starts from the pristine pages.
#
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
RIG="${RIG:-$HERE/../firmware-rig}"
FIRMWARE="${IT_FIRMWARE:-$HERE/../firmware}"
QEMU="${IT_QEMU:-$HERE/../qemu-ios/build/qemu-system-arm-unsigned}"

mkdir -p "$RIG/fw"
cd "$RIG"
if [[ -f qemu.pid ]] && ps -p "$(cat qemu.pid)" -o comm= | grep -q qemu; then
  kill "$(cat qemu.pid)"
  sleep 1
fi

[[ -d fw/nand ]] || cp -Rc "$FIRMWARE/nand" fw/
/usr/bin/find fw/nand -name '*_new.page' -delete
cp -cf "$FIRMWARE/bootrom_s5l8900" "$FIRMWARE/iboot_204_n45ap.bin" "$FIRMWARE/nor_n45ap.bin" fw/
rm -f mon.sock qmp.sock

# The screen goes black when the iPod auto-locks: tap.py home wakes it.
nohup "$QEMU" \
  -M iPod-Touch,bootrom=fw/bootrom_s5l8900,iboot=fw/iboot_204_n45ap.bin,nand=fw/nand \
  -cpu max -m 1G -pflash fw/nor_n45ap.bin -display none \
  -monitor unix:mon.sock,server,nowait -qmp unix:qmp.sock,server,nowait \
  -serial file:ios-console.log > qemu.log 2>&1 &
echo $! > qemu.pid
sleep 6

python3 - <<'PY'
import os, socket, sys, time

monitor = socket.socket(socket.AF_UNIX)
monitor.connect('mon.sock')
start = time.time()
while time.time() - start < 70:
    monitor.sendall(f'screendump {os.getcwd()}/p.ppm\n'.encode())
    time.sleep(0.7)
    monitor.recv(9999)
    try:
        px = open('p.ppm', 'rb').read()[-460800:]
    except OSError:
        continue
    lit = lambda x, y: len(px) == 460800 and px[(y * 320 + x) * 3] > 40
    if lit(46, 439) and lit(130, 60):
        print(f'home screen up after {time.time() - start:.0f}s')
        sys.exit(0)
sys.exit('no home screen after 70s: see ios-console.log')
PY
