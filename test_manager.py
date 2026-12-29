"""Wiederaufnahme ohne private Bilder, Netzwerk oder Modell."""
import json
import tempfile
import time
import unittest
from pathlib import Path
from unittest.mock import patch

from PIL import Image
import manager as m


def fake():
    def cut(image):
        rgba = image.convert("RGBA")
        rgba.putpixel((0, 0), (0, 0, 0, 0))
        return rgba
    return cut


def blocked():
    time.sleep(20)


def failed():
    raise RuntimeError("Testfehler")


class ManagerTest(unittest.TestCase):
    def setUp(self):
        work = tempfile.TemporaryDirectory()
        self.addCleanup(work.cleanup)
        self.root = Path(work.name)
        self.src = self.root / "Original"
        self.src.mkdir()
        self.dst = self.root / "Freigestellt"
        Image.new("RGB", (40, 60), "blue").save(self.src / "a.jpg")

    def test_resume(self):
        Image.new("RGB", (40, 50), "red").save(self.src / "b.jpg")
        first = m.targets(self.dst, "a.jpg")[0]
        first.parent.mkdir(parents=True)
        Image.new("RGBA", (800, 800), "red").save(first)
        initial = first.read_bytes()
        original = (self.src / "a.jpg").read_bytes()
        self.assertEqual(m.run(self.root, limit=1, factory=fake), 0)
        self.assertEqual(m.status(self.root)["counts"], {"done": 1, "pending": 1})
        self.assertEqual(m.run(self.root, factory=fake), 0)
        self.assertEqual(m.status(self.root)["counts"], {"done": 2})
        self.assertEqual(first.read_bytes(), initial)
        self.assertEqual((self.src / "a.jpg").read_bytes(), original)
        with patch.object(m.mp, "Process", side_effect=AssertionError):
            self.assertEqual(m.run(self.root), 0)
        for out, (_, ext, size) in zip(m.targets(self.dst, "b.jpg"), m.FORMATS):
            with Image.open(out) as im:
                self.assertEqual(im.size, (size, size))
                self.assertEqual(im.mode, "RGB" if ext == ".jpg" else "RGBA")

    def test_failure_and_timeout(self):
        for factory, message in [(failed, "Testfehler"), (blocked, "TimeoutError")]:
            self.assertEqual(m.run(self.root, factory=factory, timeout=3), 1)
            state = m.status(self.root)
            self.assertFalse(state["active"])
            self.assertIn(message, state["error"])
            self.assertEqual(state["counts"], {"pending": 1})
            self.assertIsNotNone(state["worker_exit"])
        self.assertEqual(m.run(self.root, factory=fake), 0)

    def test_changed_source_and_empty_target(self):
        self.assertEqual(m.run(self.root, factory=fake), 0)
        first = m.targets(self.dst, "a.jpg")[0]
        old = first.read_bytes()
        Image.new("RGB", (81, 87), "green").save(self.src / "a.jpg")
        Image.new("RGB", (40, 50), "red").save(self.src / "b.jpg")
        m.targets(self.dst, "b.jpg")[0].touch()
        with patch.object(m.mp, "Process", side_effect=AssertionError):
            self.assertEqual(m.run(self.root), 0)
        self.assertEqual(m.status(self.root)["counts"], {"review": 2})
        self.assertEqual(first.read_bytes(), old)

    def test_running_and_stale(self):
        self.dst.mkdir()
        with m.exclusive(self.dst):
            m.atomic(self.dst / "manager_status.json", json.dumps(
                dict(phase="initializing_model", files={}, pid=123)))
            self.assertTrue(m.status(self.root)["active"])
            with self.assertRaises(RuntimeError):
                m.run(self.root)
        self.assertEqual(m.status(self.root)["phase"], "interrupted")
        self.assertFalse(m.status(self.root)["active"])


if __name__ == "__main__":
    unittest.main()
