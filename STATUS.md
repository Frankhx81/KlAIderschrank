# Status 30.12.2026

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

## App-Grundgerüst — in Entwicklung (Branch: app/grundgeruest-v1)
- 9 Dateien erstellt und auf PC übertragen (30.12.2026)
- index.html: PWA-Shell mit Heute/Schrank/Verkaufen, Anamnese-Overlay
- CSS: Design-System (#1A2342/#F2B632/#E4EBF3, Outfit-Font), Komponenten, responsive
- data.js: LocalStorage, Kategorie-Defaults (20 Kategorien), 6 Demo-Teile
- weather.js: Open-Meteo Lüneburg (kein API-Key, 30-Min-Cache)
- outfits.js: Regelbasierte Vorschläge (Temperatur, Anlass, Farb-Harmonie, Tragehistorie)
- app.js: Navigation, Rendering, Bewertung (👍/👎), Aussortieren, Anamnese
- manifest.json: PWA-Manifest für iPhone-Homescreen
- Offen: kontaktboegen.py ausführen → Kontaktbögen erstellen → Kleidungskatalog (kleidung.json) → echte Daten statt Demo

## Offene Aufgaben
- **Frank muss ausführen:** `python cleanup_old_groups.py` und `python kontaktboegen.py`
- Kleidungsprofil-Katalog erstellen (Kategorie, Farbe, Material, Saison pro Teil)
- App mit echten Daten bestücken (kleidung.json aus Kontaktbögen-Analyse)
- Jobrunner-Sicherheitsfreigabe (Issue #9)

## Werkzeuge
- process_all.py: Batch-Freistellung (lokal, Python + rembg)
- cleanup_old_groups.py: Entfernt 7×4 alte Gruppen-Ausgaben
- kontaktboegen.py: Erstellt Kontaktbögen (20 Teile/Blatt) für KI-Katalogisierung
- Verarbeitungsprotokoll: CSV mit Status, Zeiten, SHA-256
