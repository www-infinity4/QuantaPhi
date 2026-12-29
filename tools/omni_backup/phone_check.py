"""Read an optional owner-only ~/.bubbles-141/replica-check.json.
Fields: pin (trusted snapshot ID), key_file (absolute path), peers
(three absolute directory paths in A/B/C order). Never print values.
"""
import json
import os
from pathlib import Path
import stat
from tempfile import TemporaryDirectory
from cryptography.exceptions import InvalidTag
import omni_backup as backup


def verify_pairs(pin, key, peers):
    if len(key) != 32:
        raise ValueError
    backup.validate(peers)
    count = 0
    with TemporaryDirectory() as empty:
        for omitted in range(3):
            pair = list(peers)
            pair[omitted] = Path(empty)
            try:
                backup.recover(pin, key, pair)
            except (ValueError, InvalidTag, OSError):
                continue
            count += 1
    return count


def private_file(path):
    st = path.lstat()
    if not stat.S_ISREG(st.st_mode) or st.st_uid != os.getuid() or st.st_mode & 0o077:
        raise ValueError
    return path


def main():
    config = Path.home() / ".bubbles-141/replica-check.json"
    if not config.exists():
        print("ORANGE  No replica-check.json. Existing network recovery untested.")
        return 2
    obj = json.loads(backup.read(private_file(config), 8192))
    key = Path(obj["key_file"])
    peers = [Path(p) for p in obj["peers"]]
    if not all(p.is_absolute() for p in [key, *peers]):
        raise ValueError
    n = verify_pairs(obj["pin"], backup.read(private_file(key), 32), peers)
    print(("GREEN" if n == 3 else "ORANGE" if n else "RED"),
          " Existing snapshot recovery pairs", n, "of 3. Device independence unverified.")
    return 0 if n == 3 else 1


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except Exception:
        raise SystemExit("RED  Check private configuration and storage locally.")
