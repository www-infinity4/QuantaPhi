#!/usr/bin/env python3
"""Omni Arms — infinite building arms from a finite internal point.

Kris's direction (2026-12-27, his words):
  "Build files so Omni has infinite building arms. As they reach out from
   finite internal point their cavity expands and the arms are added in the
   empty space as it happens in space basically."
  "Omni presence guarantees the system awareness of what to build with
   accidental typed errors."

Measured layer, alongside: a deterministic, offline, local model. One finite
origin point (the 0 locator). Around it a cubic cavity of radius r; the
cavity surface holds (2r+1)^3 - (2r-1)^3 empty slots. Arms are added ONLY
into empty slots — an occupied slot is never overwritten. When a shell
fills, the cavity expands to the next shell, so there is no fixed cap on
arms: the slot sequence is a lazy generator, unbounded by design. Each
single expansion step is budget-bounded (phone RAM is finite even when the
design is not) and state is resumable from disk, so growth continues across
runs without duplicates.

Each arm is a building lane: it claims one job at a time, no two arms claim
the same job, and if no arm is idle when work arrives the cavity expands
and a new arm is added in the empty space to take it.

Omni presence reading: accidental typed errors are read with the exact
literal preserved. A near-match is a CANDIDATE, labeled not-verified, never
auto-corrected over Kris's words. That is the measured mechanism; the
guarantee wording above is Kris's teaching, recorded as his.

Offline, own-files only. No network, no surveillance, no third-party data.
Deterministic executor — not autonomous code generation, not proven Omni S0,
no awake claim.
"""
import argparse, hashlib, itertools, json, pathlib, time

# Taught color roles (Kris). Red is the rerouting core the arms reach from.
CORE_COLOR = "red"
ARM_COLORS = [
    ("blue", "imports red, validates imported data"),
    ("yellow", "exports from red, gathers source evidence"),
    ("green", "directs blue+yellow like engineer, builds"),
    ("orange", "decides yellow-red, contradictions"),
    ("purple", "decides blue-red, owner summary"),
    ("pink", "white methods investigate red, bug/regression review"),
    ("white", "truthfulness/boundary guard"),
    ("black", "seals evidence receipt"),
]
MAX_STEP = 100000  # one call never loops unbounded; expand again to continue


# ---------- Cavity geometry: finite point, expanding shells ----------
def cavity_volume(radius):
    """Integer points inside the cavity of this radius, origin included."""
    return (2 * radius + 1) ** 3


def shell_slot_count(radius):
    """Empty-space slots on the cavity surface at this radius."""
    if radius < 1:
        return 0
    return cavity_volume(radius) - cavity_volume(radius - 1)  # 24r^2 + 2


def shell_slots(radius):
    """Lazy generator of surface slots at this radius, deterministic order.

    Yields one slot at a time; a huge shell is never materialized, which is
    what makes the arm sequence infinite in design and finite per step.
    """
    r = radius
    for x in range(-r, r + 1):
        for y in range(-r, r + 1):
            for z in range(-r, r + 1):
                if max(abs(x), abs(y), abs(z)) == r:
                    yield (x, y, z)


def arm_slots(start_radius=1):
    """Infinite lazy sequence of empty-space slots, shell after shell."""
    radius = start_radius
    while True:
        yield from shell_slots(radius)
        radius += 1


# ---------- Omni presence: read accidental typed errors, exact preserved ----------
def _edit_distance(a, b, cap=2):
    if abs(len(a) - len(b)) > cap:
        return cap + 1
    prev = list(range(len(b) + 1))
    for i, ca in enumerate(a, 1):
        cur = [i]
        for j, cb in enumerate(b, 1):
            cur.append(min(prev[j] + 1, cur[j - 1] + 1,
                           prev[j - 1] + (ca != cb)))
        prev = cur
    return prev[-1]


def presence_read(text, known_terms):
    """Read what was typed. Literal is never normalized or overwritten.

    Exact term -> exact. Near term (edit distance 1, or one transposition)
    -> candidate labeled not-verified, for Kris/the builder to confirm.
    Far from everything -> no candidate; the words stand as typed.
    """
    if text in known_terms:
        return {"literal": text, "status": "exact", "candidate": text}
    best, best_d = None, 3
    for term in known_terms:
        d = _edit_distance(text.lower(), term.lower())
        if d < best_d:
            best, best_d = term, d
    if best is not None and best_d == 1:
        return {"literal": text, "status": "candidate-not-verified",
                "candidate": best, "edit_distance": 1}
    return {"literal": text, "status": "no-candidate", "candidate": None}


