import unittest
import tempfile
import hashlib
from pathlib import Path
from unittest.mock import patch
import preview_job as p


class Preview(unittest.TestCase):
    def setUp(self):
        work = tempfile.TemporaryDirectory()
        self.addCleanup(work.cleanup)
        self.directory = Path(work.name).resolve()
        self.payload = Path(__file__).with_name("synthetic.json").read_bytes()
        self.args = dict(authorised=True, weekly=20, cost=0, pin=hashlib.sha256(self.payload).hexdigest())

    def call(self, **kw):
        return p.inspect_only(self.payload,self.directory,**(self.args|kw))

    def test_denials(self):
        for d in [dict(weekly=None),dict(cost=None),dict(weekly=40),dict(weekly=-1),dict(cost=1),
                  dict(authorised=False),dict(authorised=1),dict(pin="bad"),dict(weekly=True)]:
            with self.assertRaises(PermissionError):
                self.call(**d)
        self.assertFalse((self.directory/"preview.json").exists())

    def test_catalogue(self):
        for bad in (b"{}",self.payload.replace(b"schema",b"run"),self.payload.replace(b"1,",b"2,"),
                    self.payload.rstrip()[:-1]+b',"cmd":"anything"}',b"A"*200):
            with self.assertRaises(ValueError):
                p.inspect_only(bad,self.directory,**(self.args|dict(pin=hashlib.sha256(bad).hexdigest())))

    def test_lock_stop(self):
        with p.locked(self.directory), self.assertRaises(RuntimeError):
            self.call()
        (self.directory/"STOP").touch()
        self.assertEqual(self.call(),"gesperrt")

    def test_replay(self):
        self.assertEqual(self.call(),"Vorschau bestanden")
        self.assertEqual(self.call(),"bereits gesichtet")

    def test_unknown_reservation(self):
        with patch.object(p.time,"monotonic",side_effect=[0,1,6]):
            self.assertEqual(self.call(),"ungeklärt")
        self.assertEqual(self.call(),"ungeklärt")

    def test_corrupt(self):
        (self.directory/"preview.json").write_text("{}",encoding="utf8")
        with self.assertRaises(ValueError):
            self.call()
