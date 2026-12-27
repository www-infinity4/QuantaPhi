import json
import hashlib
import pathlib
import subprocess
import sys
import time
import sqlite3
import fcntl

HOME = pathlib.Path.home()
BASE = HOME / ".omni-builder"
INCOMING = BASE / "incoming"
ROOT = HOME / "QuantaPhi"
ENGINE = HOME / "BubblesOS/brain/bubbles_color_builder.py"

INCOMING.mkdir(parents=True, exist_ok=True)

lock = open(BASE / "live-builder.lock", "w")
try:
    fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
except BlockingIOError:
    sys.exit("Builder already running")

db = sqlite3.connect(BASE / "engineering-live.db")
db.execute("""
CREATE TABLE IF NOT EXISTS receipts(
    digest TEXT PRIMARY KEY,
    name TEXT,
    status TEXT,
    created REAL
)
""")
db.commit()

def show(color, message):
    colors = {
        "RED":31, "GREEN":32, "YELLOW":33,
        "BLUE":34, "PINK":35, "PURPLE":95,
        "BLACK":37
    }
    print(
        f"\033[{colors.get(color,37)}m"
        f"[{color}] {message}\033[0m",
        flush=True
    )

def receipt(digest, name, status):
    db.execute(
        "INSERT OR REPLACE INTO receipts VALUES(?,?,?,?)",
        (digest, name, status, time.time())
    )
    db.commit()

show("GREEN", "BUBBLES LIVE ENGINEERING")
show("BLUE", f"Repository: {ROOT}")
show("BLUE", f"Incoming jobs: {INCOMING}")
show("YELLOW", "Continuous execution enabled")

waiting = False

while True:
    worked = False

    for file in sorted(INCOMING.glob("*.json")):
        try:
            raw = file.read_bytes()
            job = json.loads(raw)
            if not isinstance(job, dict):
                continue

            canonical = json.dumps(
                job, sort_keys=True
            ).encode()

            digest = hashlib.sha256(canonical).hexdigest()

            if db.execute(
                "SELECT 1 FROM receipts WHERE digest=?",
                (digest,)
            ).fetchone():
                continue

            edit = job.get("edit")
            test = job.get("test")

            if not isinstance(edit, dict) or not test:
                show("YELLOW", f"Incomplete job: {file.name}")
                receipt(digest, file.name, "incomplete")
                continue

            worked = True
            waiting = False

            show("RED", job.get("action", file.name))
            show("GREEN", f"Target: {edit.get('path')}")

            queue = BASE / "active-job.json"
            queue.write_text(json.dumps([job]))

            result = subprocess.run(
                [
                    sys.executable, "-u", str(ENGINE),
                    "--root", str(ROOT),
                    "--queue", str(queue),
                    "--apply",
                    "--max-jobs", "1"
                ],
                stdout=subprocess.PIPE,
                stderr=subprocess.STDOUT,
                text=True,
                timeout=900
            )

            print(result.stdout, flush=True)

            status = "review-required"

            if "receipt sealed: applied" in result.stdout:
                status = "applied"
            elif "rolled-back" in result.stdout.lower():
                status = "rolled-back"
            elif "blocked-" in result.stdout.lower():
                status = "blocked"

            receipt(digest, file.name, status)
            show("BLACK", f"{file.name}: {status}")

        except Exception as error:
            show("PINK", f"{file.name}: {error}")
            time.sleep(1)

    if not worked:
        if not waiting:
            show("BLUE", "Waiting for complete engineering jobs")
            waiting = True
        time.sleep(2)
