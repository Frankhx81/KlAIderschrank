# Bildqualität – Prozesscheck für Claude Code

Stand: 30.12.2026

## Auftrag

Schritt 1 soll die 242 Katalogbilder neu aus den unveränderten JPG-Originalen freistellen und vereinheitlichen. Die Originalfotos dürfen nicht verändert, verschoben oder gelöscht werden.

## Aktueller Arbeitsstand

- Branch: `app/v1-codex-merge`
- Sicherer separater Worktree: `F:\KI\Projekte\KlAIderschrank\Worktree-CodexMerge`
- Originalquelle: `F:\KI\Projekte\KlAIderschrank\Frank Fotos\Original`
- 254 Originaldateien im Originalordner; dieser Ordner wurde nicht verändert.
- Zielordner des laufenden Jobs: `output/step1_fixed/`
- Bestehende `app/bilder/*.webp` wurden noch nicht überschrieben.
- Es wurde noch kein Schritt-1-Commit erstellt.

## Skriptänderung

`scripts/fix_originale.py` wurde so erweitert, dass es:

1. pro Inventarbild das gleichnamige JPG im Originalordner sucht,
2. mit `rembg` und `isnet-general-use` neu freistellt,
3. danach Rotation, Kategorie-Padding und 800×800-transparente Canvas anwendet,
4. zunächst nach `output/step1_fixed/<IMG>.webp` schreibt.

Die Eingabe ist damit nicht mehr das bereits fehlerhafte `app/bilder`-WebP, sondern das unveränderte Original-JPG.

## Testnachweis

Der 10-Bilder-Testlauf (`python -u scripts/fix_originale.py --test`) ist erfolgreich durchgelaufen und hat 10 neue WebPs erzeugt. Das Modell wurde geladen. Die Ausgaben enthielten Randwarnungen; diese sind Qualitätsindikatoren und müssen vor der Übernahme gesichtet werden.

## Vollständiger Lauf

Der 242-Bilder-Lauf wurde mit `python -u scripts/fix_originale.py --all` gestartet. Er läuft CPU-basiert und ist deutlich langsamer als erwartet. Während der Übergabe war der Python-Prozess aktiv; die 10 Testausgaben lagen bereits im Zielordner. Es wurde bewusst nicht abgebrochen, damit kein Bild mitten in der Verarbeitung verloren geht.

## Sicherheitsprüfung vor Übernahme

Claude soll nach Abschluss zwingend prüfen:

- exakt 242 Ausgabedateien in `output/step1_fixed/`;
- keine fehlenden Originalzuordnungen;
- alle Bilder 800×800, RGBA/transparenter Hintergrund;
- keine Originaldatei unter `Frank Fotos\Original` geändert (Zeitstempel/Hashes vergleichen);
- auffällige Randwarnungen und die ausdrücklich problematischen IDs visuell prüfen;
- erst danach die geprüften Ergebnisse nach `app/bilder/` übernehmen und den Schritt-1-Commit vorbereiten.

## Noch nicht begonnen

Schritt 2 (Zalando-Katalogbilder), JSON-Felder `bild_original`/`zugehoerig`, Kontaktbogen und Push des neuen Bildbestands sind absichtlich noch nicht ausgeführt. Sie folgen erst nach der Abnahme von Schritt 1.
