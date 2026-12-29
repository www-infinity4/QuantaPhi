from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
import omni_backup as b
from phone_check import verify_pairs


class Pairs(unittest.TestCase):
    def test_readback(self):
        with TemporaryDirectory() as d:
            home = Path(d)
            src = home / "source"
            src.write_bytes(b"snapshot")
            peers = [home / x for x in "abc"]
            for p in peers:
                p.mkdir()
            key = bytes(range(32))
            pin = b.enqueue(src, key, home)
            b.flush(home, peers)
            self.assertEqual(verify_pairs(pin, key, peers), 3)
            self.assertEqual(verify_pairs(pin, bytes(32), peers), 0)
            with self.assertRaises(ValueError):
                verify_pairs(pin, key, [peers[0]] * 3)
            (peers[0] / (pin + ".0")).unlink()
            self.assertEqual(verify_pairs(pin, key, peers), 1)
            (peers[1] / (pin + ".1")).write_bytes(b"broken")
            self.assertEqual(verify_pairs(pin, key, peers), 0)
