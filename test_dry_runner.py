"""Tests mit isolierten synthetischen Daten."""
import contextlib
import io
import json
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import dry_runner as job


class DryTest(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name).resolve()

    def state(self):
        return json.loads((self.root / "demo.json").read_text("utf8"))

    def test_explicit_and_closed(self):
        for args in ([], ["--dry"], ["--dry-run", "--command", "unknown"],
                     ["--dry-run", "--source", "unexpected"]):
            with patch.object(sys, "argv", ["dry_runner.py", *args]), self.assertRaises(SystemExit), \
                    contextlib.redirect_stderr(io.StringIO()), patch.object(job, "simulate") as run:
                job.main()
            run.assert_not_called()
        with self.assertRaises(ValueError):
            job.fixture("unknown")

    def test_limit_and_resume(self):
        a = job.simulate(self.root)
        self.assertEqual((a["phase"], a["units"], a["results"]), ("paused", 1, [3]))
        b = job.simulate(self.root, jobs=3, units=2)
        self.assertEqual((b["phase"], b["units"]), ("budget", 1))
        c = job.simulate(self.root, jobs=3)
        self.assertEqual((c["phase"], c["units"], c["results"]), ("complete", 4, [3, 2, 4]))
        with patch.object(job, "checkpoint", wraps=job.checkpoint) as check:
            self.assertEqual(job.simulate(self.root)["units"], 4)
            self.assertEqual(check.call_count, 1)
        self.assertGreaterEqual(c["heartbeat_ns"], a["heartbeat_ns"])

    def test_invalid_budget(self):
        for kw in (dict(seconds=0), dict(seconds=float("nan")), dict(seconds=11),
                   dict(jobs=4), dict(units=5), dict(jobs=-1), dict(units=0)):
            with self.assertRaises(ValueError):
                job.simulate(self.root, **kw)
        self.assertFalse((self.root / "demo.json").exists())

    def test_interruption_after_reservation(self):
        with patch.object(job, "fixture", side_effect=KeyboardInterrupt), self.assertRaises(KeyboardInterrupt):
            job.simulate(self.root)
        state = self.state()
        self.assertEqual((state["units"], state["reserved"], state["results"]), (1, "schema", []))
        recovered = job.simulate(self.root, units=1)
        self.assertEqual((recovered["phase"], recovered["units"]), ("unresolved", 1))
        self.assertEqual(recovered["results"], [])

    def test_lock(self):
        with job.locked(self.root), self.assertRaises(RuntimeError):
            job.simulate(self.root)
        self.assertFalse((self.root / "demo.json").exists())

    def test_stop_before_start(self):
        (self.root / "STOP").touch()
        with patch.object(job, "fixture", side_effect=AssertionError):
            state = job.simulate(self.root)
        self.assertEqual((state["phase"], state["units"]), ("stopped", 0))

    def test_stop_during_fixture(self):
        original = job.fixture
        def stop_now(name):
            (self.root / "STOP").touch()
            return original(name)
        with patch.object(job, "fixture", stop_now):
            state = job.simulate(self.root, jobs=3)
        self.assertEqual((state["phase"], state["units"], state["results"]), ("stopped", 1, []))

    def test_deadline(self):
        with patch.object(job.time, "monotonic", side_effect=[0, 0, 0, 1, 3]):
            state = job.simulate(self.root, seconds=2)
        self.assertEqual((state["phase"], state["results"]), ("timeout", []))

    def test_reject_modified_budget_and_garbage(self):
        job.simulate(self.root)
        data = self.state()
        data["units"] = 0
        path = self.root / "demo.json"
        for text in [json.dumps(data), "not json", '{"command":"test"}']:
            path.write_text(text, encoding="utf8")
            with self.assertRaises(ValueError):
                job.simulate(self.root)
            self.assertEqual(path.read_text(encoding="utf8"), text)


if __name__ == "__main__":
    unittest.main()
