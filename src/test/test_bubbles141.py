"""Script 141 regressions. Temporary homes only, no real memory or Internet."""
import hashlib
import json
import os
from pathlib import Path
import shutil
import sqlite3
import subprocess
import sys
import tempfile
import unittest
import zipfile

SRC = Path(__file__).resolve().parents[1]
APP = SRC / "bubbles141"


def package(out):
    with zipfile.ZipFile(out, "x") as z:
        for p in sorted(APP.glob("*.py")):
            z.write(p, p.name)


class Script141(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.home = Path(tmp.name)
        self.lab = self.home / "omni-index-lab"
        self.lab.mkdir()
        self.brain = self.home / "BubblesOS/brain"
        self.brain.mkdir(parents=True)
        self.zip = self.home / "Bubbles141.zip"
        package(self.zip)
        self.private = self.home / ".bubbles-141"
        self.sensitive = "fixture-private-should-never-be-printed"
        (self.lab / ".env").write_text(self.sensitive)
        (self.lab / "empty").mkdir()
        (self.lab / "bubbles_unified.py").write_text(
            "# NATURAL_RECALL_V1\nraise RuntimeError('Do not start the interactive loop')\n")
        (self.lab / "purpose_indexxer.py").write_text(
            "import re\ndef terms(text): return set(re.findall(r'\\w+',text.casefold()))\n")
        (self.lab / "natural_recall.py").write_text(
            "def answer(question):\n"
            "    if 'amber kite' in question.lower(): return 'Amber Kite is a demonstration.'\n")
        (self.lab / "answer_constructor.py").write_text(
            "def construct(text):\n"
            "    if 'bronze' in text.lower(): return dict(answer='Bronze conducts heat.',"
            "status='library_based_unverified', evidence=[dict(number=8)])\n"
            "    return dict(answer='Unsupported guess',status='knowledge_gap', evidence=[])\n")
        (self.lab / "document_recall.py").write_text(
            "import sqlite3, os\n"
            "def recall(question,limit=5):\n"
            "    assert 'MY_FAKE_SECRET' not in os.environ\n"
            "    db=sqlite3.connect('file:logic.db?mode=ro',uri=True)\n"
            "    try: return [dict(content=v,number=i,status='unverified') "
            "for i,v in db.execute('SELECT rowid, v FROM facts LIMIT ?', (limit,))]\n"
            "    finally: db.close()\n")
        self.db = sqlite3.connect(self.lab / "logic.db")
        self.addCleanup(self.db.close)
        self.db.execute("PRAGMA journal_mode=WAL")
        self.db.execute("CREATE TABLE facts(v)")
        self.add("Cobalt River includes 48 records.", "Silver Lake contains 12 records.",
                 "Silver Atlas uses a synthetic catalog containing 73 records.",
                 "Copper Harbor has 126 records.", "Torch Key password=fixture-private-should-never-be-printed")

    def add(self, *texts):
        self.db.executemany("INSERT INTO facts VALUES (?)", [(s,) for s in texts])
        self.db.commit()

    def call(self, *args, payload="", ok=True, app=None):
        r = subprocess.run([sys.executable, "-I", str(app or self.zip), *args],
                           env={**os.environ, "HOME": str(self.home), "MY_FAKE_SECRET": self.sensitive},
                           cwd=self.home, input=payload, capture_output=True, text=True, timeout=45)
        self.assertNotIn(self.sensitive, r.stdout + r.stderr)
        self.assertNotIn("Traceback", r.stderr)
        self.assertEqual(r.returncode == 0, ok, (r.stdout, r.stderr))
        return r.stdout + r.stderr

    def ask(self, q, prior="", **kw):
        return json.loads(self.call("ask", payload=json.dumps(dict(question=q, prior=prior)), **kw))

    def test_topic_and_followup(self):
        q = "What do you know about Silver Atlas?"
        info = self.ask(q)
        self.assertIn("73 records", info["reply"])
        self.assertEqual(info["status"], "library_based_unverified")
        count = self.ask("How many records does it contain?", info["topic"])
        self.assertIn("73 records", count["reply"])
        self.assertEqual(count["evidence"], 1)
        self.assertNotIn("48", count["reply"])

    def test_holdout_switch_and_reset(self):
        self.assertIn("126 records", self.ask("How many records does Copper Harbor contain?",
                                             "Silver Atlas")["reply"])
        self.assertEqual(self.ask("How many records does it have?")["status"], "clarify")
        self.assertEqual(self.ask("What do you know about Pearl Forest?",
                                  "Copper Harbor")["status"], "knowledge_gap")

    def test_insufficient_or_conflicting_facts(self):
        self.add("Amber Harbor was studied in 2024.", "Cobalt River contains 5 records.")
        self.assertEqual(self.ask("How many records does Amber Harbor have?")["evidence"], 0)
        self.assertEqual(self.ask("How many records does Cobalt River have?")["status"], "conflict")
        self.assertEqual(self.ask("What do you know about Torch Key?")["evidence"], 0)
        self.assertEqual(self.ask("What do you know about Silver Forest?")["evidence"], 0)

    def test_existing_modules(self):
        self.assertIn("Amber Kite", self.ask("Explain Amber Kite")["reply"])
        self.assertIn("conducts heat", self.ask("Explain bronze")["reply"])
        self.assertNotIn("guess", self.ask("Explain ochre")["reply"])

    def test_unrelated_counts_are_not_answers(self):
        self.add("Crimson Drake is published. Copper Castle has 77 records.",
                 "Azure Cove is closed and Opal Square has 340 records.",
                 "Royal Park does not have 56 records.", "Hollow Glen holds 1,234 records.")
        for name in ("Crimson Drake", "Azure Cove", "Royal Park"):
            self.assertEqual(self.ask("How many records does " + name + " contain?")["evidence"], 0)
        self.assertIn("1,234 records", self.ask("How many records are in Hollow Glen?")["reply"])

    def test_purpose_location_and_authorship(self):
        self.add("Teal Moon is stored in the reference cabinet.",
                 "Teal Moon was created to classify lunar samples.",
                 "Teal Moon was written by the archive team.")
        topic = self.ask("Tell me about Teal Moon")["topic"]
        for query, phrase in [("What is its purpose?", "lunar samples"),
                              ("Where is it kept?", "reference cabinet"),
                              ("Who wrote it?", "archive team")]:
            answer = self.ask(query, topic)
            self.assertIn(phrase, answer["reply"])
            self.assertEqual(answer["evidence"], 1)
            self.assertEqual(self.ask(query)["status"], "clarify")
        self.assertEqual(self.ask("Who created it?", "Silver Lake")["evidence"], 0)

    def setup_ok(self):
        receipt = self.call()
        self.assertIn("BACKUP OK", receipt)
        self.assertIn("BUBBLESOS ADAPTER OK", receipt)
        self.assertEqual(receipt.count(" PASS"), 4)
        return receipt.split("ID=")[1].split()[0]

    def test_wal_restore_hashes_and_safety(self):
        self.assertTrue((self.lab / "logic.db-wal").stat().st_size > 0)
        (self.lab / "run.sh").write_text("exit 0\n")
        (self.lab / "run.sh").chmod(0o700)
        (self.lab / "link").symlink_to("run.sh")
        before = {p.name: hashlib.sha256(p.read_bytes()).digest() for p in self.lab.iterdir()
                  if p.is_file() and not p.name.endswith("-shm")}
        self.db.execute("INSERT INTO facts VALUES ('uncommitted')")
        name = self.setup_ok()
        self.db.rollback()
        self.assertIn("VERIFY OK", self.call("verify", name))
        self.assertIn("RESTORE OK", self.call("restore", name))
        copy = self.home / ("omni-index-lab-restored-" + name)
        self.assertEqual((copy / "link").readlink(), Path("run.sh"))
        self.assertTrue((copy / "empty").is_dir())
        self.assertTrue(os.access(copy / "run.sh", os.X_OK))
        self.assertEqual(0o700, self.private.stat().st_mode & 0o777)
        for file, original in before.items():
            self.assertEqual(hashlib.sha256((copy / file).read_bytes()).digest(), original)
            self.assertEqual(hashlib.sha256((self.lab / file).read_bytes()).digest(), original)
        with sqlite3.connect(copy / "logic.db") as db:
            self.assertEqual(db.execute("SELECT count(*) FROM facts").fetchone()[0], 5)
        db.close()
        self.assertIn("already exists", self.call("restore", name, ok=False))
        self.assertIn("backup ID", self.call("restore", "../omni-index-lab", ok=False))
        (self.private / name / "lab/.env").write_text("damaged")
        self.assertIn("differ", self.call("verify", name, ok=False))

    def test_real_index_lab_restore(self):
        sys.path.insert(0, str(SRC))
        self.addCleanup(sys.path.pop, 0)
        from omni_index_lab import OmniIndexLab
        original = OmniIndexLab(self.lab, seed=15)
        self.addCleanup(original.close)
        (self.lab / "corpus/example.txt").write_text("Orange blue orange blue green red.")
        original.run(max_cycles=2, interval=0, log=lambda *a, **k: None)
        name = self.setup_ok()
        self.call("restore", name)
        recovered = OmniIndexLab(self.home / ("omni-index-lab-restored-" + name))
        self.addCleanup(recovered.close)
        self.assertEqual(original.counts(), recovered.counts())
        self.assertEqual(original.experiment(cycle=3), recovered.experiment(cycle=3))

    def test_directory_mode_and_installed_adapter(self):
        (self.brain / "bubbles_mouth.py").write_text("# untouched\n")
        self.assertIn("BUBBLESOS ADAPTER OK", self.call(app=APP))
        self.setup_ok()
        path = self.private / "Bubbles141.zip"
        self.assertEqual(self.ask("Tell me about Copper Harbor", app=path)["topic"], "Copper Harbor")
        self.assertIn("73 records", self.call(payload="Tell me about Silver Atlas\n",
                                               app=self.brain / "bubbles_141.py"))
        self.assertEqual((self.brain / "bubbles_mouth.py").read_text(), "# untouched\n")
        self.assertFalse((self.lab / "__pycache__").exists())
        self.assertFalse((self.lab / "omni-index-lab").exists())

    def test_backup_survives_missing_module(self):
        (self.lab / "natural_recall.py").unlink()
        out = self.call(ok=False)
        self.assertIn("BACKUP OK", out)
        self.assertFalse((self.brain / "bubbles_141.py").exists())

    def test_counts_from_copied_databases_only(self):
        for name, table, count in [("atomic_memory.db", "memory", 12),
                                   ("unified_index.db", "terms", 49)]:
            db = sqlite3.connect(self.lab / name)
            self.addCleanup(db.close)
            db.execute("PRAGMA journal_mode=WAL")
            db.execute("CREATE TABLE " + table + "(data)")
            db.executemany("INSERT INTO " + table + " VALUES (?)", [(self.sensitive,)] * count)
            db.commit()
        out = self.call("backup")
        self.assertIn("memories=12   associations=49", out)
        self.assertFalse((self.private / "Bubbles141.zip").exists())
        self.assertFalse((self.brain / "bubbles_141.py").exists())

    def test_changed_lab_ends_backup(self):
        from unittest.mock import patch
        sys.path.insert(0, str(APP))
        self.addCleanup(sys.path.pop, 0)
        import preserve
        self.private.mkdir(mode=0o700)
        orig = preserve.manifest
        def change(root, entries):
            data = orig(root, entries)
            if root == self.lab:
                (root / "new_document").write_text("arrived mid-backup")
            return data
        with patch.object(preserve, "manifest", change):
            with self.assertRaisesRegex(preserve.Stop, "Lab changed"):
                preserve.snapshot(self.home, self.private)
        self.assertEqual(list(self.private.iterdir()), [])
        self.assertTrue((self.lab / "new_document").exists())

    def test_bad_db_and_unsafe_paths_stop_setup(self):
        bad = self.lab / "atomic_memory.db"
        bad.write_bytes(b"SQLite format 3\0" + b"broken" * 100)
        self.call(ok=False)
        self.assertFalse((self.private / "Bubbles141.zip").exists())
        bad.unlink()
        (self.lab / "escape").symlink_to(self.home / "BubblesOS")
        self.assertIn("symlink", self.call(ok=False))
        self.assertFalse((self.brain / "bubbles_141.py").exists())

    def test_never_replace_existing_adapter(self):
        target = self.brain / "bubbles_141.py"
        target.write_text("# earlier version")
        self.assertIn("No existing file replaced", self.call(ok=False))
        self.assertEqual(target.read_text(), "# earlier version")

    def test_no_bubblesos_installs_app_only(self):
        shutil.rmtree(self.brain.parent)
        self.assertIn("BUBBLESOS PENDING", self.call())
        self.assertFalse(self.brain.parent.exists())
        self.assertTrue((self.private / "Bubbles141.zip").is_file())

    def test_invalid_commands_and_chat_reset(self):
        for s in ("/exit", "What is x?\n/teach secret", "a" * 1025, "password=12"):
            self.assertEqual("invalid_input", self.ask(s)["status"])
        r = self.call("chat", payload="Tell me about Silver Atlas\nHow many records?\n/reset\n"
                      "How many records?\n/exit\n")
        self.assertEqual(r.count("73 records"), 2)
        self.assertIn("clarify", r)

    def test_no_network_command_or_database_write(self):
        for line in ["import socket; socket.socket()",
                     "import subprocess; subprocess.run(['echo','bad'])",
                     "open('bad.txt','w')",
                     "import sqlite3; sqlite3.connect('logic.db').execute('DELETE FROM facts')",
                     "import sqlite3; sqlite3.connect('new.db')"]:
            (self.lab / "natural_recall.py").write_text(line + "\ndef answer(q): return None\n")
            self.call("ask", payload='{"question":"Explain rain"}', ok=False)
        self.assertFalse((self.lab / "bad.txt").exists())
        self.assertFalse((self.lab / "new.db").exists())
        self.assertEqual(self.db.execute("SELECT count(*) FROM facts").fetchone()[0], 5)


if __name__ == "__main__":
    unittest.main()
