# Status 30.12.2026

## Codex-Fortschritt 31.12.2026

- 242 Output-WebPs technisch geprüft (800×800, RGBA, lesbar).
- Drei eindeutige Fremdreste in `output/step1_fixed/` korrigiert: `IMG_4582_05`, `IMG_4666`, `IMG_4707`.
- `app/bilder`, `app/bilder-neu`, `kleidung.json` und Original-JPGs unverändert.
- Details: `status/codex-status-31-12.md` und `docs/BILDQUALITAET_ERGEBNIS.md`.
- PR #22 ist weiterhin Draft und nicht zusammengeführt; B12 und die nachgelagerten N1–N3 bleiben offen.

> **Nächster Auftrag für Codex: [docs/AUFTRAG_CODEX_31-12.md](docs/AUFTRAG_CODEX_31-12.md).** Erst sehr gute Fotos, dann App. Er geht den Issues #12, #14 und #15 bis #21 vor.

## Bildverarbeitung — abgeschlossen
- 206 Originalfotos vorhanden
- 11 Gruppenfotos identifiziert und übersprungen (IMG_4580–4586, 4728, 4729, 4751, 4782)
- 48 Crop-Dateien durch ChatGPT erstellt (Schuhe, Gürtel, Krawatten, Mützen)
- Socken (IMG_4751): nicht gecroppt, Farbübersicht für Outfit-Kombination erfasst (~30 Paar, Farben: weiß, schwarz, navy, grau, braun, blau, rot, gemustert)
- Unterwäsche (IMG_4782): übersprungen (irrelevant für Styling)
- **245 Bilder freigestellt — 0 Fehler** (process_all.py, lokal auf Franks PC, 29.12.2026 21:56–22:41)
- Ausgabeformate: Master (PNG, transparent), Inventar (800×800 WebP), Styling (1200×1200 WebP), Verkauf (2000×2000 JPG auf Weiß)
- Stichprobe: Kleidung auf Bügel sauber freigestellt; flache Accessoires (Gürtel, Krawatten) haben leichte Hintergrund-Reste (rembg-Schwäche bei geringem Kontrast)
- Verarbeitungsprotokoll: verarbeitungsprotokoll_claude.csv mit SHA-256-Hashes

## App – Test und Reparaturen (30.12.2026, Branch app/v1-codex-merge)
- Bewertung, Status und Tragehistorie bleiben nach dem Neuladen erhalten. Der Nutzerstand liegt getrennt vom Katalog, alte Speicherstände werden übernommen.
- Vorschläge halten Anlass, Temperatur und Regen als feste Regeln ein. Lieblingsfarben und Stil fließen ein.
- Alternativen sind anklickbar und zeigen Bilder. Suche und Filter wirken zusammen. Aussortierte Teile lassen sich zurückholen.
- Geprüft im Browser: 375 und 1280 Pixel Breite, Neuladen, fehlender Katalog, defekter Speicherstand, Vorschläge für alle Anlässe.
- App-Icons aus dem Logo-Entwurf liegen in app/icons und sind in Seite und Manifest eingetragen.
- Offen: Ein Teil der Katalogeinträge passt nicht zum Bild, dadurch sind einzelne Vorschläge falsch.

## App – Version 1.0 (30.12.2026, Branch app/v1-codex-merge)
- Installierbar und offline nutzbar (app/sw.js): App und schon geladene Bilder aus dem Cache, kleidung.json zuerst aus dem Netz.
- Stil und Lieblingsfarben beeinflussen die Vorschläge und lassen sich oben rechts ändern.
- Outfit-Collage mit echten Bildern, Bewertung per Stern, Tragehistorie, Verkaufsliste mit Preisvorschlag und Anzeigentext.
- Katalog wird beim Laden geprüft. Export als JSON im Schrank, die letzten 3 Stände liegen als Sicherung im Browser.
- Tests: app/tests/test.html im Browser öffnen. Sie nutzen einen eigenen Speicher und ändern keine echten Daten.
- Geprüft bei 375, 768 und 1280 Pixel Breite. Offline-Start und Aktualisierung in Chrome geprüft, auf einem echten iPhone noch nicht.
- Veröffentlichung: Zuerst die Version erhöhen (siehe Version 1.2.1). Danach Branch gh-pages neu erzeugen, er enthält nur den Inhalt von app.

