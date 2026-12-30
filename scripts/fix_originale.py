#!/usr/bin/env python3
"""
Schritt 1: Originalbilder bereinigen
- Rotation korrigieren (Querformat → Hochformat wo nötig)
- Auf Inhalt zuschneiden mit Kategorie-abhängigem Rand
- Einheitliche Canvas-Größe (800x800, transparenter Hintergrund)
- Kleidungsstücke dürfen nicht abgeschnitten sein

Verwendung:
  python3 scripts/fix_originale.py --test          # 10 Testbilder
  python3 scripts/fix_originale.py --all           # Alle Bilder
  python3 scripts/fix_originale.py IMG_1234.webp   # Einzelnes Bild
"""

import argparse
import json
import os
import sys
from pathlib import Path

# Auf diesem Windows/CPU-Setup blockiert pymatting sonst bereits beim Import.
# Die Freistellung selbst nutzt weiterhin das rembg-Modell; nur der optionale
# JIT-Pfad von pymatting wird deaktiviert.
os.environ.setdefault("NUMBA_DISABLE_JIT", "1")

try:
    from PIL import Image
except ImportError:
    print("Pillow nicht installiert. Bitte: pip install Pillow")
    sys.exit(1)

try:
    from rembg import remove, new_session
except ImportError:
    print("rembg nicht installiert. Bitte: pip install rembg[cpu]")
    sys.exit(1)

# Konfiguration
CANVAS_SIZE = 800
OUTPUT_DIR = Path("output/step1_fixed")
ORIGINALS_DIR = Path(r"F:\KI\Projekte\KlAIderschrank\Frank Fotos\Original")

# Testbilder (10 verschiedene Kategorien)
TEST_IMAGES = [
    "IMG_4657.webp",     # tshirt
    "IMG_4607.webp",     # hemd
    "IMG_4592.webp",     # hoodie
    "IMG_4730.webp",     # jeans
    "IMG_4580_01.webp",  # sandale
    "IMG_4582_05.webp",  # sneaker
    "IMG_4729_02.webp",  # krawatte
    "IMG_4728_02.webp",  # guertel
    "IMG_4604.webp",     # sakko
    "IMG_4715.webp",     # shorts
]

# Kategorien, die von Natur aus breiter als hoch sind
LANDSCAPE_CATEGORIES = {"guertel", "hosentraeger"}

# Kategorien, die von Natur aus schmal/lang sind
NARROW_CATEGORIES = {"krawatte", "guertel", "hosentraeger", "schal", "einstecktuch"}

# Padding in % der Inhaltsgröße (pro Seite)
PADDING_PCT = {
    "default": 0.08,
    "guertel": 0.15,
    "krawatte": 0.15,
    "hosentraeger": 0.15,
    "schal": 0.10,
    "einstecktuch": 0.12,
    "manschettenknopf": 0.20,
}


def load_kleidung_json(repo_root: Path) -> dict:
    """Lade kleidung.json und baue Lookup: Dateiname → Kategorie."""
    json_path = repo_root / "app" / "kleidung.json"
    with open(json_path, "r", encoding="utf-8") as f:
        items = json.load(f)
    lookup = {}
    for item in items:
        bild = item.get("bild", "")
        if bild:
            fname = bild.split("/")[-1]
            lookup[fname] = item.get("kategorie", "unknown")
    return lookup


def get_content_bbox(img: Image.Image) -> tuple:
    """Finde den Bounding-Box des nicht-transparenten Inhalts."""
    if img.mode != "RGBA":
        img = img.convert("RGBA")
    # Alpha-Kanal extrahieren
    alpha = img.split()[3]
    bbox = alpha.getbbox()
    return bbox


def should_rotate(img: Image.Image, kategorie: str) -> bool:
    """Prüfe ob das Bild gedreht werden muss.

    Querformat-Bilder von Kategorien, die normalerweise hochkant sind,
    müssen um 90° gedreht werden.
    """
    w, h = img.size
    is_landscape = w > h

    # Gürtel und Hosenträger dürfen quer sein
    if kategorie in LANDSCAPE_CATEGORIES:
        return False

    # Alles andere: wenn quer, dann drehen
    if is_landscape and (w / h) > 1.15:  # Deutlich quer, nicht nur knapp
        return True

    return False


def find_original(img_path: Path) -> Path | None:
    """Findet das unveränderte JPG mit demselben IMG-Stamm."""
    for ext in (".JPG", ".jpg", ".JPEG", ".jpeg"):
        candidate = ORIGINALS_DIR / f"{img_path.stem}{ext}"
        if candidate.exists():
            return candidate
    return None


