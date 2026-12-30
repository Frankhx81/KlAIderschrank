# QA-Bericht P1 (lokal)

## Automatisch geprüft

- Jeder der 242 Datensätze verweist auf eine vorhandene WebP-Datei: ja.
- Doppelte IDs: keine.
- Fehlende Pflichtfelder: keine leeren Werte bei `status`, `anzahl_getragen`, `bewertung`, `muster` oder `regenfest`.
- Status: alle 242 `verfuegbar`.

## Fachliche Auffälligkeiten

- Das vorhandene Kategorienschema ist feiner als die im Auftrag genannte siebenwertige Liste (z. B. `hemd`, `tshirt`, `sneaker`, `guertel`, `sandale`). Es wird nicht automatisch nivelliert, weil dabei Inventarinformation verloren ginge.
- 31 Datensätze haben `waerme: 0`; betroffen sind überwiegend Accessoires/Gepäck. Für Kleidung ist 1–5 sinnvoll, für diese Objekte muss das Schema ausdrücklich `0/null` erlauben oder eine separate Nicht-anwendbar-Regel erhalten.
- Alle 242 Bewertungen stehen auf `0`. Das ist kein fehlendes Feld, aber die Verkaufsanalyse „Bewertung < 3“ wäre dadurch derzeit nicht aussagekräftig.
- Regenfestigkeit wurde nicht aus Bildern geraten. Regenjacke/Outdoor-Fälle sollten in einer Fachrunde geprüft werden.

## Nicht automatisch geändert

Keine Kategorie-, Wärme- oder Bewertungswerte wurden ohne Bild-/Fachbeleg verändert. Die fehlenden-Feld-Defaults sind bereits vorhanden.