## App – Version 1.1 (30.12.2026, Branch app/v1-codex-merge)
- Einzelne Teile im Look tauschen. Wetter und Anlass bleiben als Regeln gültig.
- Feedback „Gefällt mir“ und „Nicht mein Fall“ gilt für die Kombination aus Oberteil und Hose und wirkt auf die Vorschläge.
- Wäsche: Status in der Detailansicht, eigener Filter im Schrank, „Alles wieder sauber“. Ein Look ersetzt fehlende Teile selbst.
- „Das ziehe ich an“ und „Nicht mein Fall“ lassen sich zurücknehmen.
- Export lässt sich wieder einlesen, auch Dateien aus Version 1.0.
- 54 Tests in app/tests/test.html.

## App – Version 1.2 (30.12.2026, Branch app/v1-codex-merge)
- Alle geschätzten Angaben eines Teils lassen sich in der Detailansicht korrigieren, dazu Hinweis und „Foto passt nicht“.
- Korrekturen liegen im Nutzerstand und haben Vorrang vor kleidung.json, auch nach einer Neuerfassung. Voraussetzung: Die id bleibt gleich.
- Zum Übernehmen in den Katalog: Feld „korrekturen“ im Export (id, Feld, alter und neuer Wert) oder der Bericht unter Feedback.
- Antwortet der Wetterdienst nicht, gilt der letzte Stand bis zu 3 Stunden.
- 61 Tests in app/tests/test.html.

## App – Version 1.2.1 (30.12.2026, Branch app/v1-codex-merge)
- Eine neue Fassung wird erst übernommen, wenn alle App-Dateien dieselbe Version tragen. Sonst bleibt die alte vollständig aktiv.
- Vor jeder Veröffentlichung: Bei Änderungen an der App `python scripts/version_setzen.py 1.3.0` ausführen. Bei reinen Bildänderungen nur BILDER_STAND in app/sw.js um 1 erhöhen.
- Danach app/tests/test.html öffnen. Ein Test meldet vergessene Versionsnummern.
- Die Version steht in der App unten im Feedback-Fenster.

## App – Version 1.2.2 (30.12.2026, Issue 13)
- Kommt die App nach einer Pause wieder in den Vordergrund, holt sie frisches Wetter. Am selben Tag bleibt der Look, an einem neuen Tag gibt es einen neuen.
- Die alte Adresse /app/ leitet ohne 404-Fehler weiter (app/app/index.html).
- Offline erscheinen nur Bilder, die mit der aktuellen Version schon einmal geladen wurden. Für andere steht ein Symbol.

## App – Version 1.3 (30.12.2026)
- Präferenzen: Die App fragt beim Start nicht mehr danach. Sie stehen oben rechts, jede Auswahl wird sofort gespeichert. Ursache war: Ohne „Fertig“ wurde nichts gespeichert.
- Kann der Browser nichts speichern, erscheint ein Hinweis. Im Feedback-Fenster steht, seit wann das Gerät die Daten behält.
- Wetter nennt den Tag. Die Vorhersage reicht 7 Tage.
- Neue Seite „Planen“, erste Fassung: Wochengarderobe mit Anlass je Tag und besondere Anlässe (festlich, schick, Trauerfeier). Der geplante Look steht am jeweiligen Tag unter „Heute“ vorn.
- Kleiderregeln für besondere Anlässe: DRESS_CODES in app/js/outfits.js. Planung im Nutzerstand: Felder plan und events, auch im Export.
- Reisegepäck: ab Version 1.4, siehe docs/KONZEPT_REISEGEPAECK.md.

