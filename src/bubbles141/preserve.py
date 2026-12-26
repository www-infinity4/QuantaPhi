"""Private, byte-preserving lab snapshots. No opening the live SQLite files."""
from contextlib import closing
import hashlib
import json
import os
from pathlib import Path
import re
import secrets
import shutil
import sqlite3
import stat
import tempfile
import time


class Stop(Exception):
    """Only fixed, non-sensitive messages may reach the terminal."""


def private(path):
    path.mkdir(mode=0o700, exist_ok=True)
    st = path.lstat()
    if not stat.S_ISDIR(st.st_mode) or st.st_uid != os.getuid() or st.st_mode & 0o077:
        raise Stop("Private destination must be an owned directory with mode 700.")
    return path


def inventory(root):
    """Never traverse a link. Compare file identities and times around every copy."""
    if not stat.S_ISDIR(root.lstat().st_mode):
        raise Stop("Expected a real lab directory.")
    entries = {}
    todo = [root]
    while todo:
        for p in todo.pop().iterdir():
            st = p.lstat()
            if stat.S_ISDIR(st.st_mode):
                todo.append(p)
                kind = "dir"
            elif stat.S_ISREG(st.st_mode):
                kind = "file"
            elif stat.S_ISLNK(st.st_mode):
                target = os.readlink(p)
                if os.path.isabs(target) or not p.resolve().is_relative_to(root):
                    raise Stop("External or absolute symlink found. No external data copied.")
                kind = "link"
            else:
                raise Stop("Special file in lab. Snapshot stopped without changing the lab.")
            entries[str(p.relative_to(root))] = (
                kind, stat.S_IMODE(st.st_mode), st.st_size, st.st_dev, st.st_ino,
                st.st_mtime_ns, st.st_ctime_ns)
    return entries


def digest(path):
    h = hashlib.sha256()
    with open(
            path, "rb", opener=lambda p, f: os.open(p, f | os.O_NOFOLLOW)) as src:
        while chunk := src.read(1024 * 1024):
            h.update(chunk)
    return h.hexdigest()


def manifest(root, entries):
    data = {}
    for name, (kind, mode, *_) in entries.items():
        p = root / name
        value = digest(p) if kind == "file" else os.readlink(p) if kind == "link" else None
        data[name] = [kind, mode, value]
    return data


def copy_exact(src, dest):
    before = inventory(src)
    need = sum(s[2] for s in before.values() if s[0] == "file")
    peak = max((s[2] for s in before.values() if s[0] == "file"), default=0)
    if shutil.disk_usage(dest).free < need + 2 * peak + 32 * 1024**2:
        raise Stop("Insufficient private storage for the snapshot and integrity checks.")
    for name, (kind, mode, *_) in before.items():
        a, b = src / name, dest / name
        if kind == "dir":
            b.mkdir(mode=0o700)
        elif kind == "link":
            b.symlink_to(os.readlink(a))
        else:
            with open(a, "rb", opener=lambda p, f: os.open(p, f | os.O_NOFOLLOW)) as r, b.open("xb") as w:
                shutil.copyfileobj(r, w, length=1024 * 1024)
                w.flush()
                os.fsync(w.fileno())
            shutil.copystat(a, b, follow_symlinks=False)
    for name in reversed(before):
        if before[name][0] == "dir":
            shutil.copystat(src / name, dest / name, follow_symlinks=False)
    original = manifest(src, before)
    if inventory(src) != before:
        raise Stop("Lab changed during backup. Retry during a quiet interval.")
    if manifest(dest, inventory(dest)) != original:
        raise Stop("Copy verification failed. Original lab untouched.")
    return original


