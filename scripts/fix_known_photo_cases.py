"""Reversible, gezielte Nachbearbeitung bekannter Output-Fälle.

Nur abgeleitete Dateien unter output/step1_fixed werden verändert.
Die JPG-Originale und app/bilder bleiben unangetastet.
"""
from pathlib import Path

from PIL import Image, ImageDraw


ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "output" / "step1_fixed"


def remove_right_foreign_object() -> None:
    path = OUT / "IMG_4582_05.webp"
    if not path.exists():
        raise FileNotFoundError(path)

    image = Image.open(path).convert("RGBA")
    # Der Fremdbestandteil liegt rechts außerhalb des eigentlichen Schuhpaares.
    # Die schräge Grenze lässt die sichtbaren Schnürsenkel am rechten Schuh stehen.
    cut = Image.new("L", image.size, 0)
    # Der Hauptschuh endet bei ca. x=570; der Rest ist der zusätzliche Schuh.
    ImageDraw.Draw(cut).rectangle((575, 245, 799, 799), fill=255)
    alpha = image.getchannel("A")
    alpha = Image.composite(Image.new("L", image.size, 0), alpha, cut)
    image.putalpha(alpha)
    # RGB-Reste unter transparenten Pixeln entfernen, damit Viewer keine Schatten zeigen.
    image.putdata([(r, g, b, a) if a else (0, 0, 0, 0) for r, g, b, a in image.getdata()])
    image.save(path, "WEBP", quality=95, method=6)


def remove_bottom_foreign_object(filename: str, y_start: int) -> None:
    path = OUT / filename
    if not path.exists():
        raise FileNotFoundError(path)
    image = Image.open(path).convert("RGBA")
    cut = Image.new("L", image.size, 0)
    ImageDraw.Draw(cut).rectangle((0, y_start, 799, 799), fill=255)
    alpha = Image.composite(Image.new("L", image.size, 0), image.getchannel("A"), cut)
    image.putalpha(alpha)
    image.putdata([(r, g, b, a) if a else (0, 0, 0, 0) for r, g, b, a in image.getdata()])
    image.save(path, "WEBP", quality=95, method=6)


if __name__ == "__main__":
    remove_right_foreign_object()
    remove_bottom_foreign_object("IMG_4666.webp", 708)
    remove_bottom_foreign_object("IMG_4707.webp", 706)
    print("Korrigiert: output/step1_fixed/IMG_4582_05.webp")
    print("Korrigiert: output/step1_fixed/IMG_4666.webp")
    print("Korrigiert: output/step1_fixed/IMG_4707.webp")
