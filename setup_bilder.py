"""Kopiert die Inventar-WebP-Bilder in den App-Ordner app/bilder/.

Statt echte Kopien anzulegen, werden Hardlinks verwendet –
die Dateien belegen keinen zusätzlichen Speicherplatz.

Aufruf: python setup_bilder.py
"""

import os
import shutil

# Pfade
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
INVENTAR_DIR = os.path.join(SCRIPT_DIR, "Frank Fotos", "Freigestellt", "Inventar")
BILDER_DIR = os.path.join(SCRIPT_DIR, "app", "bilder")

def main():
    if not os.path.isdir(INVENTAR_DIR):
        print(f"FEHLER: Inventar-Ordner nicht gefunden: {INVENTAR_DIR}")
        return

    os.makedirs(BILDER_DIR, exist_ok=True)

    copied = 0
    skipped = 0
    errors = 0

    for fname in sorted(os.listdir(INVENTAR_DIR)):
        if not fname.lower().endswith(".webp"):
            continue

        src = os.path.join(INVENTAR_DIR, fname)
        dst = os.path.join(BILDER_DIR, fname)

        if os.path.exists(dst):
            skipped += 1
            continue

        try:
            # Hardlink spart Speicherplatz
            os.link(src, dst)
            copied += 1
        except OSError:
            # Falls Hardlinks nicht möglich, kopieren
            shutil.copy2(src, dst)
            copied += 1
        except Exception as e:
            print(f"FEHLER bei {fname}: {e}")
            errors += 1

    print(f"Fertig: {copied} verlinkt/kopiert, {skipped} übersprungen, {errors} Fehler")
    print(f"Gesamt in {BILDER_DIR}: {len([f for f in os.listdir(BILDER_DIR) if f.endswith('.webp')])} WebP-Dateien")

if __name__ == "__main__":
    main()
