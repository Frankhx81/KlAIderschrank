# -*- coding: utf-8 -*-
"""Lokale Batch-Freistellung für den KlAIderschrank.
Installation: py -m pip install "rembg[cpu]" pillow
Start: py kleiderschrank_freistellen.py --limit 10
Danach: py kleiderschrank_freistellen.py
"""
from pathlib import Path
import argparse
import io
import csv
import traceback
from PIL import Image, ImageOps, ImageDraw
from rembg import remove, new_session

DEFAULT_ROOT = Path(__file__).resolve().parent / "Fotos"
EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".bmp", ".tif", ".tiff"}

def fitted_image(rgba, size, margin=0.07):
    alpha = rgba.getchannel("A")
    # Weiches Alpha-Rauschen nicht für den Zuschnitt berücksichtigen
    mask = alpha.point(lambda a: 255 if a >= 18 else 0)
    bbox = mask.getbbox()
    if not bbox:
        raise ValueError("Kein sichtbares Objekt erkannt")
    crop = rgba.crop(bbox)
    usable = int(size * (1 - 2 * margin))
    crop.thumbnail((usable, usable), Image.Resampling.LANCZOS)
    out = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    x = (size - crop.width) // 2
    y = (size - crop.height) // 2
    out.alpha_composite(crop, (x, y))
    return out

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--root", type=Path, default=DEFAULT_ROOT)
    parser.add_argument("--model", default="isnet-general-use")
    parser.add_argument("--limit", type=int, default=0, help="Nur erste N unbearbeitete Fotos")
    parser.add_argument("--force", action="store_true", help="Bereits verarbeitete Fotos neu erzeugen")
    args = parser.parse_args()
    src = args.root / "Original"
    dst = args.root / "Freigestellt"
    inventory = dst / "Inventar"
    styling = dst / "Styling"
    selling = dst / "Verkauf"
    for folder in (inventory, styling, selling):
        folder.mkdir(parents=True, exist_ok=True)
    files = sorted(x for x in src.rglob("*") if x.is_file() and x.suffix.lower() in EXTENSIONS)
    if not files:
        raise SystemExit(f"Keine Bilder gefunden: {src}")
    print(f"{len(files)} Bilder gefunden. Modell: {args.model}", flush=True)
    session = new_session(args.model)
    results = []
    processed = 0
    for i, file in enumerate(files, 1):
        relative = file.relative_to(src)
        stem = relative.with_suffix("")
        target_inv = inventory / stem.with_suffix(".webp")
        target_sty = styling / stem.with_suffix(".webp")
        target_sell = selling / stem.with_suffix(".jpg")
        targets = (target_inv, target_sty, target_sell)
        if not args.force and all(t.exists() for t in targets):
            print(f"[{i}/{len(files)}] Übersprungen: {relative}", flush=True)
            continue
        if args.limit and processed >= args.limit:
            break
        for t in targets:
            t.parent.mkdir(parents=True, exist_ok=True)
        print(f"[{i}/{len(files)}] Bearbeite: {relative}", flush=True)
        try:
            with Image.open(file) as original:
                original = ImageOps.exif_transpose(original).convert("RGB")
                # Begrenzte Eingabegröße für bessere CPU-Laufzeit; Original bleibt unverändert.
                original.thumbnail((1800, 1800), Image.Resampling.LANCZOS)
                input_data = io.BytesIO()
                original.save(input_data, format="PNG")
            output_data = remove(input_data.getvalue(), session=session)
            with Image.open(io.BytesIO(output_data)) as cut:
                rgba = cut.convert("RGBA")
                fitted_image(rgba, 800).save(target_inv, "WEBP", quality=88, method=4)
                fitted_image(rgba, 1200).save(target_sty, "WEBP", quality=92, method=4)
                white = Image.new("RGB", (2000, 2000), "white")
                selling_rgba = fitted_image(rgba, 2000)
                white.paste(selling_rgba, (0, 0), selling_rgba.getchannel("A"))
                white.save(target_sell, "JPEG", quality=93, optimize=True)
            results.append((str(relative), "OK", ""))
        except Exception as exc:
            print(f"  FEHLER: {exc}", flush=True)
            results.append((str(relative), "FEHLER", str(exc)))
        processed += 1
    log = dst / "verarbeitungsprotokoll.csv"
    with log.open("a", encoding="utf-8-sig", newline="") as f:
        writer = csv.writer(f, delimiter=";")
        if f.tell() == 0:
            writer.writerow(("Datei", "Status", "Details"))
        writer.writerows(results)
    print(f"Fertig. {processed} Bilder versucht. Ausgabe: {dst}", flush=True)

if __name__ == "__main__":
    main()
