# Bildqualität – aktueller Output-Stand

Stand: 30.12.2026

## Technische Prüfung

- `output/step1_fixed/`: 242 WebP-Dateien
- Abmessungen: 242/242 = 800×800 Pixel
- Farbraum: 242/242 = RGBA
- Lesbarkeit: 242/242 ohne PIL-Lesefehler
- Originalordner: 254 JPG-Dateien; keine Originale geändert
- Kontaktbögen: 13 Dateien unter `output/kontaktboegen/`

## Gezielte Nachbearbeitung

- `IMG_4582_05.webp`: ausschließlich in `output/step1_fixed/` nachbearbeitet. Die braune Oberseite und graue Sohle bleiben erhalten; der zusätzliche Schuh-/Sohlenteil rechts wurde transparent entfernt. `app/bilder/IMG_4582_05.webp` blieb unverändert.
- `IMG_4715.webp`: im vorhandenen Output visuell geprüft; der zuvor gemeldete Fremdbestandteil unter dem Hosensaum ist nicht sichtbar. Keine weitere Änderung vorgenommen.
- `IMG_4666.webp`: separaten Jeans-/Fremdrest unterhalb der Jacke entfernt.
- `IMG_4707.webp`: separaten grauen Streifen unterhalb des T-Shirt-Saums entfernt.

## Abgrenzung

- Keine Datei unter `Frank Fotos/Original` wurde verändert.
- Keine Datei aus dem aktuellen Output wurde nach `app/bilder/` kopiert.
- Der aktuelle Output bleibt bis zur Freigabe außerhalb des produktiven Bildbestands.

## Reproduzierbarkeit

Die gezielten Korrekturen sind in `scripts/fix_known_photo_cases.py` dokumentiert und verändern ausschließlich die drei genannten Dateien unter `output/step1_fixed/`.
