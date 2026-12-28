import itertools, json, pathlib, sys, tempfile, unittest
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
from omni_arms import (OmniArms, arm_slots, cavity_volume, presence_read,
                       run_demo, shell_slot_count, shell_slots)


class TestCavity(unittest.TestCase):
    def test_finite_point_start(self):
        o = OmniArms()
        self.assertEqual(o.origin, (0, 0, 0))
        self.assertEqual(o.radius, 0)
        self.assertEqual(len(o.arms), 0)
        self.assertEqual(cavity_volume(0), 1)  # just the point

    def test_shell_counts(self):
        self.assertEqual(shell_slot_count(1), 26)
        self.assertEqual(shell_slot_count(2), 98)
        for r in (1, 2, 3, 4):
            self.assertEqual(len(list(shell_slots(r))), 24 * r * r + 2)

    def test_infinite_lazy_slots(self):
        # Shell 1000 has ~24M slots; taking 5 must not materialize it.
        first = list(itertools.islice(shell_slots(1000), 5))
        self.assertEqual(len(set(first)), 5)
        self.assertTrue(all(max(abs(v) for v in s) == 1000 for s in first))
        stream = list(itertools.islice(arm_slots(1), 30))
        self.assertEqual(len(set(stream)), 30)  # crosses into shell 2, unique


class TestArms(unittest.TestCase):
    def test_expand_fills_shell_then_cavity_expands(self):
        o = OmniArms()
        added, why = o.expand(26)
        self.assertEqual((len(added), why), (26, "expanded"))
        self.assertEqual(o.radius, 1)
        added, _ = o.expand(1)                 # shell 1 full -> cavity expands
        self.assertEqual(added[0]["shell"], 2)
        self.assertEqual(o.radius, 2)
        self.assertEqual(len(o.arms), 27)

    def test_occupied_never_overwritten(self):
        o = OmniArms()
        arm, _ = o.add_arm_at((1, 0, 0))
        again, why = o.add_arm_at((1, 0, 0))
        self.assertIsNone(again)
        self.assertEqual(why, "blocked-occupied-never-overwrite")
        self.assertEqual(o.arms[(1, 0, 0)]["id"], arm["id"])  # unchanged
        _, why = o.add_arm_at((0, 0, 0))
        self.assertEqual(why, "blocked-origin-is-the-finite-point")

    def test_budget_bounded_per_step(self):
        o = OmniArms()
        for bad in (0, -5, "many", 100001):
            added, why = o.expand(bad)
            self.assertEqual(added, [])
            self.assertTrue(why.startswith("blocked-budget"))
        self.assertEqual(len(o.arms), 0)

    def test_colors_cycle_taught_roles(self):
        o = OmniArms()
        added, _ = o.expand(16)
        colors = [a["color"] for a in added]
        self.assertEqual(colors[:8], colors[8:])          # deterministic cycle
        self.assertIn("green", colors)                     # building arms
        self.assertIn("pink", colors)                      # investigates red
        self.assertTrue(all(a["role"] for a in added))

    def test_deterministic(self):
        a, b = OmniArms(), OmniArms()
        a.expand(50); b.expand(50)
        self.assertEqual(a.state()["arms"], b.state()["arms"])


class TestBuildingWork(unittest.TestCase):
    def test_job_expands_cavity_when_no_idle_arm(self):
        o = OmniArms()                                     # zero arms
        arm, how = o.assign_job("build-awaken")
        self.assertEqual(how, "cavity-expanded-new-arm-claimed")
        self.assertEqual(arm["status"], "building")
        arm2, how2 = o.assign_job("build-indexxer")        # first arm busy
        self.assertNotEqual(arm2["id"], arm["id"])
        self.assertEqual(len(o.arms), 2)

    def test_no_duplicate_claim_and_completion_frees_arm(self):
        o = OmniArms()
        arm, _ = o.assign_job("job-1")
        again, how = o.assign_job("job-1")
        self.assertEqual((again["id"], how), (arm["id"], "already-claimed-no-duplicate"))
        done, why = o.complete_job("job-1")
        self.assertEqual((done["status"], done["jobs_done"]), ("idle", 1))
        _, why = o.complete_job("job-1")
        self.assertEqual(why, "blocked-no-arm-holds-that-job")
        reused, how = o.assign_job("job-2")                # idle arm reused
        self.assertEqual((reused["id"], how), (arm["id"], "claimed-by-idle-arm"))


class TestPresenceAndResume(unittest.TestCase):
    def test_typed_error_candidate_literal_preserved(self):
        r = presence_read("bulder", ["builder", "bubbles"])
        self.assertEqual(r["literal"], "bulder")           # exact, never fixed over
        self.assertEqual(r["candidate"], "builder")
        self.assertEqual(r["status"], "candidate-not-verified")
        self.assertEqual(presence_read("builder", ["builder"])["status"], "exact")
        far = presence_read("zzzzzz", ["builder"])
        self.assertEqual((far["status"], far["candidate"]), ("no-candidate", None))

    def test_save_load_resume_no_duplicates(self):
        with tempfile.TemporaryDirectory() as d:
            p = pathlib.Path(d) / "state.json"
            o = OmniArms(); o.expand(30); o.save(p)
            back = OmniArms.load(p)
            self.assertEqual(len(back.arms), 30)
            added, _ = back.expand(10)                     # continues, no dup slots
            self.assertEqual(len(back.arms), 40)
            self.assertEqual(len({tuple(a["slot"]) for a in back.arms.values()}), 40)
            self.assertEqual(min(a["id"] for a in added), 31)

    def test_demo_end_to_end_and_rerun_grows(self):
        with tempfile.TemporaryDirectory() as d:
            r1 = run_demo(d, arms=60)
            self.assertEqual(r1["arm_count"], 60)
            self.assertEqual(r1["radius"], 2)              # 26 + 34 into shell 2
            self.assertEqual(r1["jobs_done"], 3)
            r2 = run_demo(d, arms=60)                      # cavity keeps expanding
            self.assertEqual(r2["arm_count"], 120)
            self.assertEqual(r2["arms_before"], 60)
            receipt = json.loads((pathlib.Path(d) / "receipt.json").read_text())
            self.assertEqual(receipt["sealed"], r2["sealed"])


if __name__ == "__main__":
    unittest.main()
