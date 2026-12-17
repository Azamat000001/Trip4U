"""Offline, opt-in SQLite migration. No writes without --backup."""
import argparse
import sqlite3
from contextlib import closing
from pathlib import Path

from catalog_text import FIELDS, LANGS, destination_text, tour_text
from seed_data import TOURS


def changes(db):
    missing, updates = [], []
    seeds = {item["title"]: item for item in TOURS}
    for table, fields in FIELDS.items():
        existing = {r["name"] for r in db.execute(f"PRAGMA table_info({table})")}
        if not existing:
            raise ValueError(f"Missing {table}. Use seed_data.py for a new database.")
        missing.extend((table, f"{field}_{lang}") for field in fields for lang in LANGS
                       if f"{field}_{lang}" not in existing)
        if table == "destinations":
            rows = db.execute("SELECT * FROM destinations")
        else:
            rows = db.execute("""SELECT t.*, c.name AS company_name, d.name AS destination_name
                               FROM tours t JOIN companies c ON t.company_id=c.id
                               JOIN destinations d ON t.destination_id=d.id""")
        for row in rows:
            if table == "destinations":
                if row["description"] is not None or row["region"] is not None:
                    continue
                values = destination_text(row["name"])
            else:
                seed = seeds.get(row["title"])
                if not seed or any(row[k] != seed[k] for k in (
                        "company_name", "destination_name", "description", "departure_location",
                        "duration_days", "price_kgs")):
                    continue
                values = tour_text(seed)
            empty = {k: v for k, v in values.items() if k not in existing or row[k] is None}
            if empty:
                updates.append((table, row["id"], empty))
    return missing, updates


def migrate(path, backup=None):
    uri = path.resolve(strict=True).as_uri()
    mode = "rw" if backup else "ro"
    with closing(sqlite3.connect(uri + "?mode=" + mode, uri=True)) as db, db:
        db.row_factory = sqlite3.Row
        db.execute("BEGIN IMMEDIATE" if backup else "BEGIN")
        missing, updates = changes(db)
        counts = len(missing), len(updates)
        if not backup or counts == (0, 0):
            return counts
        backup.touch(mode=0o600, exist_ok=False)
        with closing(sqlite3.connect(uri + "?mode=ro", uri=True)) as src, closing(sqlite3.connect(backup)) as dst:
            src.backup(dst)
            if dst.execute("PRAGMA integrity_check").fetchone() != ("ok",):
                raise RuntimeError("Invalid backup")
        for table, column in missing:
            db.execute(f"ALTER TABLE {table} ADD COLUMN {column} TEXT")
        for table, row_id, values in updates:
            fields = ", ".join(f"{key}=?" for key in values)
            db.execute(f"UPDATE {table} SET {fields} WHERE id=?", (*values.values(), row_id))
        if db.execute("PRAGMA foreign_key_check").fetchone():
            raise RuntimeError("Foreign key violation")
        return counts


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--db", type=Path, default=Path(__file__).with_name("trip4u.db"))
    parser.add_argument("--backup", type=Path, help="Apply using this NEW backup path")
    args = parser.parse_args()
    columns, records = migrate(args.db, args.backup)
    print("Applied" if args.backup else "Preview", f"columns={columns}, rows={records}")
