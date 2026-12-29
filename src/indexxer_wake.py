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


def credential(name):
    path = ROOT / name
    private(path, stat.S_ISREG)
    value = path.read_bytes().removesuffix(b"\n")
    if not re.fullmatch(rb"[!-~]{1,200}", value):
        raise PermissionError("Invalid downstream credential")
    return value


def gate():
    endpoint = ROOT / "soju.sock"
    info = endpoint.lstat()
    if not stat.S_ISSOCK(info.st_mode) or info.st_uid != os.getuid():
        raise PermissionError
    with socket.socket(socket.AF_UNIX) as sender, socket.socket(socket.AF_UNIX) as receiver:
        for client in (sender, receiver):
            client.settimeout(5)
            client.connect(str(endpoint))
        cross(sender, receiver, credential("soju.pass"), credential("modcore.pass"))


def expect(client, stream, pattern, deadline):
    for _ in range(128):
        left = deadline - time.monotonic()
        if left <= 0:
            break
        client.settimeout(min(left, 5))
        line = stream.readline(2049)
        if len(line) > 2048 or not line.endswith(b"\r\n"):
            break
        frame = line[:-2]
        if re.fullmatch(pattern, frame):
            return
        if re.fullmatch(rb"PING :?[^\x00\r\n ]+", frame):
            client.sendall(b"PONG " + frame[5:] + b"\r\n")
        elif re.match(rb"(?::\S+ )?(?:ERROR|4[0-9]{2}|5[0-9]{2}) ", frame):
            break
    raise PermissionError("Missing paired IRC delivery receipt")


def cross(sender, receiver, sender_pass, receiver_pass):
    # Independent sessions on one private upstream. No question, path, or
    # queue identifier leaves this process. Never dispatch IRC text.
    deadline = time.monotonic() + 15
    with sender.makefile("rb") as a, receiver.makefile("rb") as b:
        for client, stream, nick, password in (
                (sender, a, b"bubbles", sender_pass),
                (receiver, b, b"modcore", receiver_pass)):
            client.sendall(b"PASS :" + password + b"\r\nNICK " + nick +
                           b"\r\nUSER " + nick + b"/mod-core 0 * :Local check\r\n")
            expect(client, stream, rb":\S+ 001 " + nick + rb" .*", deadline)
        nonce = secrets.token_hex(24).encode()
        request = b"PRIVMSG modcore :CHECK " + nonce
        sender.sendall(request + b"\r\n")
        expect(receiver, b, rb":bubbles![^ @]+@\S+ " + request, deadline)
        ack = b"PRIVMSG bubbles :ACK " + nonce
        receiver.sendall(ack + b"\r\n")
        expect(sender, a, rb":modcore![^ @]+@\S+ " + ack, deadline)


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
        case ["probe"]:
            gate()
            print("PASS bubbles -> modcore CHECK and modcore -> bubbles ACK")
        case ["once"]:
            drain(key)
        case ["listen", ip, mac]:
            listen(key, ip, mac)
        case _:
            sys.exit("Use init, queue, probe, once or listen LOCAL_IPV4 MAC")
