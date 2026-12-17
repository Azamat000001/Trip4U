import sqlite3
import tempfile
import unittest
from contextlib import closing
from pathlib import Path

from migrate_languages import migrate
from seed_data import TOURS


class LanguageMigrationTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.db = Path(tmp.name) / "old.db"
        self.backup = Path(tmp.name) / "before.db"
        with closing(sqlite3.connect(self.db)) as db, db:
            db.executescript("""
                CREATE TABLE destinations(id INTEGER PRIMARY KEY, name, description, region);
                CREATE TABLE companies(id INTEGER PRIMARY KEY, name);
                CREATE TABLE tours(id INTEGER PRIMARY KEY, title, description, departure_location,
                    company_id REFERENCES companies(id), destination_id REFERENCES destinations(id),
                    price_kgs, duration_days, title_en);
                CREATE TABLE applications(id INTEGER PRIMARY KEY, tour_id REFERENCES tours(id));
                INSERT INTO destinations VALUES(12, 'Иссык-Куль', NULL, NULL);
                INSERT INTO destinations VALUES(33, 'Local', NULL, NULL);
                INSERT INTO companies VALUES(5, 'Boorsok travel');
                INSERT INTO applications VALUES(99, 42);
            """)
            db.execute("""INSERT INTO tours VALUES(42, :title, :description, :departure_location,
                         5, 12, :price_kgs, :duration_days, 'Custom title')""", TOURS[0])
            db.execute("""INSERT INTO tours VALUES(43, :title, 'Custom itinerary', :departure_location,
                         5, 12, :price_kgs, :duration_days, NULL)""", TOURS[0])

    def snapshot(self, path):
        with closing(sqlite3.connect(path)) as db:
            return list(db.iterdump())

    def test_preserve_backup_custom_data_and_repeat(self):
        before = self.snapshot(self.db)
        self.assertEqual(migrate(self.db), (17, 2))
        self.assertEqual(self.snapshot(self.db), before)
        self.assertEqual(migrate(self.db, self.backup), (17, 2))
        self.assertEqual(self.snapshot(self.backup), before)
        after = self.snapshot(self.db)
        self.assertEqual(migrate(self.db, self.backup), (0, 0))
        self.assertEqual(self.snapshot(self.db), after)
        with closing(sqlite3.connect(self.db)) as db:
            self.assertEqual(db.execute("SELECT title_en, title_ky FROM tours WHERE id=42").fetchone(),
                             ("Custom title", "Ара-Көл шоу-саякаты"))
            self.assertEqual(db.execute("SELECT description, title_en, title_ky FROM tours WHERE id=43").fetchone(),
                             ("Custom itinerary", None, None))
            self.assertIsNone(db.execute("SELECT name_en FROM destinations WHERE id=33").fetchone()[0])
            self.assertEqual(db.execute("SELECT * FROM applications").fetchall(), [(99, 42)])
            self.assertFalse(db.execute("PRAGMA foreign_key_check").fetchall())

    def test_rollback_ddl_and_updates(self):
        with closing(sqlite3.connect(self.db)) as db:
            db.execute("""CREATE TRIGGER reject BEFORE UPDATE ON tours
                          BEGIN SELECT RAISE(ABORT, 'test'); END""")
        before = self.snapshot(self.db)
        with self.assertRaises(sqlite3.IntegrityError):
            migrate(self.db, self.backup)
        self.assertEqual(self.snapshot(self.db), before)
        with self.assertRaises(FileExistsError):
            migrate(self.db, self.backup)
        self.assertEqual(self.snapshot(self.backup), before)