def fix_image(img_path: Path, kategorie: str, output_path: Path, session) -> dict:
    """Ein Bild bereinigen und als 800x800 Canvas speichern."""
    original_path = find_original(img_path)
    if original_path is None:
        return {"file": img_path.name, "kategorie": kategorie,
                "problems": [f"FEHLER: Original nicht gefunden für {img_path.stem}"]}

    # Freistellung immer neu aus dem unveränderten JPG erzeugen.
    with Image.open(original_path) as source:
        source = source.convert("RGBA")
        cutout = remove(source, session=session)
        img = cutout.convert("RGBA")
    original_size = img.size

    result = {
        "file": img_path.name,
        "kategorie": kategorie,
        "original_size": f"{original_size[0]}x{original_size[1]}",
        "rotated": False,
        "problems": [],
    }

    # 1. Rotation prüfen und korrigieren
    if should_rotate(img, kategorie):
        img = img.rotate(-90, expand=True)
        result["rotated"] = True
        result["problems"].append("Querformat -> Hochformat gedreht")

    # 2. Bounding Box des Inhalts finden
    bbox = get_content_bbox(img)
    if bbox is None:
        result["problems"].append("FEHLER: Kein sichtbarer Inhalt")
        return result

    x1, y1, x2, y2 = bbox
    content_w = x2 - x1
    content_h = y2 - y1

    # Prüfen ob Inhalt am Rand abgeschnitten ist
    w, h = img.size
    edge_threshold = 3  # Pixel
    if y1 < edge_threshold:
        result["problems"].append("Inhalt berührt oberen Rand (evtl. abgeschnitten)")
    if y2 > h - edge_threshold:
        result["problems"].append("Inhalt berührt unteren Rand (evtl. abgeschnitten)")
    if x1 < edge_threshold:
        result["problems"].append("Inhalt berührt linken Rand (evtl. abgeschnitten)")
    if x2 > w - edge_threshold:
        result["problems"].append("Inhalt berührt rechten Rand (evtl. abgeschnitten)")

    # 3. Padding berechnen (Kategorie-abhängig)
    pad_pct = PADDING_PCT.get(kategorie, PADDING_PCT["default"])
    pad_x = int(content_w * pad_pct)
    pad_y = int(content_h * pad_pct)

    # Zuschnitt mit Padding (aber nicht über Bildgrenzen hinaus)
    crop_x1 = max(0, x1 - pad_x)
    crop_y1 = max(0, y1 - pad_y)
    crop_x2 = min(w, x2 + pad_x)
    crop_y2 = min(h, y2 + pad_y)

    cropped = img.crop((crop_x1, crop_y1, crop_x2, crop_y2))
    crop_w, crop_h = cropped.size

    # 4. In Canvas einpassen (800x800, transparenter Hintergrund)
    canvas = Image.new("RGBA", (CANVAS_SIZE, CANVAS_SIZE), (0, 0, 0, 0))

    # Skalierungsfaktor: Inhalt soll max 90% der Canvas-Fläche nutzen
    usable = int(CANVAS_SIZE * 0.90)
    scale = min(usable / crop_w, usable / crop_h)

    # Nicht hochskalieren über 1.0
    if scale > 1.0:
        scale = 1.0

    new_w = int(crop_w * scale)
    new_h = int(crop_h * scale)

    resized = cropped.resize((new_w, new_h), Image.LANCZOS)

    # Zentriert auf Canvas platzieren
    paste_x = (CANVAS_SIZE - new_w) // 2
    paste_y = (CANVAS_SIZE - new_h) // 2
    canvas.paste(resized, (paste_x, paste_y))

    # 5. Speichern
    output_path.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(output_path, "WEBP", quality=90)

    file_size_kb = output_path.stat().st_size / 1024
    result["output_size"] = f"{CANVAS_SIZE}x{CANVAS_SIZE}"
    result["content_area"] = f"{new_w}x{new_h}"
    result["scale"] = f"{scale:.2f}"
    result["file_size_kb"] = f"{file_size_kb:.0f}"

    if not result["problems"]:
        result["problems"].append("OK")

    return result


def main():
    parser = argparse.ArgumentParser(description="Originalbilder bereinigen (Schritt 1)")
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument("--test", action="store_true", help="10 Testbilder verarbeiten")
    group.add_argument("--all", action="store_true", help="Alle Bilder verarbeiten")
    parser.add_argument("--resume", action="store_true", help="Vorhandene Ausgaben überspringen")
    group.add_argument("files", nargs="*", default=[], help="Einzelne Dateien")
    args = parser.parse_args()

    # Repo-Root finden
    script_dir = Path(__file__).parent
    repo_root = script_dir.parent
    bilder_dir = repo_root / "app" / "bilder"
    output_dir = repo_root / OUTPUT_DIR

    if not bilder_dir.exists():
        print(f"FEHLER: {bilder_dir} nicht gefunden")
        sys.exit(1)

    # Kategorie-Lookup laden
    kategorie_lookup = load_kleidung_json(repo_root)

    # Dateien bestimmen
    if args.test:
        files = [bilder_dir / f for f in TEST_IMAGES]
    elif args.all:
        files = sorted(bilder_dir.glob("*.webp"))
    else:
        files = [bilder_dir / f for f in args.files]

    print(f"Verarbeite {len(files)} Bilder...")
    print(f"Ausgabe: {output_dir}")
    print("-" * 70)

    print("Lade rembg-Modell isnet-general-use (beim ersten Lauf ggf. Download)...")
    session = new_session("isnet-general-use")

    results = []
    for img_path in files:
        if not img_path.exists():
            print(f"WARNUNG: {img_path.name} nicht gefunden, übersprungen")
            continue

        kategorie = kategorie_lookup.get(img_path.name, "unknown")
        output_path = output_dir / img_path.name

        if args.resume and output_path.exists():
            print(f"SKIP {img_path.name}: Ausgabe existiert bereits")
            continue

        print(f"START {img_path.name}", flush=True)
        result = fix_image(img_path, kategorie, output_path, session)
        results.append(result)

        status = "OK" if "OK" in result["problems"] else "WARN"
        print(f"  {status} {result['file']:25s} ({kategorie:12s}) "
              f"{result['original_size']:>9s} -> {result.get('output_size', 'FEHLER'):>9s} "
              f"{'GEDREHT ' if result['rotated'] else ''}"
              f"{', '.join(result['problems'])}")

    print("-" * 70)
    ok_count = sum(1 for r in results if "OK" in r["problems"])
    warn_count = len(results) - ok_count
    print(f"Fertig: {ok_count} OK, {warn_count} mit Hinweisen")
    print(f"Ergebnisse in: {output_dir}")


if __name__ == "__main__":
    main()
