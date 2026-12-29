#!/data/data/com.termux/files/usr/bin/bash
set -eu
if [ "$#" -gt 1 ]; then echo "Choose one action" >&2; exit 2; fi
mode=${1---chat}
case "$mode" in
  --chat|--backup-live|--check-replicas) ;;
  --network-check)
    exec python3 -I -B -S - <<'CHECK'
import secrets
import shutil
import socket
import subprocess

# Only a disposable IPv4 loopback socket. Never send a real queue trigger.
def check():
    for label, command in (("busybox nc", ["busybox", "nc"]), ("nc", ["nc"]),
                           ("python", [])):
        if command and not shutil.which(command[0]):
            continue
        token = secrets.token_hex(16).encode()
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as rx:
            rx.bind(("127.0.0.1", 0))
            addr = rx.getsockname()
            rx.settimeout(0.6)
            try:
                if command:
                    run = subprocess.run(command + ["-u", "-w", "1", addr[0], str(addr[1])],
                                         input=token, stdout=subprocess.DEVNULL,
                                         stderr=subprocess.DEVNULL, timeout=3)
                    if run.returncode:
                        continue
                else:
                    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as tx:
                        tx.sendto(token, addr)
                data, peer = rx.recvfrom(128)
                if peer[0] == addr[0] and data == token:
                    print("PASS  UDP loopback via", label)
                    return
            except (OSError, subprocess.TimeoutExpired):
                continue
    raise SystemExit("BLOCKED  No verified UDP loopback sender")

for name in ("busybox", "nc", "wol", "mu", "soju", "sojuctl", "mod"):
    print(name, "found" if shutil.which(name) else "absent")
try:
    check()
except OSError:
    raise SystemExit("BLOCKED  Local UDP socket unavailable")
CHECK
    ;;
  *) echo "Unknown action" >&2; exit 2 ;;
esac
umask 077
cd "$HOME"
PIN=293b78fdaffc79d99536455501c51dfbb5f14edb
D=$(mktemp -d "$HOME/.indexxer-2110.XXXXXXXX")
cd "$D"
export GH_PROMPT_DISABLED=1
echo "BLUE  Staging Bubbles Indexxer in a new private directory"
python3 -I -B -S - <<'PY'
import sys
if sys.version_info < (3,10):
    sys.exit("RED  Python 3.10+ required")
PY
cat >manifest.txt <<'HASHES'
a5477d90b315903407a47124212853c835a5b543df50a04015adf8432b09a86a  brain/bubbles_color_builder.py
b5b21659884449b6cc4f061f325c7999ec5afd6fbd05a09afb869dcd29c67ff2  tools/omni_backup/phone_check.py
bd389841ed8be515bab852feef0782e994cfc0c123ffa3f4c0ea9bcee5a59b75  tools/omni_backup/test_phone_check.py
3e2bd1196817e6fc4f3eae9cff1ac38aba050f9f3cec1175bfc2e529a57cbfe1  src/indexxer_brain.py
1dac9e020c03cf20c1942c4ba8026a8ff579da409499b536d3cf576d90c2657f  src/infinity_runtime.py
e71b5943175c8b782a55c44e326ef59658b6a00c83f41b0663e90d1c1ed243c4  src/indexxer.py
ebfcb6db7fd10691c12553ce46cd3242e275914afc9896320773a5f8986b3ea3  src/bubbles141/__main__.py
216ae0b9ba171e74784f1f961f082357032c8e227c3c0951f02ca698c9729c72  src/bubbles141/bubbles_141.py
97def4cf0e472fa10a210d8c18377d5b857bf844b93df8d6495fe277006da491  src/bubbles141/engine.py
d2c016a8b85d7b0023cebaaca93ed42a11a5bf673b5843b5e022ccd8ccb4d85c  src/bubbles141/recall.py
0a3e9545b38a08e4c8d6b0442fa264344f5002add22b0e0bb7dca669fa83c27b  src/bubbles141/preserve.py
96e7ecb1e9178d8f0b7c0527b4ecc2f45e2dd841f7914e2d904ceccf55a4e030  src/test/test_indexxer_brain.py
b25949bc4cc04ee3ee263a5fdead5c3a99cb75e29eb3d8caaff99ff23d0835ce  tools/omni_backup/omni_backup.py
fc0d1db281ed6be42f72e9a8bf2fbf4d38255396ac419a7dc3dd23431c288dc9  tools/omni_backup/test_omni_backup.py
25338e10fb39b28873b1c720af7662704d4f1d9f011635e6c9ad70b04c4f4773  src/indexxer_wake.py
7fd22de286ea4f87c542bce910336011a471fb51fea8cc724ea40699e02751b2  src/test/test_indexxer_wake.py
HASHES
while read -r digest file; do
  mkdir -p "$(dirname "$file")"
  timeout 45 gh api -H 'Accept: application/vnd.github.raw+json' "repos/www-infinity4/QuantaPhi/contents/$file?ref=$PIN" > "$file"
done < manifest.txt
sha256sum -c manifest.txt
echo "PINK  Testing offline answers and the color builder"
python3 -B -m unittest discover -s src/test -p 'test_indexxer*.py'
case "$mode" in
  --check-replicas|--backup-live)
    (cd tools/omni_backup && python3 -B -m unittest test_omni_backup test_phone_check > "$D/recovery.log" 2>&1) ||
      { echo "RED  Recovery prerequisites failed"; exit 1; }
    if [ "$mode" = --check-replicas ]; then
      exec timeout 60 python3 -B tools/omni_backup/phone_check.py
    fi
    if [ ! -d "$HOME/omni-index-lab" ] || [ -L "$HOME/omni-index-lab" ]; then
      echo "RED  Original lab unavailable"; exit 1
    fi
    python3 -I -B -S src/bubbles141 backup-live > capture.log
    grep -q '^BACKUP OK ' capture.log || { echo "RED  Missing completion receipt"; exit 1; }
    ID=$(awk '/^SNAPSHOT MATCHED / {print $3}' capture.log)
    [[ "$ID" =~ ^ID=[0-9]{8}T[0-9]{6}Z-[0-9a-f]{10}$ ]] || exit 1
    python3 -I -B -S src/bubbles141 verify "${ID#ID=}" > verify.log
    grep -q '^VERIFY OK ' verify.log || exit 1
    cat capture.log verify.log
    exit 0
    ;;
esac
echo "BLACK  Recovery and live backup skipped"
echo "BLACK  Private GitHub data backup and physical independence unverified. No private upload."
echo "REOPEN  bash $D/chat"
printf '%s\n' 'cd "$(dirname "$0")" || exit 1' 'exec python3 -I -B -S src/indexxer_brain.py responses' > chat
echo 'Bubbles answers from Indexxer. Try What is 15 percent of 80? /reset clears topic. /exit quits.'
echo "OWNER BUILDER  cd $D && python3 -I -B -S src/indexxer_brain.py chat"
echo "OPTIONAL QUEUE  cd $D && python3 -I -B -S src/indexxer_wake.py init"
bash chat