## App – Version 1.4 (30.12.2026)
- Reisegepäck auf der Seite „Planen“, erste Fassung: Handgepäck, kleiner Koffer oder Auto, Frage nach Sportgepäck, Packliste zum Abhaken, Looks je Tag.
- Ab 1.4.1 lässt sich jedes Teil einzeln tauschen. Der Tausch gilt für alle Reisetage und achtet auf Wetter, Anlass und Platz.
- Richtwerte stehen in LUGGAGE und SPORT_SHARES (app/js/app.js) und volume (app/js/outfits.js). Sie sind geschätzt und im Alltag zu prüfen.

## App – Version 1.5 (30.12.2026)
- Navigation nach dem genehmigten Konzept: Heute, Schrank, Stylist (Woche, Anlässe, Reisen), Entdecken, Profil. Am PC als Leiste links.
- Angaben prüfen: Die App zeigt Vorschläge aus einer Bildprüfung einzeln mit Foto, altem und neuem Wert. Ohne Ja ändert sich nichts. Angenommenes liegt als Korrektur im Nutzerstand, kleidung.json bleibt unverändert.
- Quelle der Vorschläge ist app/vorschlaege.json. Von Frank am 30.12.2026 zur Veröffentlichung freigegeben. Neuere Dateien lassen sich auch unter Profil einlesen. Ein neueres Feld „stand“ legt sie erneut vor.
- Weitere Fotos desselben Teils (Feld ansicht_von) erscheinen beim Hauptteil und nicht mehr als eigenes Teil im Schrank oder im Look.
- Entdecken: lange nicht Getragenes mit fertigem Look, Lücken je Anlass, Verkaufskandidaten.
- Ab 1.5.1 schließt sich ein Formular nicht mehr durch Tippen oder Markieren neben dem Fenster. Beim Schließen mit offenen Eingaben fragt die App: Speichern oder Verwerfen. Nach dem Speichern steht dort „Gespeichert“ oder, falls der Browser es nicht zulässt, eine Fehlermeldung.
- Ab 1.5.1 überschreiben sich zwei offene Fenster nicht mehr gegenseitig.
- 84 Tests in app/tests/test.html. Echtes iPhone noch nicht geprüft.

## Bildprüfung aller Teile (30.12.2026, Claude, Kontaktansicht 250 Pixel, ohne vorher die Katalogangaben zu lesen)
- 242 Einträge angesehen. 173 wichen in mindestens einer Angabe vom Katalog ab, am häufigsten Farbe und Kategorie. Wahrscheinliche Ursache: Namen und Bilder sind stellenweise gegeneinander verschoben (nicht bewiesen, deshalb nie pauschal verschieben).
- 242 Einträge zeigen 209 Teile, 33 sind weitere Fotos.
- 101 App-Bilder waren gedreht, 43 stark beschädigt. Korrigierte Fassungen liegen in app/bilder-neu und haben in der App Vorrang (Feld „bilder“ in vorschlaege.json). 19 stark beschädigte sind noch offen.
- scripts/fix_originale.py dreht Querformat pauschal und beachtet die Kameradrehung nicht. Vor einem weiteren Lauf korrigieren.
- output/visuelle_pruefung: Als geprüft gelten dürfen nur Einträge mit eigenem Befund (11). Der Status der ersten 20 wird vom Skript automatisch gesetzt.

