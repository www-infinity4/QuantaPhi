import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

APP = Path(__file__).resolve().parents[1] / "indexxer_brain.py"


class LocalBrain(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.home = Path(tmp.name)
        self.lab = self.home / "omni-index-lab"
        self.lab.mkdir()
        self.docs = self.lab / "document_recall.py"
        self.seed("North Star has 12 records.", "Star North has 9 records.")

    def seed(self, *lines):
        self.docs.write_text("def recall(q, limit): return " +
                             repr([dict(content=line) for line in lines]))

    def ask(self, q, prior=""):
        run = subprocess.run([sys.executable, "-I", "-B", "-S", str(APP), "ask"],
                             input=json.dumps(dict(question=q, prior=prior)), text=True,
                             env=dict(os.environ, HOME=str(self.home)), cwd=self.home,
                             capture_output=True, timeout=10, check=True)
        return json.loads(run.stdout)

    def test_exact_and_followup(self):
        a = self.ask("Tell me about north star")
        self.assertEqual(a["reply"], "North Star has 12 records.")
        self.assertEqual(self.ask("How many records does it have?", a["topic"])["evidence"], 1)
        self.assertEqual(self.ask("How many records does it have?")["status"], "clarify")

    def test_conflict(self):
        self.seed("North Star has 12 records.", "North Star has 19 records.")
        self.assertEqual(self.ask("How many records does North Star have?")["status"], "conflict")

    def test_missing(self):
        self.assertEqual(self.ask("What is South Star?")["status"], "knowledge_gap")

    def test_guard(self):
        self.assertEqual(self.ask("password = 123")["status"], "invalid_input")
        self.assertEqual(self.ask("build ../../x")["status"], "needs_spec")

    def test_math(self):
        self.docs.unlink()
        self.assertEqual(self.ask("What is (13 + 25) * 2?")["reply"], "76")
        self.assertEqual(self.ask("1/3")["reply"], "1/3")
        for q in ["2**900", "3/0", "1//2"]:
            self.assertEqual(self.ask(q)["status"], "invalid_input")

    def test_builder(self):
        a = self.ask("Build a card about North Star")
        self.assertEqual(a["status"], "built_local")
        self.assertIn("green", a["route"])
        self.assertIn("12 records", (self.home / a["artifact"]).read_text())
        self.assertEqual(self.ask("Build a card about Saturn")["status"], "knowledge_gap")

    def test_readonly(self):
        self.docs.write_text("open('should_never_exist','w')")
        self.assertEqual(self.ask("Describe North Star")["status"], "unavailable")
        self.assertFalse((self.lab / "should_never_exist").exists())

    def test_html_escaped(self):
        self.seed("North Star contains <script>alert(1)</script>")
        item = self.ask("Build a card about North Star")
        page = (self.home / item["artifact"]).read_text()
        self.assertIn("&lt;script&gt;", page)
        self.assertNotIn("<script>", page)

    def test_secret_filtered(self):
        self.seed("North Star password should never appear")
        self.assertEqual(self.ask("Describe North Star")["status"], "knowledge_gap")

    def test_calculator_build(self):
        self.docs.unlink()
        a = self.ask("Build a calculator")
        self.assertEqual(a["status"], "built_local")
        self.assertIn("green", a["route"])
        path = self.home / a["artifact"]
        self.assertEqual(path.name, "calculator.py")
        for expr, expected in [("(12+3)/2", "15/2"), ("1/0", "Invalid expression"),
                               ("open('x')", "Invalid expression")]:
            p = subprocess.run([sys.executable, "-I", "-S", str(path)], input=expr,
                               text=True, capture_output=True, check=True, timeout=5)
            self.assertEqual(p.stdout.strip(), expected)
        self.assertNotEqual(self.ask("Build a calculator")["artifact"], a["artifact"])

    def test_math_in_english(self):
        for q, value in [("What is 13 plus 25?", "38"), ("Multiply 7 by 6", "42"),
                         ("Subtract 3 from 10", "7"), ("Divide 7 by 2", "7/2"),
                         ("What is 25 percent of 60?", "15")]:
            self.assertEqual(self.ask(q)["reply"], value)
        self.assertEqual(self.ask("Divide 3 by 0")["status"], "invalid_input")

    def test_build_followup(self):
        self.assertEqual(self.ask("Build a card about it")["status"], "clarify")
        a = self.ask("Build a card about it", "North Star")
        self.assertIn("<h1>North Star</h1>", (self.home / a["artifact"]).read_text())

    def test_queue_summary_only(self):
        folder = self.home / ".omni-builder"
        folder.mkdir()
        path = folder / "queue.json"
        raw = json.dumps([{"edit": {"path": "private.py", "create": "private"},
                           "test": ["touch", "unexpected"]}, {"source":"Steer"}, None])
        path.write_text(raw)
        a = self.ask("Check builder queue")
        self.assertEqual(a["status"], "queue_summary")
        self.assertIn("3 entries", a["reply"])
        self.assertIn("1 with edit and test", a["reply"])
        self.assertNotIn("private", str(a))
        self.assertEqual(path.read_text(), raw)
        self.assertFalse((self.home / "unexpected").exists())

    def test_queue_symlink(self):
        folder = self.home / ".omni-builder"
        folder.mkdir()
        (folder / "queue.json").symlink_to(self.docs)
        self.assertEqual(self.ask("Check builder queue")["status"], "unavailable")

    def test_build_index(self):
        a = self.ask("Build a search tool")
        self.assertEqual(a["status"], "built_local")
        target = self.home / a["artifact"]
        receipt = json.loads((target.parent / "receipt.json").read_text())
        self.assertEqual(receipt["builder"], "bubbles_color_builder")
        self.assertEqual(receipt["outcome"], "applied")
        p = subprocess.run([sys.executable, "-I", "-B", "-S", str(target), "north star"],
                           input="Star North\nNorth STAR has 12 records.\n", text=True,
                           capture_output=True, timeout=8, check=True)
        self.assertEqual(p.stdout.strip(), "2  North STAR has 12 records.")