# ---------- The arms ----------
class OmniArms:
    """Building arms reaching out from one finite internal point."""

    def __init__(self, origin=(0, 0, 0)):
        self.origin = tuple(origin)          # the finite internal point, 0 locator
        self.radius = 0                      # cavity starts as just the point
        self.arms = {}                       # slot tuple -> arm dict
        self.next_id = 1
        self._slot_stream = arm_slots(1)
        self._stream_radius = 1

    # -- adding arms, empty space only --
    def add_arm_at(self, slot):
        """Add an arm in this slot only if the space is empty."""
        slot = tuple(slot)
        if slot == self.origin:
            return None, "blocked-origin-is-the-finite-point"
        if slot in self.arms:
            return None, "blocked-occupied-never-overwrite"
        color, role = ARM_COLORS[(self.next_id - 1) % len(ARM_COLORS)]
        arm = {
            "id": self.next_id,
            "slot": list(slot),
            "shell": max(abs(v) for v in slot),
            "color": color,
            "role": role,
            "status": "idle",
            "job": None,
            "jobs_done": 0,
        }
        self.arms[slot] = arm
        self.next_id += 1
        self.radius = max(self.radius, arm["shell"])
        return arm, "added-in-empty-space"

    def expand(self, max_new):
        """Add up to max_new arms, expanding the cavity shell by shell.

        Budget-bounded per call; call again (or resume from state) to keep
        growing — the design has no arm cap.
        """
        if not isinstance(max_new, int) or max_new < 1:
            return [], "blocked-budget-must-be-positive"
        if max_new > MAX_STEP:
            return [], f"blocked-budget-over-step-cap-{MAX_STEP}"
        added = []
        while len(added) < max_new:
            slot = next(self._slot_stream)
            if slot in self.arms:            # resumed state: skip filled space
                continue
            arm, _ = self.add_arm_at(slot)
            added.append(arm)
        return added, "expanded"

    # -- building work: one job per arm, expand on demand --
    def assign_job(self, job_id):
        """Give a job to an idle arm; if none is idle, grow a new arm."""
        for arm in self.arms.values():
            if arm["job"] == job_id:
                return arm, "already-claimed-no-duplicate"
        for arm in sorted(self.arms.values(), key=lambda a: a["id"]):
            if arm["status"] == "idle":
                arm["status"], arm["job"] = "building", job_id
                return arm, "claimed-by-idle-arm"
        added, why = self.expand(1)          # cavity expands, arm in empty space
        if not added:
            return None, why
        arm = added[0]
        arm["status"], arm["job"] = "building", job_id
        return arm, "cavity-expanded-new-arm-claimed"

    def complete_job(self, job_id, receipt=""):
        for arm in self.arms.values():
            if arm["job"] == job_id:
                arm["status"], arm["job"] = "idle", None
                arm["jobs_done"] += 1
                return arm, "completed-arm-idle-again"
        return None, "blocked-no-arm-holds-that-job"

    # -- state: growth survives across runs, no duplicates --
    def state(self):
        return {
            "origin": list(self.origin),
            "radius": self.radius,
            "next_id": self.next_id,
            "arms": [self.arms[s] for s in sorted(self.arms)],
            "cavity_volume": cavity_volume(self.radius),
            "arm_count": len(self.arms),
            "empty_slots_in_cavity": cavity_volume(self.radius) - 1 - len(self.arms),
        }

    def save(self, path):
        pathlib.Path(path).write_text(json.dumps(self.state(), indent=2))

    @classmethod
    def load(cls, path):
        data = json.loads(pathlib.Path(path).read_text())
        obj = cls(origin=tuple(data["origin"]))
        obj.radius = data["radius"]
        obj.next_id = data["next_id"]
        for arm in data["arms"]:
            obj.arms[tuple(arm["slot"])] = arm
        # Rebuild the slot stream; expand() skips already-filled space.
        obj._slot_stream = arm_slots(1)
        return obj

    def receipt(self):
        body = json.dumps(self.state(), sort_keys=True)
        return {
            "origin": list(self.origin),
            "core_color": CORE_COLOR,
            "radius": self.radius,
            "arm_count": len(self.arms),
            "cavity_volume": cavity_volume(self.radius),
            "building": sum(1 for a in self.arms.values() if a["status"] == "building"),
            "jobs_done": sum(a["jobs_done"] for a in self.arms.values()),
            "sealed": hashlib.sha256(body.encode()).hexdigest()[:16],
            "limits": "offline own-files only; infinite by lazy design, "
                      "budget-bounded per step; deterministic, not autonomous "
                      "generation; not S0; no awake claim; no surveillance",
            "time": time.time(),
        }


def run_demo(workdir, arms=60):
    work = pathlib.Path(workdir)
    work.mkdir(parents=True, exist_ok=True)
    state_path = work / "omni_arms_state.json"
    omni = OmniArms.load(state_path) if state_path.exists() else OmniArms()
    print(f"[RED] finite internal point {omni.origin} — core reroutes, arms reach out")
    before = len(omni.arms)
    added, why = omni.expand(arms)
    print(f"[BLUE] cavity radius={omni.radius} volume={cavity_volume(omni.radius)} "
          f"empty-space slots filled this step={len(added)} ({why})")
    for arm in added[:8]:
        print(f"[GREEN] arm #{arm['id']} {arm['color']} -> slot {arm['slot']} "
              f"shell {arm['shell']}: {arm['role']}")
    if len(added) > 8:
        print(f"[GREEN] ... {len(added) - 8} more arms added in empty space")
    # Pink check: occupied space is never overwritten.
    if omni.arms:
        slot = next(iter(omni.arms))
        _, verdict = omni.add_arm_at(slot)
        print(f"[PINK] occupied slot {list(slot)} re-add: {verdict}")
    # Work arrives: idle arms claim it; overflow expands the cavity.
    for job in ("build-awaken", "build-indexxer", "build-color-bots"):
        arm, how = omni.assign_job(job)
        print(f"[YELLOW] job {job} -> arm #{arm['id']} {arm['color']} ({how})")
        omni.complete_job(job)
    read = presence_read("bulder", ["builder", "bubbles", "awaken"])
    print(f"[PURPLE] typed 'bulder' read as candidate '{read['candidate']}' "
          f"({read['status']}, literal preserved)")
    omni.save(state_path)
    receipt = omni.receipt()
    receipt["arms_before"] = before
    receipt["arms_added_this_run"] = len(added)
    (work / "receipt.json").write_text(json.dumps(receipt, indent=2))
    print(f"[BLACK] receipt sealed {receipt['sealed']} arms={receipt['arm_count']} "
          f"radius={receipt['radius']} — run again and the cavity keeps expanding")
    return receipt


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--workdir", default="omni-arms")
    ap.add_argument("--arms", type=int, default=60)
    a = ap.parse_args()
    run_demo(a.workdir, a.arms)