## Offene Aufgaben
- Alte Gruppen-Duplikate aufräumen (cleanup_old_groups.py liegt bereit)
- Kleidungsprofil-Katalog erstellen (Kategorie, Farbe, Material, Saison pro Teil)
- App-Grundgerüst (HTML/CSS/JS, mobile-first) mit echten Daten
- Jobrunner-Sicherheitsfreigabe (Issue #9)

## Werkzeuge
- process_all.py: Batch-Freistellung (lokal, Python + rembg)
- cleanup_old_groups.py: Entfernt 7×4 alte Gruppen-Ausgaben
- Verarbeitungsprotokoll: CSV mit Status, Zeiten, SHA-256

## App – Version 1.6.1 (30.12.2026, veröffentlicht)
- Stilprofile: Eine Vorschlagsdatei kann je Teil Einsatz, Saison, Rolle und einen Kommentar mitbringen (Feld `stil`). Sie steuern nur die Vorschläge und sind in der Detailansicht als Einschätzung beschriftet. Ohne `stil` läuft die App wie bisher.
- Teile nur für Tracht, Weihnachten, Verein, Nacht oder große Abendanlässe kommen nicht mehr in normale Looks.
- Ein Anzug bringt seine Hose mit und belegt im Look den Platz der Hose. Darüber passt nur ein Mantel oder eine Jacke.
- Höchstens ein Blickfang und ein Muster je Look, keine Lederschuhe zur Jogginghose, Winter- und Sommerteile nach Temperatur. Bei Reisen zählen reisetaugliche Teile mehr.
- Stil-DNA unter „Entdecken“: wofür der Schrank taugt und welche Richtung gut ankommt. Gelernt wird aus Sternen, Look-Urteilen und Tragen, ab drei Teilen je Richtung.
- 91 Tests in app/tests/test.html. Auf einem echten iPhone nicht geprüft.

## Inventarabnahme (30.12.2026)
- 120 Teile unabhängig am Original geprüft, 24 weitere strittige groß nachgesehen, 98 mit einem früheren eigenen Befund abgeglichen. Originale unverändert.
- Ergebnis: Die Notizen der Codex-Prüfung sind meist brauchbar, die Konfidenz ist es nicht. Auch bei hoher Konfidenz sind Bilder halb durchsichtig oder beschnitten.
- Ursache der meisten Fehler: Beurteilt wurde das freigestellte Bild auf dunklem Grund, nicht das Original. Kopfstehende Hosen wurden als Rückansicht gedeutet.
- Für weitere Prüfungen: immer das Original ansehen, `verified` nicht aus dem Katalog füllen, `silhouette_complete` am Original messen, Fremdteile nie mit Rechtecken ausschneiden, Prüfsummen nach jeder Bildänderung erneuern.
- Ein versionierter Inventarvorschlag mit Konsistenzprüfung, Sicherung und Rücknahme liegt lokal bereit. Frank hat ihn freigegeben, er gilt auf seinem PC. `app/kleidung.json` im Repository ist unverändert.

## App – Version 1.7.1 (30.12.2026, noch nicht veröffentlicht)
- Seit 1.7.0 vier Seiten statt fünf: Heute, Schrank, Verkaufen, Stylist. Neue Farbpalette.
- `app/bilder-neu` war gelöscht, `app/vorschlaege.json` verwies aber weiter darauf. Dadurch fehlten in 1.7.0 alle Fotos. Der Ordner ist auf Franks Entscheidung wieder da.
- Gemessen: In `app/bilder` liegen 68 Teile quer und 95 berühren den Bildrand, in `app/bilder-neu` sind es 25 (meist Gürtel und Schuhe) und 0.
- 91 Tests bestanden, Klickdurchlauf ohne Meldungen.

## App – Version 1.8.13 (30.12.2026, Pull Request #22, noch nicht zusammengeführt oder veröffentlicht)
- Neu: Zoom im Detail, Rückfall auf das Katalogfoto, Sortierung, Verkaufsstatus mit Gesamtwert, „Passt gut zu“, größere Kästchen, iPhone-Hinweis, sanfte Übergänge, dunkle Ansicht, eigener Fotospeicher für offline.
- Bei der Abnahme behoben: fehlender heller Bildgrund im dunklen Schrank, leere Empfehlungen, falscher Status „Markiert“, Fotoübernahme von älteren Versionen als 1.7, abgeschnittene Namen.
- 107 Tests und die Breitenprüfung bei 320, 375, 768 und 1280 Pixeln in Chrome bestanden. Echtes iPhone nicht geprüft.
