"""Optional owner-local question queue. No shell, public IRC or remote commands."""
import fcntl
import hmac
import json
import os
from pathlib import Path
import re
import secrets
import socket
import stat
import subprocess
import sys
import time

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE / "bubbles141"))
from recall import clean_input, BadInput

ROOT = Path.home() / ".bubbles-wake"
HEADER = b"From: bubbles@localhost\nTo: mod@localhost\nSubject: BubblesQuestion\n"


def private(path, kind):
    info = path.lstat()
    if not kind(info.st_mode) or info.st_uid != os.getuid() or info.st_mode & 0o077:
        raise PermissionError("Expected private owner path")


def setup():
    for path in (ROOT, ROOT / "mail", *(ROOT / "mail" / d for d in ("new", "cur", "tmp")),
                 ROOT / "answers"):
        path.mkdir(mode=0o700, exist_ok=True)
        private(path, stat.S_ISDIR)
    key = ROOT / "key"
    if not key.exists():
        with key.open("xb") as f:
            f.write(secrets.token_bytes(32))
    private(key, stat.S_ISREG)
    value = key.read_bytes()
    if len(value) != 32:
        raise ValueError
    return value


def mu(action, *args):
    return subprocess.run(["mu", action, "--muhome=" + str(ROOT / "mu"), *args],
                          capture_output=True, timeout=60, check=True).stdout


def enqueue(key, question):
    question = clean_input(question)
    if not question:
        raise BadInput
    uid = secrets.token_hex(16)
    body = json.dumps([uid, int(time.time()), question]).encode()
    tag = hmac.digest(key, body, "sha256").hex().encode()
    tmp = ROOT / "mail/tmp" / uid
    with tmp.open("xb") as f:
        f.write(HEADER + b"Message-ID: <" + uid.encode() + b"@localhost>\n\n" + tag + b"\n" + body)
    tmp.rename(ROOT / "mail/new" / uid)
    return uid


def verify(key, path):
    uid = path.name
    if path.parent != ROOT / "mail/new" or not re.fullmatch("[a-f0-9]{32}", uid):
        raise ValueError
    private(path, stat.S_ISREG)
    with path.open("rb") as f:
        raw = f.read(16385)
    header, sep, payload = raw.partition(b"\n\n")
    if not sep or len(raw) > 16384 or header != HEADER + b"Message-ID: <" + uid.encode() + b"@localhost>":
        raise ValueError
    tag, _, body = payload.partition(b"\n")
    if not hmac.compare_digest(tag, hmac.digest(key, body, "sha256").hex().encode()):
        raise ValueError
    ident, created, question = json.loads(body)
    if ident != uid or not 0 <= time.time() - created <= 86400:
        raise ValueError
    return clean_input(question)


def gate():
    # Use the normal downstream listener. Never put mail or answers on IRC.
    password = ROOT / "soju.pass"
    private(password, stat.S_ISREG)
    secret = password.read_bytes().removesuffix(b"\n")
    if not re.fullmatch(rb"[!-~]{1,200}", secret):
        raise ValueError
    endpoint = ROOT / "soju.sock"
    if not stat.S_ISSOCK(endpoint.lstat().st_mode) or endpoint.stat().st_uid != os.getuid():
        raise PermissionError
    with socket.socket(socket.AF_UNIX) as client:
        client.settimeout(5)
        client.connect(str(endpoint))
        handshake(client, secret)


def handshake(client, secret):
    nonce = secrets.token_hex(24).encode()
    client.sendall(b"PASS :" + secret + b"\r\nNICK bubbles\r\nUSER bubbles 0 * :Bubbles\r\n")
    ready = False
    deadline = time.monotonic() + 10
    with client.makefile("rb") as stream:
        for _ in range(128):
            line = stream.readline(2049)
            if not line.endswith(b"\r\n") or len(line) > 2048 or time.monotonic() > deadline:
                break
            parts = line[:-2].split()
            if parts[:1] == [b"PING"] and len(parts) == 2:
                client.sendall(b"PONG " + parts[1] + b"\r\n")
            elif len(parts) >= 3 and parts[0].startswith(b":"):
                if parts[1] in (b"464", b"465", b"ERROR"):
                    break
                if parts[1:3] == [b"001", b"bubbles"] and not ready:
                    ready = True
                    client.sendall(b"PING :" + nonce + b"\r\n")
                elif ready and parts[1] == b"PONG" and parts[-1].removeprefix(b":") == nonce:
                    return
    raise PermissionError("Missing authenticated soju receipt")


def process(key, path):
    question = verify(key, path)
    output = ROOT / "answers" / (path.name + ".json")
    if not output.exists():
        gate()
        if verify(key, path) != question:
            raise ValueError
        proc = subprocess.run([sys.executable, "-I", "-B", "-S", str(HERE / "indexxer_brain.py"),
                               "respond"], input=json.dumps({"question": question}), text=True,
                              capture_output=True, timeout=25, check=True)
        answer = json.loads(proc.stdout)
        if answer["status"] == "unavailable":
            raise RuntimeError("Local memory unavailable")
        tmp = output.with_suffix(".tmp")
        tmp.write_text(json.dumps(answer))
        tmp.replace(output)
    path.unlink()


def drain(key):
    with (ROOT / "lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        if not any((ROOT / "mail/new").iterdir()):
            return
        mu("index")
        for name in mu("find", "--fields=l", "subject:BubblesQuestion").splitlines()[:32]:
            try:
                path = Path(os.fsdecode(name))
                if path.exists():
                    process(key, path)
            except (BadInput, ValueError):
                print("Skipped invalid or missing entry", file=sys.stderr)


def listen(key, ip, mac):
    if not re.fullmatch(r"(?:[0-9a-fA-F]{2}:){5}[0-9a-fA-F]{2}", mac) or socket.inet_pton(socket.AF_INET, ip) == bytes(4):
        raise ValueError
    magic = b"\xff" * 6 + bytes.fromhex(mac.replace(":", "")) * 16
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as udp:
        udp.bind((socket.inet_ntoa(socket.inet_aton(ip)), 40009))
        after = 0
        while True:
            if udp.recv(103) == magic and time.monotonic() >= after:
                after = time.monotonic() + 30
                try:
                    drain(key)
                except (OSError, RuntimeError, subprocess.SubprocessError):
                    print("Queue paused, check mu, soju and local memory", file=sys.stderr)


if __name__ == "__main__":
    os.umask(0o077)
    key = setup()
    match sys.argv[1:]:
        case ["init"]:
            if (ROOT / "mu").exists():
                sys.exit("Existing mu directory preserved")
            mu("init", "--maildir=" + str(ROOT / "mail"))
        case ["queue"]:
            print(enqueue(key, input()))
        case ["once"]:
            drain(key)
        case ["listen", ip, mac]:
            listen(key, ip, mac)
        case _:
            sys.exit("Use init, queue, once or listen LOCAL_IPV4 MAC")
