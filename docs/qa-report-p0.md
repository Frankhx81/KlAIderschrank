# QA-Bericht P0 (lokal)

Stand: 30.12.2026

- Datensätze in `app/kleidung.json`: 242
- WebP-Dateien in `app/bilder/`: 243
- Doppelte IDs: 0
- Leere Namen: 0
- Fehlende Bildpfade bzw. nicht vorhandene Bilddateien: 0
- Kategorien leer/null: 0
- Werte außerhalb 1–5: 31 Datensätze, ausschließlich `waerme: 0` bei Zubehör-/Gepäckartikeln (z. B. Skitasche, Gürtel, Krawattennadel). Das ist eine Schemaabweichung und wird nicht stillschweigend in Wärme 1 umgedeutet.

Die Differenz 243 WebP zu 242 Inventaritems ist ein abgeleitetes Bild-Überhangthema und kein Beleg für ein fehlendes Inventarbild. Vor einer Löschung muss die Bildzuordnung fachlich geklärt werden.

## Blocker

Der Auftrag verlangt Bilder in Git. `GitProjekt/AGENTS.md` verbietet jedoch persönliche Fotos in Git. Die WebP-Dateien bleiben daher lokal; kein Upload wurde ausgeführt.
