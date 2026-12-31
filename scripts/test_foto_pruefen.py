import tempfile
import unittest
from pathlib import Path
from PIL import Image
from foto_pruefen import measure


class PhotoChecks(unittest.TestCase):
    def test_partial_alpha_uses_foreground_denominator(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder)/'partial.png'
            im = Image.new('RGBA', (100,100))
            im.paste((50,50,50,255),(10,10,20,20))
            im.paste((50,50,50,128),(20,10,30,20))
            im.save(path)
            row = measure(path)
            self.assertAlmostEqual(row['partial_alpha'], .5)
            self.assertFalse(row['edge'])
            self.assertEqual(row['bbox'], '[10, 10, 30, 20]')

    def test_empty_image_is_not_an_edge(self):
        with tempfile.TemporaryDirectory() as folder:
            path=Path(folder)/'empty.png'
            Image.new('RGBA',(10,10)).save(path)
            row=measure(path)
            self.assertEqual(row['area'],0)
            self.assertEqual(row['bbox'],'[]')
            self.assertFalse(row['edge'])

    def test_full_frame_is_edge(self):
        with tempfile.TemporaryDirectory() as folder:
            path=Path(folder)/'full.png'
            Image.new('RGBA',(20,30),(10,10,10,255)).save(path)
            row=measure(path)
            self.assertTrue(row['edge'])
            self.assertFalse(row['landscape'])
            self.assertEqual(row['partial_alpha'],0)


if __name__ == '__main__':
    unittest.main()
