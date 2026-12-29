import json
import os
from pathlib import Path
import socket
import sys
import tempfile
import threading
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import indexxer_wake as wake


class Wake(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.addCleanup(os.umask, os.umask(0o077))
        prev = wake.ROOT
        self.addCleanup(setattr, wake, "ROOT", prev)
        wake.ROOT = self.root
        self.key = wake.setup()
        (self.root / "soju.pass").write_text("fixture")
        self.uid = wake.enqueue(self.key, "What is 6 times 7?")
        self.path = self.root / "mail/new" / self.uid

    def relay(self, fault=""):
        def network():
            with tx, rx, tx.makefile("rb") as a, rx.makefile("rb") as b:
                for sock, stream, nick in [(tx, a, b"bubbles"), (rx, b, b"modcore")]:
                    received.extend(stream.readline() for _ in range(3))
                    sock.sendall(b":soju 001 " + nick + b" :welcome\r\n")
                request = a.readline()
                received.append(request)
                if fault == "pong":
                    rx.sendall(b":soju PONG :ok\r\n")
                    return
                prefix = b":other!u@local " if fault == "sender" else b":bubbles!u@local "
                rx.sendall(prefix + request)
                if fault == "sender":
                    return
                ack = b.readline()
                received.append(ack)
                if fault == "replay":
                    ack = b"PRIVMSG bubbles :ACK stale\r\n"
                tx.sendall(b":modcore!u@local " + ack)
        received = []
        sender, tx = socket.socketpair()
        receiver, rx = socket.socketpair()
        for sock in (sender, receiver, tx, rx):
            sock.settimeout(2)
        with sender, receiver, patch.object(wake, "gate", lambda: wake.cross(
                sender, receiver, b"fixture", b"second")):
            server = threading.Thread(target=network, daemon=True)
            server.start()
            try:
                wake.process(self.key, self.path)
            finally:
                server.join(3)
        return received

    def test_auth_and_reply(self):
        received = self.relay()
        self.assertIn(b"USER bubbles/mod-core ", received[2])
        self.assertIn(b"USER modcore/mod-core ", received[5])
        self.assertTrue(received[6].startswith(b"PRIVMSG modcore :CHECK "))
        self.assertTrue(received[7].startswith(b"PRIVMSG bubbles :ACK "))
        self.assertNotIn(b"times", b"".join(received))
        reply = self.root / "answers" / (self.uid + ".json")
        self.assertEqual(json.loads(reply.read_text())["reply"], "42")
        self.assertFalse(self.path.exists())

    def test_failed_crossing_keeps_mail(self):
        for fault in ("pong", "sender", "replay"):
            with self.subTest(fault=fault), patch.object(wake.subprocess, "run") as run:
                with self.assertRaises(PermissionError):
                    self.relay(fault)
                run.assert_not_called()
                self.assertTrue(self.path.exists())

    def test_rejected_irc(self):
        with patch.object(wake, "gate", side_effect=PermissionError), patch.object(wake.subprocess, "run") as run:
            with self.assertRaises(PermissionError):
                wake.process(self.key, self.path)
            run.assert_not_called()
        self.assertTrue(self.path.exists())

    def test_tamper_expiry_and_path(self):
        with patch.object(wake.time, "time", return_value=0), self.assertRaises(ValueError):
            wake.verify(self.key, self.path)
        with self.assertRaises(ValueError):
            wake.verify(self.key, self.root / self.uid)
        self.path.write_bytes(self.path.read_bytes().replace(b"times", b"minus"))
        with self.assertRaises(ValueError):
            wake.verify(self.key, self.path)

    def test_replay(self):
        original = self.path.read_bytes()
        with patch.object(wake, "gate") as auth:
            wake.process(self.key, self.path)
            self.path.write_bytes(original)
            wake.process(self.key, self.path)
            auth.assert_called_once()

    def test_magic_only_and_cooldown(self):
        packet = b"\xff"*6 + bytes(range(6))*16
        with patch.object(wake.socket, "socket") as sock, patch.object(wake, "drain") as drain:
            sock.return_value.__enter__.return_value.recv.side_effect = [packet+b"x", b"question", packet, packet, EOFError]
            with self.assertRaises(EOFError):
                wake.listen(self.key, "127.0.0.1", "00:01:02:03:04:05")
            drain.assert_called_once_with(self.key)
