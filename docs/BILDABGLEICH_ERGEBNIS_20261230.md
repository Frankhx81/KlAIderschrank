# Bildabgleich und Styling-Katalog – Ergebnis

Stand: 30.12.2026

## Technischer Abschluss

- 242/242 Output-WebPs vorhanden.
- 242/242 Inventar-IDs eindeutig zugeordnet.
- 242/242 Bilder 800×800.
- 13 Doppel-Kontaktbögen mit Original links und Freistellung rechts erzeugt.
- Original-JPGs unverändert.

## Qualitätsprobe

Batch 1 umfasst 20 Items und wurde als Original/Freistellung-Doppelansicht geprüft. Das Verfahren ist geeignet, weil Rotation, Farbabweichungen, Fremdkörper und fehlende Bestandteile direkt nebeneinander erkennbar sind. Für Detailentscheidungen müssen die hochauflösenden Einzeldateien neben dem Kontaktbogen geöffnet werden.

## Katalogschicht

`visual_catalog_review_v1.json` enthält alle 242 IDs und trennt:

- `verified`: direkt aus dem bestehenden Inventar bzw. Dateiintegritätsprüfung;
- `visual_observation`: manuelle Batch-1-Prüfung bzw. `automated_only`;
- `styling_assessment`: vorläufige Styling-Einschätzung;
- `uncertain_personal`: bewusst nicht geraten;
- `quality`: technische Kennwerte und Reviewbedarf.

Die Styling-Einschätzungen sind als vorläufig markiert und überschreiben den führenden Inventarbestand nicht. Unsichere Eigenschaften bleiben offen.

## Auffälligkeiten

Die Freistellung erhält bei vielen Jacken die vorhandenen Kleiderbügel, weil diese im Original mit dem Kleidungsstück überlagert sind. Das ist für eine „echte bereinigte Originalansicht“ nachvollziehbar, für spätere Zalando-Katalogbilder aber ein eigener Retusche-/Katalogschritt. Die Randwarnungen des Skripts sind technische Hinweise und keine automatische Behauptung, dass ein Kleidungsstück abgeschnitten ist.

## ID-Reconciliation

Die frühere Differenz 243/242 erklärt sich durch 243 Quellprofile, 235 kanonische Gruppen-/Einzelrecords und 242 App-Einträge. `IMG_4612` ist eine Fehlaufnahme zu `IMG_4613`; weitere Abweichungen sind Ansichten/Gruppen und keine fehlenden App-Bilder. Details: `INVENTAR_RECONCILIATION_20261230.md`.
