# Offline-Kombinationen · #5

Die Erweiterung bindet an die bisherige lokale Profilseite an. Der private Generator setzt looks.html an den Anfang von main und looks.js hinter die bestehende Zeichnungsfunktion im abgeschlossenen lokalen Dokument. Browser ohne Netzwerk testen. Der Git-Entwurf enthält nur Komponenten und synthetische Beispiele. Der Datenbestand, die fertige lokale HTML und der Generator mit den privaten Pfaden bleiben auf dem Gerät.

Die Basisansicht stellt records, pictures, key und show bereit. Erforderlich sind stabile Einzel-IDs, Merkmale mit Wert und Bestätigung sowie ein lokales Vorschaubild je ID. Der Verlauf wird getrennt nach dem lokalen Speicherschlüssel geführt. window.lookState stellt Abfragen, Validierung und Wiederherstellung für die lokale Sicherung bereit. Für die gemeinsame Arbeit den vorhandenen Inventarstand samt Korrekturen lokal über dessen JSON-Sicherung übernehmen.

## Verhalten

Die Auswahl vergleicht Anlass, vorhandene Farbangaben und Kategorien. Nur bestätigte oder korrigierte Passformangaben zählen als Passformnachweis. Ein Schnitt beschreibt die sichtbare Form. Unbestätigte Daten senken die Bewertung. Ein fehlendes Unterteil wird benannt. Erst Wahl und anschließende Bestätigung der tatsächlich getragenen Teile schreiben einen Trageeintrag. Vorschlag, Merken und Abbruch bleiben getrennt.

Die Rangfolge ist eine Heuristik und keine Behauptung über Dresscodes, Größe oder Verfügbarkeit. Vorerst eine lokale Schrankansicht je Browserstand. Familienfreigabe, Datenabgleich und externe Integrationen sind nicht Bestandteil dieses Entwurfs. Die Anwendung verwendet eine Datei pro lokalem Stand. Vor einem Browserwechsel sichern und gezielt laden.

Test mit Node-Standardbibliothek: `node test_looks.cjs`. Zusätzlich Offline-Browsertest der lokal erzeugten Seite mit 390, 768 und 1366 Pixel Viewportbreite: Grid, Bilddekodierung, Grundauswahl, Anlass, Tausch, Abbruch, Einzelbestätigung, Neuladen und JSON-Export. Geräteabnahme bleibt offen. Rücknahme durch Wechsel zur ursprünglichen Profilansicht. Eine bestehende Sicherung vor dem Wechsel behalten.