def check_databases(root, data, scratch):
    """Replay WAL only in disposable copies. Keep the original bytes, including SHM."""
    count = 0
    totals = {"memories": "unknown", "associations": "unknown"}
    queries = {"atomic_memory.db": ("memories", "SELECT count(*) FROM memory"),
               "unified_index.db": ("associations", "SELECT count(*) FROM terms")}
    for name, (kind, _, _) in data.items():
        if kind != "file":
            continue
        p = root / name
        with p.open("rb") as f:
            header = f.read(16)
        if header != b"SQLite format 3\0":
            if not header and p.name in {"atomic_memory.db", "unified_index.db", "logic.db"}:
                raise Stop("A core database is empty. No install.")
            if p.suffix.lower() in {".sqlite", ".db", ".sqlite3"} and header:
                raise Stop("Unrecognized database header. No install.")
            continue
        with tempfile.TemporaryDirectory(dir=scratch) as tmp:
            clone = Path(tmp) / "test.db"
            shutil.copyfile(p, clone)
            for suffix in ("-wal", "-journal"):
                if name + suffix in data:
                    if data[name + suffix][0] != "file":
                        raise Stop("Invalid SQLite companion.")
                    shutil.copyfile(root / (name + suffix), str(clone) + suffix)
            wal = Path(str(clone) + "-wal")
            if wal.exists() and wal.stat().st_size:
                with wal.open("rb") as f:
                    raw = f.read(32)
                if len(raw) < 32 or int.from_bytes(raw[:4], "big") not in (0x377F0682, 0x377F0683):
                    raise Stop("Invalid WAL header. No install.")
            with closing(sqlite3.connect(clone, timeout=3)) as db:
                db.execute("PRAGMA trusted_schema=OFF")
                if db.execute("PRAGMA integrity_check").fetchall() != [("ok",)]:
                    raise Stop("SQLite integrity check failed. No install.")
                if name in queries:
                    label, query = queries[name]
                    try:
                        totals[label] = db.execute(query).fetchone()[0]
                    except sqlite3.OperationalError:
                        pass  # Different schema. Do not guess a table or create one.
            count += 1
    print("SNAPSHOT   memories={memories}   associations={associations}".format(**totals), flush=True)
    return count


def snapshot(home, store):
    lab = home / "omni-index-lab"
    if not lab.is_dir() or not (lab / "bubbles_unified.py").is_file():
        raise Stop("Cannot find ~/omni-index-lab/bubbles_unified.py.")
    name = time.strftime("%Y%m%dT%H%M%SZ", time.gmtime()) + "-" + secrets.token_hex(5)
    out = store / name
    out.mkdir(mode=0o700)
    root = out / "lab"
    root.mkdir(mode=0o700)
    try:
        data = copy_exact(lab, root)
        encoded = json.dumps(data, sort_keys=True, ensure_ascii=True).encode("ascii")
        with (out / "manifest.json").open("xb") as f:
            f.write(encoded)
            f.flush()
            os.fsync(f.fileno())
        if json.loads((out / "manifest.json").read_bytes()) != data:
            raise Stop("Manifest readback failed.")
    except BaseException:
        shutil.rmtree(out, ignore_errors=True)
        raise
    print(f"COPY MATCHED   ID={name}   entries={len(data)}", flush=True)
    print("MANIFEST SHA256", hashlib.sha256(encoded).hexdigest(), flush=True)
    count = check_databases(root, data, out)
    print(f"BACKUP OK   SQLite={count}", flush=True)
    return name


def verify(home, store, name, restore=False):
    if not re.fullmatch(r"[0-9]{8}T[0-9]{6}Z-[0-9a-f]{10}", name or ""):
        raise Stop("Use a backup ID printed by Script 141.")
    folder = store / name
    if folder.is_symlink() or (folder / "manifest.json").is_symlink():
        raise Stop("Invalid backup path.")
    encoded = (folder / "manifest.json").read_bytes()
    data = json.loads(encoded)
    src = folder / "lab"
    if manifest(src, inventory(src)) != data:
        raise Stop("Backup contents differ from the manifest.")
    count = check_databases(src, data, store)
    print(f"VERIFY OK   entries={len(data)}   SQLite={count}")
    print("MANIFEST SHA256", hashlib.sha256(encoded).hexdigest())
    if restore:
        dest = home / ("omni-index-lab-restored-" + name)
        if os.path.lexists(dest):
            raise Stop("Restore destination already exists. No files replaced.")
        dest.mkdir(mode=0o700)
        try:
            if copy_exact(src, dest) != data:
                raise Stop("Restored bytes did not match.")
        except BaseException:
            shutil.rmtree(dest, ignore_errors=True)
            raise
        print("RESTORE OK   ~/" + dest.name)
