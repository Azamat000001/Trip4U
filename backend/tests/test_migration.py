import sqlite3
import tempfile
import unittest
from contextlib import closing
from pathlib import Path

from migrate_interests import migrate


class MigrationTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.path = Path(tmp.name) / "catalog.db"
        self.backup = Path(tmp.name) / "before.db"
        with closing(sqlite3.connect(self.path)) as db:
            db.executescript("""
                CREATE TABLE tours(id INTEGER PRIMARY KEY, interests TEXT, title TEXT);
                INSERT INTO tours VALUES (1,'Озеро, Озера, Рыбалка','A'),
                                         (2,'Каньон, Панорама','B'), (3,NULL,'C');
                CREATE TABLE companies(id INTEGER PRIMARY KEY, name TEXT);
                INSERT INTO companies VALUES (1,'Agency');
                CREATE TABLE applications(tour_id INTEGER REFERENCES tours(id));
                INSERT INTO applications VALUES (2);
            """)

    def snapshot(self, path):
        with closing(sqlite3.connect(path)) as db:
            return list(db.iterdump())

    def test_backup_preservation_and_repeat(self):
        before = self.snapshot(self.path)
        self.assertEqual(migrate(self.path), [1, 2])
        self.assertEqual(self.snapshot(self.path), before)
        self.assertEqual(migrate(self.path, self.backup), [1, 2])
        self.assertEqual(self.snapshot(self.backup), before)
        expected = [line.replace("Озеро, Озера", "Озёра").replace(
            "Каньон, Панорама", "Каньоны, Панорамы") for line in before]
        self.assertEqual(self.snapshot(self.path), expected)
        self.assertEqual(migrate(self.path, self.backup), [])
        self.assertEqual(self.snapshot(self.backup), before)

    def test_failure_rolls_back_all_rows(self):
        with closing(sqlite3.connect(self.path)) as db:
            db.execute("""CREATE TRIGGER fail BEFORE UPDATE ON tours WHEN OLD.id=2
                          BEGIN SELECT RAISE(ABORT, 'test'); END""")
        before = self.snapshot(self.path)
        with self.assertRaises(sqlite3.IntegrityError):
            migrate(self.path, self.backup)
        self.assertEqual(self.snapshot(self.path), before)
        with self.assertRaises(FileExistsError):
            migrate(self.path, self.backup)
        self.assertEqual(self.snapshot(self.backup), before)
