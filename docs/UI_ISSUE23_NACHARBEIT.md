# UI-Nacharbeit zu #16 und #21

## Version 1.8.18: Verkaufsänderungen bei Speicherfehlern

- #17: `KAData.update` meldet Schreibfehler und stellt vorherige Objektwerte und Nutzerüberschreibungen wieder her. Bisher kam selbst bei vollem Speicher `true` zurück.
- Preis- und Statusfelder zeigen bei einem Fehler wieder den bisherigen Wert; die Verkaufsseite meldet „Nicht gespeichert“. „Doch behalten“ entfernt den Eintrag nur nach erfolgreichem Speichern.
- Regressionstest prüft Preis, Status, Exportzustand und fehlgeschlagenes „Doch behalten“ mit gesperrtem Speicher. Der Exportzeitpunkt wird bewusst aus dem Zustandsvergleich ausgenommen.
- Node und Browser: 116/116 Tests bestanden. Browser-Breitenprüfung: 320, 375, 768, 1280 Pixel bestanden.
- Keine Bilder geändert; keine Pipeline gestartet oder Veröffentlichung vorgenommen.

## Version 1.8.17: Tastatur und Screenreader

- Offene Detail-/Tauschdialoge setzen den App-Hintergrund auf `inert`; Schließen gibt ihn wieder frei.
- Nach Übernahme einer Auswahl wird die neu gerenderte Tauschtaste fokussiert; der Fokus bleibt nicht an einem entfernten Element hängen.
- Kategoriechips melden die Auswahl mit `aria-pressed`. Trefferzahl hat `role=status` und `aria-live=polite`.
- Die Breitenprüfung kontrolliert zusätzlich Hintergrundsperre, Freigabe und Fokus nach Tausch. 320, 375, 768 und 1280 Pixel bestanden.
- 115/115 Logiktests im Browser und Node bestanden. Kein Test auf echtem iPhone; keine Behauptung zur Kompatibilität älterer Browser ohne `inert`-Unterstützung.

## Version 1.8.16: sichere Tauschauswahl

- Veraltete Tauschkandidaten werden abgelehnt, wenn die erneute Prüfung andere Teile einsetzen oder entfernen würde. Der Nutzer erhält einen Hinweis im weiterhin geöffneten Dialog.
- Zwei Regressionstests: gültige Wahl bleibt erhalten; ein inzwischen in der Wäsche liegender Kandidat wird nicht still ersetzt.
- Browser und Node: 115/115 Tests bestanden.
- Breitenprüfung erweitert um Dialogöffnung, kein Austausch vor Auswahl, Abbruch ohne Lookänderung und Bestätigung nach Auswahl. Alle vier Breiten (320, 375, 768, 1280) bestanden.

Basis: PR #22, Commit e025103, eigener Branch `codex/ui-issues-23`.

- #23 gelesen und mit Kommentar 8246628084 bestätigt.
- #16: Kategoriechips bleiben beim Scrollen unter dem Header erreichbar.
- #21: Schrankkarten erscheinen leicht versetzt, maximal 175 ms Verzögerung; reduzierte Bewegung schaltet Animationen ab.
- #21: Eine neue Tragebestätigung gibt auf unterstützten Geräten 15 ms Vibrationsfeedback. Fehlende Unterstützung, gesperrtes API und reduzierte Bewegung werden abgefangen. Erneute Bestätigung bereits getragener Teile löst kein Feedback aus.
- App-Version 1.8.14 in allen neun versionierten Dateien.
- Testfixture korrigiert: Saisonprüfung benutzt einen eigenen Winterdatensatz statt implizit das aktuelle Wetter.

Prüfung: `node scripts/test_app_node.cjs`: 113 Tests, 0 Fehler. Der Runner verwendet isolierten Speicher und eine minimale DOM-Nachbildung; er ersetzt keine Browser-/Layout-/Service-Worker-Prüfung. JS-Syntaxcheck und `git diff --check` bestanden. Visuelle Abnahme, Sticky-Verhalten bei allen Breiten und echte Gerätehaptik stehen aus.

Keine Bilder oder Katalogdateien geändert. Keine foto_v3-Verarbeitung gestartet. PR #22 nicht zusammengeführt, keine Veröffentlichung. Dieser Folgebranch basiert auf #22 und kann nach dessen Freigabe separat geprüft werden.

## Fortsetzung: Version 1.8.15

- #15: Tauschen öffnet eine Auswahl mit bis zu acht unterschiedlichen, vom bestehenden Algorithmus passenden Alternativen. Erst die Wahl übernimmt das Teil; Schließen behält den bisherigen Look. Bei Übernahme wird der Look erneut auf Anlass und Wetter geprüft.
- Browser-Klicktest: „Hemd hellblau tauschen“ öffnet acht Optionen, Wahl „Hemd dunkelbraun“ ersetzt das Oberteil. Chino, Schuhe und Mantel blieben im geprüften Fall erhalten; Rückmeldung „Teil ausgetauscht.“ sichtbar.
- Browser `tests/test.html`: 113/113 bestanden (Version 1.8.15).
- Browser `tests/breiten.html`: 320, 375, 768, 1280 Pixel bestanden. Das sind automatisierte Stichproben, keine vollständige visuelle Abnahme jedes Dialogs.
- Sticky-Filter im Browser mit `position: sticky` und `top: 52px` bestätigt. Schranknavigation zeigt 242 Einträge.
- Vibrationsfeedback auf echtem Gerät weiterhin offen.
- Der erste Klicktest lief noch mit einer älteren gecachten Script-Fassung. Auf einer frischen lokalen Origin wurde der neue Dialog erfolgreich geprüft.
