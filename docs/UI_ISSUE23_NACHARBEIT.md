# UI-Nacharbeit zu #16 und #21

Basis: PR #22, Commit e025103, eigener Branch `codex/ui-issues-23`.

- #23 gelesen und mit Kommentar 8246628084 bestätigt.
- #16: Kategoriechips bleiben beim Scrollen unter dem Header erreichbar.
- #21: Schrankkarten erscheinen leicht versetzt, maximal 175 ms Verzögerung; reduzierte Bewegung schaltet Animationen ab.
- #21: Eine neue Tragebestätigung gibt auf unterstützten Geräten 15 ms Vibrationsfeedback. Fehlende Unterstützung, gesperrtes API und reduzierte Bewegung werden abgefangen. Erneute Bestätigung bereits getragener Teile löst kein Feedback aus.
- App-Version 1.8.14 in allen neun versionierten Dateien.
- Testfixture korrigiert: Saisonprüfung benutzt einen eigenen Winterdatensatz statt implizit das aktuelle Wetter.

Prüfung: `node scripts/test_app_node.cjs`: 113 Tests, 0 Fehler. Der Runner verwendet isolierten Speicher und eine minimale DOM-Nachbildung; er ersetzt keine Browser-/Layout-/Service-Worker-Prüfung. JS-Syntaxcheck und `git diff --check` bestanden. Visuelle Abnahme, Sticky-Verhalten bei allen Breiten und echte Gerätehaptik stehen aus.

Keine Bilder oder Katalogdateien geändert. Keine foto_v3-Verarbeitung gestartet. PR #22 nicht zusammengeführt, keine Veröffentlichung. Dieser Folgebranch basiert auf #22 und kann nach dessen Freigabe separat geprüft werden.
