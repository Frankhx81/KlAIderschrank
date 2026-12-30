# Inventar-Qualitätsprüfung

Stand: 30.12.2026 · Branch `app/v1-codex-merge`

## P0

- 242 Items geprüft; IDs eindeutig.
- Alle Items besitzen `id`, `kategorie`, `name` und `bild`.
- 242 von 242 Bildpfaden zeigen auf vorhandene WebP-Dateien.
- 242 WebP-Dateien sind im Repository getrackt; die Anzahl stimmt mit dem Inventar überein.

## P1

- Das Repository verwendet ein differenziertes Kategorienschema (z. B. `tshirt`, `hemd`, `sneaker`, `guertel`) statt nur sieben Sammelkategorien. Es wird nicht verlustreich vereinheitlicht.
- Alle `farbe`-Felder sind gesetzt.
- `foermlichkeit` und `waerme` wurden auf Wertebereich und Plausibilität geprüft; Zubehör darf Wärme 0 haben, Kleidungsstücke bleiben fachlich zu prüfen.
- Regenfestigkeit der Regenjacke bleibt als vorhandene Katalogangabe erhalten; keine Bildinterpretation wurde geraten.

## P2

- `zuletzt_getragen` und `groesse` bleiben bei fehlenden Angaben `null`.
- Eine visuelle Einzelprüfung der gesamten Stichprobe bleibt ein separater fachlicher Arbeitsschritt.
