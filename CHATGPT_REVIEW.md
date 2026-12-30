# KlAIderschrank — Übergabe an ChatGPT für Review

Stand: 30.12.2026, 13:00

## Was bisher passiert ist

1. **Bildverarbeitung (erledigt):** 206 Originalfotos + 48 Crops (von ChatGPT) = 243 Kleidungsstücke freigestellt. Vier Ausgabeformate: Master (PNG transparent), Inventar (800×800 WebP), Styling (1200×1200 WebP), Verkauf (2000×2000 JPG auf Weiß). Alles lokal mit rembg verarbeitet, 0 Fehler.

2. **Katalog (erledigt):** `kleidung.json` mit 243 Einträgen. Visuell aus 13 Kontaktbögen erfasst. Felder: id, kategorie, name, farbe, farbe2, muster, foermlichkeit (1-5), waerme (1-5), regenfest, groesse, marke, status, bewertung, bild.

3. **App-Grundgerüst (aktueller Stand):** Branch `app/grundgeruest-v1` auf GitHub. Reine HTML/CSS/JS-App, kein Framework, kein Build-Step.

---

## Dateistruktur der App

```
app/
├── index.html          # PWA-Shell, drei Seiten, Anamnese-Overlay
├── manifest.json       # PWA für iPhone-Homescreen
├── kleidung.json       # 243 Kleidungsstücke (NICHT in Git, nur lokal)
├── css/
│   ├── base.css        # CSS Custom Properties, Farben, Schriftart "Outfit"
│   ├── components.css  # Buttons, Cards, Grid, Modal, Badges
│   └── pages.css       # Seitenspezifisch, Anamnese-Overlay, responsive
├── js/
│   ├── data.js         # KAData: Laden, Suchen, Filtern, LocalStorage
│   ├── weather.js      # KAWeather: Open-Meteo API Lüneburg
│   ├── outfits.js      # KAOutfits: Regelbasierte Outfit-Vorschläge
│   └── app.js          # KAApp: Navigation, Events, Rendering
└── bilder/             # Inventar-WebP-Bilder (Hardlinks, NICHT in Git)
    └── .gitkeep
```

## Design-System

- **Farben:** `#1A2342` (Dunkelblau/Hintergrund), `#F2B632` (Ocker/Akzent), `#E4EBF3` (Hellblau-Grau/Cards), `#4C587A` (Muted Text), `#FFFFFF` (Cards)
- **Schrift:** Outfit (Google Fonts), Gewichte 400/500/600/700
- **Layout:** Mobile-first, max-width 480px, Safe-Area-Insets für iPhone
- **Navigation:** Bottom-Tab-Bar mit drei Seiten: Heute, Schrank, Verkaufen

## Architektur (4 JS-Module, alle als IIFE)

