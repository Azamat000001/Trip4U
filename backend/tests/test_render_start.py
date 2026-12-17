"""Exercise the Render entry point in isolated directories without a live database."""
import os
import shutil
import sqlite3
import subprocess
import sys
import tempfile
import unittest
from contextlib import closing
from pathlib import Path


class RenderStartTests(unittest.TestCase):
    def test_empty_database_and_restart(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            for source in Path(__file__).resolve().parents[1].glob("*.py"):
                shutil.copyfile(source, root / source.name)
            env = dict(os.environ, RENDER="true", BACKUP_DIR=str(root / "backups"), GEMINI_API_KEY="")
            for _ in range(2):
                subprocess.run([sys.executable, "-c", "import main"], cwd=root, env=env, check=True)
                with closing(sqlite3.connect(root / "trip4u.db")) as db:
                    for table, count in (("companies", 9), ("destinations", 7), ("tours", 10), ("applications", 0)):
                        self.assertEqual(db.execute(f"SELECT COUNT(*) FROM {table}").fetchone()[0], count)
                    for lang in ("ru", "en", "ky"):
                        for table, key in (("tours", "title"), ("tours", "description"),
                                           ("tours", "departure_location"), ("destinations", "name")):
                            missing = db.execute(f"SELECT COUNT(*) FROM {table} WHERE NOT COALESCE("
                                                 f"length(trim({key}_{lang})), 0)").fetchone()[0]
                            self.assertEqual(missing, 0)
                    self.assertFalse(db.execute("PRAGMA foreign_key_check").fetchall())
            self.assertFalse(list((root / "backups").glob("*.db")))
