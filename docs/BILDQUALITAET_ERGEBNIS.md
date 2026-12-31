# Bildqualität – aktueller Output-Stand

## Nachprüfung mit einheitlicher Messmethode (31.12.2026)

`scripts/foto_pruefen.py` wurde auf alle drei Bildsätze angewandt. Gezählt wird teiltransparentes Alpha von 17 bis 239 relativ zur sichtbaren Fläche (Alpha >16). Die Definition unterscheidet sich von älteren Berichten; Zahlen daher nicht direkt vergleichen.

| Bildsatz | Dateien | Lesefehler | Randberührung | Teiltransparent >3 % |
|---|---:|---:|---:|---:|
| app/bilder | 242 | 0 | 92 | 45 |
| app/bilder-neu | 242 | 0 | 0 | 50 |
| output/step1_fixed | 242 | 0 | 0 | 143 |

Die bisherige Aussage „242 gültige RGBA-Dateien“ ist keine visuelle Qualitätsfreigabe. Insbesondere `step1_fixed` eignet sich aufgrund der Alpha-Befunde nicht zur pauschalen Übernahme. Die Randwerte beziehen sich auf Pixel mit Alpha >16.

### Hochauflösende Exportprobe aus vorhandenen Bria-Masken

- Vier Kandidaten: IMG_4733, IMG_4745, IMG_4764 und IMG_4776.
- Lokal: `output/foto_v3/codex-export-probe/`, jeweils `master`, `gross`, `app`.
- Die Exporte verwenden Originalpixel und vorhandene Masken, EXIF-Drehung und einen Vergleich der Vierteldrehungen mit `bilder-neu`. Keine Modellinferenz und kein Download gestartet.
- Vor und nach jedem Export wurde der SHA-256 des verwendeten Originals verglichen. Alle vier blieben identisch.
- Vier App-Dateien: 800×800, 53.330–104.722 Bytes, keine Randberührung, teiltransparent 1,32–1,88 % nach obiger Definition.
- Alle vier brauchen weiterhin Sichtabnahme. Automatisch vorgeschlagene Rotation ist keine bestätigte Orientierung. Flächenabweichungen über 8 % können durch andere Zentrierung/Skalierung entstehen und belegen allein keinen Stoffverlust.
- Die Exportprobe besitzt keine Endnoten. Beim Laden der Original-/Ergebnisansicht meldete das Bildwerkzeug ein Ausgabelimit und verwarf eine Ansicht. Damit ist der vorgeschriebene visuelle Vergleich nicht vollständig belegt.
- CSV/JSON-Messwerte und Prüfsummen liegen ausschließlich lokal unter `output/codex-qa/` bzw. `exports.json` der Exportprobe.

`scripts/foto_pruefen.py` ist ein Teil von A11: fehlende IDs, Lesefehler, Alpha, Rand, Flächenabweichung, Schärfekennzahl und Hash. Inselprüfung fehlt noch. A11 ist damit nicht vollständig abgeschlossen. Drei synthetische Tests prüfen Alpha-Bezugsfläche, leere Maske und Randberührung.

`scripts/foto_exportieren.py` ist ein Exportwerkzeug für bestehende Masken; A1 (Modelllauf), A8 (Kanten), A9 (Licht/Farbe) und A12 (Sichtabnahme) sind dadurch nicht erledigt.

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
