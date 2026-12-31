# Codex-Statusbericht – 31.12.2026

Branch: `app/v1-codex-merge`

## Aktueller Arbeitsstand

- Der Folgeauftrag `docs/AUFTRAG_CODEX_31-12.md` ist maßgeblich.
- Foto-Outputs bleiben lokal in `output/`; `app/bilder`, `app/bilder-neu`, `app/kleidung.json` und Original-JPGs wurden nicht überschrieben.
- Die App-Nacharbeit aus PR #22 ist nicht in diesen Branch übernommen. PR #22 ist weiterhin ein Draft und nicht gemergt.

## Fotoergebnisse

- `output/step1_fixed/`: 242 WebPs vorhanden.
- Technische Prüfung: 242/242 sind lesbare 800×800-RGBA-Dateien.
- `output/kontaktboegen/`: 13 Kontaktbögen vorhanden.
- Visuell nachbearbeitet in `output/step1_fixed/`:
  - `IMG_4582_05.webp`: rechter Fremdschuh/-sohlenrest entfernt; braune Schuhfarbe erhalten.
  - `IMG_4666.webp`: separater Jeansrest unterhalb der Jacke entfernt.
  - `IMG_4707.webp`: grauer Streifen unterhalb des T-Shirt-Saums entfernt.
- `IMG_4715.webp` wurde visuell geprüft und nicht weiter verändert; der gemeldete Fremdbestandteil ist im aktuellen Output nicht sichtbar.
- Die Korrekturen sind reproduzierbar in `scripts/fix_known_photo_cases.py` dokumentiert.
- Die aktuellen Outputs sind nicht nach `app/bilder/` kopiert und nicht committed.

## Technische Sicherungen

- Commit `633ddd4`: gezielte Fremdreste aus Output-Dateien entfernt und Bildqualitätsbericht aktualisiert.
- `docs/BILDQUALITAET_ERGEBNIS.md`: technische Prüfung und Korrekturen dokumentiert.
- Keine Originaldatei unter `Frank Fotos/Original` wurde verändert.

## App- und Issue-Stand

- PR #22: App 1.8.12, B1–B11 umgesetzt; B12-Browserabnahme offen; Draft, nicht gemergt.
- Die Nacharbeiten N1–N3 dürfen laut Folgeauftrag erst nach der Zusammenführung von PR #22 beginnen.
- Issue #12 und #14 sind inhaltlich vorbereitet, aber wegen fehlender Franks-Abnahme der Bildausgaben nicht abgeschlossen.

## Offen / Blocker

- Für den Fotoauftrag fehlen A1–A14 des Folgeauftrags (bria-Probe, vollständige Original-gegen-Ergebnis-Sichtprüfung, Notenübersicht und Neuaufnahmeliste).
- `IMG_4582_05` ist lokal bereinigt, aber noch nicht produktiv übernommen.
- Die Detailaufnahmen mit unvollständiger Silhouette bzw. Hand-/Innenfutterkontext bleiben schwierige Fälle und werden nicht automatisch beschnitten.
- Die Freigabe zur Übernahme der neuen Output-Bilder nach `app/bilder/` steht aus.
