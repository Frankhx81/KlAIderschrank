"""Setzt die App-Version in allen App-Dateien.

Aufruf im Repository: python scripts/version_setzen.py 1.3.0

Die App übernimmt eine neue Fassung nur, wenn alle Dateien dieselbe Version tragen.
"""
import pathlib
import re
import sys

APP = pathlib.Path(__file__).resolve().parent.parent / "app"
MARKED = ["index.html", *(str(p.relative_to(APP)) for d in ("css", "js") for p in sorted((APP / d).glob(f"*.{d}")))]


def main():
    if len(sys.argv) != 2 or not re.fullmatch(r"\d+\.\d+\.\d+", sys.argv[1]):
        sys.exit("Aufruf: python scripts/version_setzen.py 1.3.0")
    version = sys.argv[1]
    jobs = [(name, rb"App-Version [\d.]+", f"App-Version {version}") for name in MARKED]
    jobs.append(("sw.js", rb"APP_VERSION = '[\d.]+'", f"APP_VERSION = '{version}'"))

    # Erst alles prüfen, dann schreiben, damit nie nur ein Teil geändert wird
    changed = {}
    for name, pattern, new in jobs:
        content, count = re.subn(pattern, new.encode(), (APP / name).read_bytes())
        if count != 1:
            sys.exit(f"Abbruch, nichts geändert: {name} enthält {count} statt 1 Versionsangabe")
        changed[name] = content
    for name, content in changed.items():
        (APP / name).write_bytes(content)
    print(f"Version {version} in {len(changed)} Dateien gesetzt")


main()
