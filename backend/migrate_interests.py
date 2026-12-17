"""Preview by default. Apply with --apply --backup PATH to a new backup file."""
import argparse
import sqlite3
from contextlib import closing
from pathlib import Path

from interests import normalize_csv


def migrate(path, backup=None):
    uri = path.resolve().as_uri()
    mode = "rw" if backup else "ro"
    with closing(sqlite3.connect(f"{uri}?mode={mode}", uri=True)) as db, db:
        if backup:
            db.execute("BEGIN IMMEDIATE")
        changes = []
        for tour_id, raw in db.execute("SELECT id, interests FROM tours ORDER BY id"):
            normalized = normalize_csv(raw)
            if normalized != raw:
                changes.append((normalized, tour_id))
        if backup and changes:
            # A separate reader snapshots the database while other writers are blocked.
            backup.touch(mode=0o600, exist_ok=False)
            with closing(sqlite3.connect(uri + "?mode=ro", uri=True)) as reader, \
                    closing(sqlite3.connect(backup)) as target:
                reader.backup(target)
                if target.execute("PRAGMA integrity_check").fetchone() != ("ok",):
                    raise RuntimeError("Backup integrity check failed")
            db.executemany("UPDATE tours SET interests = ? WHERE id = ?", changes)
        return [tour_id for _, tour_id in changes]


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--db", type=Path, default=Path(__file__).with_name("trip4u.db"))
    parser.add_argument("--apply", action="store_true")
    parser.add_argument("--backup", type=Path)
    args = parser.parse_args()
    if args.apply != bool(args.backup):
        parser.error("Specify --apply and --backup together")
    ids = migrate(args.db, args.backup)
    print("Updated" if args.apply else "Would update", len(ids), "tours:", ids)
