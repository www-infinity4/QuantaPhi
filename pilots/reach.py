"""Synthetic, local SQLite pilot. Call only from a trusted receipt verifier."""
from datetime import datetime, timezone
from pathlib import Path


def setup(db):
    db.executescript(Path(__file__).with_suffix('.sql').read_text())


def record(db, *, consent, human, occurred, event, visitor, card, kind, verified_receipt=None):
    if consent is not True or human is not True:
        return False
    if not all((event, visitor, card)) or occurred.tzinfo is None:
        return False
    if kind in ('like', 'comment', 'share') and not verified_receipt:
        return False
    if kind in ('view', 'share_tap'):
        verified_receipt = None
    day = occurred.astimezone(timezone.utc).date().isoformat()
    with db:
        return db.execute('INSERT INTO events VALUES (?,?,?,?,?,?) ON CONFLICT DO NOTHING',
                          (day, event, visitor, card, kind, verified_receipt)).rowcount == 1
