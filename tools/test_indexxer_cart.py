import os
from pathlib import Path
import subprocess
import tempfile
import unittest

CART = Path(__file__).with_name("C13B0-INDEXXER-2110.sh")


class Cart(unittest.TestCase):
    def launch(self, *args, failure=""):
        with tempfile.TemporaryDirectory() as folder:
            home = Path(folder)
            (home / "omni-index-lab").mkdir()
            for program, code in {
                "gh": 'exit 0',
                "sha256sum": 'test "$FAIL" != hash',
                "python3": """
echo "$*" >> "$HOME/calls"
case "$*" in
  *unittest*) test "$FAIL" != tests ;;
  *backup-live*) echo "SNAPSHOT MATCHED   ID=20261229T000000Z-0123456789   entries=1"
    if [ "$FAIL" != receipt ]; then echo "BACKUP OK   SQLite=1"; fi ;;
  *verify*) echo "VERIFY OK   entries=1   SQLite=1" ;;
esac
""",
            }.items():
                exe = home / program
                exe.write_text("#!/bin/sh\n" + code)
                exe.chmod(0o700)
            run = subprocess.run(["bash", str(CART), *args], timeout=10,
                                 env=dict(os.environ, HOME=folder, FAIL=failure,
                                          PATH=folder + ":" + os.environ["PATH"]),
                                 capture_output=True)
            log = home / "calls"
            return run.returncode, log.read_text() if log.exists() else ""

    def test_default_and_failure(self):
        for args, failure in [((), ""), (("--chat",), ""), (("--backup-live",), "tests"),
                              (("--check-replicas",), "hash"), (("--unknown",), ""),
                              (("--backup-live", "--check-replicas"), "")]:
            status, calls = self.launch(*args, failure=failure)
            self.assertEqual(status == 0, not failure and args in [(), ("--chat",)])
            self.assertNotRegex(calls, r"phone_check[.]py|backup-live|141 verify")
            if status:
                self.assertNotIn("responses", calls)

    def test_separate_actions(self):
        for arg, yes, no in [("--check-replicas", "phone_check.py", "backup-live"),
                             ("--backup-live", "141 verify", "phone_check.py")]:
            status, calls = self.launch(arg)
            self.assertEqual(status, 0)
            self.assertIn(yes, calls)
            self.assertNotIn(no, calls)
            self.assertNotIn("responses", calls)
        status, calls = self.launch("--backup-live", failure="receipt")
        self.assertNotEqual(status, 0)
        self.assertNotIn("141 verify", calls)

    def test_network_fallback(self):
        import sys
        with tempfile.TemporaryDirectory() as folder:
            home = Path(folder)
            (home / "python3").symlink_to(sys.executable)
            for result, expected in [("exit 1", "nc"), ("exit 0", "nc"),
                                     ("send", "busybox nc"), ("both fail", "python")]:
                for name in ("busybox", "nc"):
                    file = home / name
                    if result == "both fail" or (name == "busybox" and result != "send"):
                        file.write_text("#!/bin/sh\n" + ("exit 1" if result == "both fail" else result))
                    else:
                        file.write_text("#!" + sys.executable + """
import socket, sys
assert sys.argv[-2] == "127.0.0.1"
with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
    s.sendto(sys.stdin.buffer.read(), ("127.0.0.1", int(sys.argv[-1])))
""")
                    file.chmod(0o700)
                r = subprocess.run(["/bin/bash" if Path("/bin/bash").exists() else os.environ["SHELL"],
                                    str(CART), "--network-check"], env={"PATH": folder, "HOME": folder},
                                   capture_output=True, text=True, timeout=8, check=True)
                self.assertIn("PASS  UDP loopback via " + expected + "\n", r.stdout)
                self.assertFalse(list(home.glob(".indexxer-*")))