### 1. KAData (data.js)
- Lädt `kleidung.json` per fetch oder XMLHttpRequest (file://-Fallback)
- Fallback-Kette: fetch → XHR → LocalStorage → Demo-Daten
- 38 Kategorie-Defaults mit Wärme/Förmlichkeit/Regenfest
- Methoden: `load()`, `getAll()`, `getById()`, `search()`, `getByFilter()`, `getSellCandidates()`, `markWorn()`, `update()`, `saveProfile()`, `hasProfile()`
- Speichert Zustand in LocalStorage

### 2. KAWeather (weather.js)
- Open-Meteo API, Lüneburg (53.2464, 10.4115)
- Kein API-Key nötig, 30-Minuten-Cache
- Liefert Temperatur, Wetter-Icon, Tages-Min/Max
- `getCondition()` gibt vereinfachte Kategorie zurück (kalt/mild/warm/heiss/regen)

### 3. KAOutfits (outfits.js)
- Regelbasierte Outfit-Zusammenstellung
- Slots: Oberteil, Unterteil, Jacke (bei kalt/regen), Schuh, Accessoire
- Scoring basiert auf: Temperatur-Match, Anlass-Förmlichkeit, Farb-Harmonie, Tragehistorie (länger nicht getragen = bevorzugt)
- Liefert Top-5-Vorschläge mit Begründung

### 4. KAApp (app.js)
- Navigation zwischen drei Seiten
- Heute-Seite: Wetter + Outfit-Vorschlag als Collage mit Alternativen
- Schrank-Seite: Suchfeld + Filter-Chips + Grid aller Kleidungsstücke
- Verkaufen-Seite: Aussortierte Teile mit Rückgängig-Option
- Detail-Modal: Bild, Metadaten, Bewertung (👍/👎), Aussortieren
- Anamnese: Style-Auswahl + Lieblingsfarben beim ersten Start

## Bekannte Einschränkungen / Review-Punkte

### Funktional
1. **Outfit-Algorithmus ist simpel:** Zufällige Auswahl mit Scoring, keine echte Stil-Analyse. Farbharmonie nur über Blacklist (keine Farblehre).
2. **Keine Kalender-Integration:** Anlass wird manuell gewählt, kein Abgleich mit Terminen.
3. **Keine Wäsche-Tracking:** Status "in der Wäsche" fehlt im UI (Datenfeld existiert).
4. **Verkaufen-Seite ohne Vinted/Kleinanzeigen-Anbindung:** Nur lokale Markierung, kein Export.
5. **Anamnese zu kurz:** Nur Style + Lieblingsfarben. Laut UX-Konzept (PR #7) sind mehr Fragen geplant.

### Technisch
6. **Kein Service Worker:** PWA-Shell vorhanden, aber offline funktioniert nicht.
7. **Bilder nur lokal:** `bilder/`-Ordner wird per Hardlink befüllt, nicht über GitHub. Für Web-Deployment müssten Bilder anders bereitgestellt werden.
8. **Keine Tests:** Kein einziger Unit- oder Integrationstest.
9. **Daten nur in LocalStorage:** Kein Sync zwischen Geräten, keine Cloud-Anbindung.
10. **Styling-Bilder (1200×1200) werden nicht genutzt:** App zeigt nur Inventar-Bilder (800×800).

### UX-Konzept (PR #7, Branch product/ux-discovery-v1)
Es gibt ein ausführliches UX-Konzept in `docs/PRODUCT_UX_V1.md` und `docs/GARMENT_PROFILE_UX.md` mit 13 bestätigten Entscheidungen. Wichtige Punkte, die noch nicht umgesetzt sind:
- Collage-Darstellung für Outfits (aktuell nur vertikale Liste)
- Kombinations-Historie (was wurde zusammen getragen)
- Regionale Händler (Roy Robson Lüneburg)
- Verkaufsvorschläge mit Preisrecherche

## Datenbeispiel (kleidung.json)

```json
{
  "id": "IMG_4590",
  "kategorie": "hemd",
  "name": "Hellblaues Business-Hemd",
  "farbe": "hellblau",
  "farbe2": null,
  "muster": "uni",
  "foermlichkeit": 4,
  "waerme": 2,
  "regenfest": false,
  "groesse": null,
  "marke": null,
  "status": "verfuegbar",
  "zuletzt_getragen": null,
  "anzahl_getragen": 0,
  "bewertung": 3,
  "bild": "bilder/IMG_4590.webp"
}
```

## Konkrete Review-Fragen an ChatGPT

1. **Outfit-Algorithmus:** Wie können wir die Vorschläge verbessern? Farbharmonie, Stilregeln, saisonale Rotation?
2. **UI/UX:** Was fehlt für einen guten ersten Eindruck? Ist die Navigation intuitiv?
3. **Code-Qualität:** Gibt es Fehler oder Verbesserungen in den vier JS-Modulen?
4. **Nächste Priorität:** Was sollte als nächstes umgesetzt werden — Service Worker, bessere Outfits, Verkaufs-Integration?
5. **Datenmodell:** Fehlen Felder in kleidung.json für spätere Features?

## Wo alles liegt

- **GitHub:** `Frankhx81/KlAIderschrank` — Branch `app/grundgeruest-v1` (App), Branch `product/ux-discovery-v1` (UX-Konzept), `main` (STATUS.md, README, AGENTS.md)
- **Lokal:** `F:\KI\Projekte\KlAIderschrank\app\` — die lauffähige App mit kleidung.json und Bildern
- **Fotos:** `F:\KI\Projekte\KlAIderschrank\Frank Fotos\` — Original, Freigestellt (Master/Inventar/Styling/Verkauf), Kontaktbögen
