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
        # Isolierte Worker-Tests. Der echte Auswahlpfad folgt in GateTest.
        def jobs(dst, files):
            return "Test", [k for k, r in files.items() if r["status"] in ("partial", "pending")]
        self.enterContext(patch.object(m, "select_batch", jobs))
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
        existing = Image.new("RGBA", (800, 800), "red")
        existing.putpixel((0, 0), (0, 0, 0, 0))
        existing.save(first)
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


class GateTest(unittest.TestCase):
    def test_bad_target_blocks_approval(self):
        with tempfile.TemporaryDirectory() as work:
            dst = Path(work)
            path = dst / "test.jpg"
            Image.new("RGB", (44, 66), "red").save(path)
            outputs = m.targets(dst, path.name)
            master = m.master_path(dst, path.name)
            m.export(path, outputs, master, fake())
            self.assertEqual(len(m.verify_set(dst, path.name)), 64)
            Image.new("RGBA", (800, 800), "red").save(outputs[0])
            with self.assertRaises(ValueError):
                m.verify_set(dst, path.name)
            valid = Image.new("RGBA", (800, 800), "black")
            valid.putpixel((0, 0), (0, 0, 0, 0))
            valid.save(outputs[0])
            with outputs[1].open("wb") as stream:
                stream.write(b"broken")
            with self.assertRaises(OSError):
                m.verify_set(dst, path.name)

    def test_pilot_and_sample(self):
        with tempfile.TemporaryDirectory() as work:
            dst = Path(work)
            keys = [f"probe{i}.jpg" for i in range(27)]
            records = {key:dict(status="pending", source=[1, 2]) for key in keys}
            entries = {}
            cfg = dict(pilot=keys[:6], stichprobe=keys[6:26], pruefung=entries)

            def gate():
                m.atomic(dst/"sichtfreigabe.json", json.dumps(cfg))
                return m.select_batch(dst, records)

            self.assertEqual(m.select_batch(dst, records)[1], [])
            self.assertEqual(gate()[1], [])
            self.assertEqual(sum(r["status"] == "review" for r in records.values()), 6)
            with patch.object(m, "verify_set", return_value="geprüft"):
                for key in keys[:6]:
                    entries[key] = dict(sicht="bestanden", quelle=[1, 2], ordner="Test", nachweis="geprüft")
                self.assertEqual(gate()[1], keys[6:26])
                records[keys[6]]["status"] = "done"
                self.assertEqual(gate()[1], keys[7:26])
                for key in keys[6:26]:
                    entries[key] = entries[keys[0]].copy()
                self.assertEqual(gate()[1], [])
                cfg["serienfreigabe"] = True
                self.assertEqual(gate()[1], [keys[-1]])
                entries[keys[0]]["nachweis"] = "alt"
                self.assertEqual(gate()[1], [])
            self.assertEqual(gate()[1], [])

    def test_no_plan_no_worker(self):
        with tempfile.TemporaryDirectory() as work:
            root = Path(work)
            (root/"Original").mkdir()
            Image.new("RGB", (20, 20)).save(root/"Original"/"test.jpg")
            with patch.object(m.mp, "Process", side_effect=AssertionError):
                self.assertEqual(m.run(root), 0)
                self.assertEqual(m.status(root)["eligible"], 0)


if __name__ == "__main__":
    unittest.main()
