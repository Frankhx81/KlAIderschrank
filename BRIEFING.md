> Bereinigte Fachfassung. Paket 0 bestimmt den Produktumfang. Für die Durchführung gelten der aktuelle Auftrag, SECURITY.md und AGENTS.md. Öffentliche Bereitstellung, GitHub-Fotodatenspeicher, externe Bildanalyse und automatische Aufträge sind historische Vorschläge ohne Freigabe. Modellnamen und Kosten sind frühere Planannahmen. Der aktuelle Fortschritt steht in STATUS.md. Die vollständige lokale Fassung enthält private Links und Pfade.

# KlAIderschrank: Projektbriefing

Stand: 29.12.2026. Dieses Dokument ist die Arbeitsgrundlage für jeden Chat in diesem Projekt. Es ersetzt das ältere Konzept, in dem die App noch in Claude laufen sollte.

## Ergebnis Paket 0 (28.12.2026): geht allen späteren Abschnitten vor

- **Entscheidung vom Eigentümer:** Er baut selbst, keine fertige App wie Acloset.
- **Umfang der ersten Version (Vorschlag):** nur Katalog, Status und Look des Tages. Fragebogen, Anzeigen, Ergänzungen und Preis-Links entfallen vorerst.
- **Start mit rund 30 Teilen (Vorschlag)**, nicht mit dem ganzen Schrank. Mehr erst, wenn der Eigentümer die App wirklich nutzt.
- **Freistellen:** Die iPhone-Freistellung hat nicht zuverlässig funktioniert. Die Bildverarbeitung läuft deshalb lokal auf des Eigentümers Windows-PC mit dem vorhandenen Python-/`rembg`-Skript.
- **Prüfpunkt 24.01.2027 (Vorschlag):** Wurde die App nach dem Skiurlaub an mindestens 6 von 10 Arbeitstagen genutzt? Wenn nicht, nicht weiter ausbauen.

## 1. Worum es geht

Eine private App für des Eigentümers eigenen Kleiderschrank. Sie zeigt alle Teile als Katalog, schlägt Looks für den Tag vor, hilft beim Aussortieren und Verkaufen und nennt sinnvolle Ergänzungen.

**Vorgaben des Eigentümers (fest):**

- Nur für ihn. Kein Geschäftsmodell, keine Kunden, keine anderen Nutzer.
- Die App liegt auf GitHub.
- Im Alltag läuft sie ohne Claude-Nutzungsvolumen.
- Fotos kommen in einen Ordner auf seinem PC und werden dort automatisch verarbeitet und freigestellt.
- Wenig Aufwand beim Bauen und beim Benutzen, trotzdem gutes Aussehen.
- Für das Fotografieren sind höchstens 2 bis 3 Stunden eingeplant.
- Sportkleidung bleibt draußen. Jacken, Schuhe und Zubehör sind dabei.

**Nicht bauen:** Benutzerkonten, eigener Server, App-Store-App, KI-Chat in der App, virtuelle Anprobe, automatisches Einstellen bei Vinted oder Kleinanzeigen.

## 2. Auftrag an die KI: erst hinterfragen, dann bauen

Alles ab Abschnitt 3 ist ein **Vorschlag**, keine Vorgabe. Nimm ihn nicht einfach hin.

**Vor dem ersten Code einmal prüfen und in höchstens einer Seite antworten:**

1. Was ist die schwächste Annahme in diesem Briefing?
2. Welche Funktion kann weg, ohne dass der Eigentümer sie nach vier Wochen vermisst?
3. Gibt es einen Weg mit halb so viel Aufwand? Prüfe auch fertige kostenlose Apps wie Whering oder Acloset. Eine ehrliche Antwort "nimm die fertige App" ist erlaubt.
4. Woran scheitert das Projekt im Alltag am ehesten?
5. Empfehlung: so bauen, ändern oder lassen?

**Bei jedem Arbeitspaket:**

- Vorher in zwei Sätzen: Was ist die einfachste Lösung, und warum reicht sie?
- Nachher selbst testen und ehrlich sagen, was nicht geprüft wurde.
- Widersprich der Eigentümer, wenn ein Wunsch den Aufwand deutlich erhöht. Nenne die billigere Alternative.
- Trenne Fakten, Schätzungen und Meinungen. Prüfe Preise, Grenzen und Nutzungsbedingungen neu, bevor du dich darauf verlässt.
- Höchstens eine Rückfrage auf einmal. Kleine Entscheidungen selbst treffen und nennen.
- Einfache Sprache. der Eigentümer ist kein Entwickler.

## 3. Aufbau

**Grundidee:** KI-Arbeit fällt einmal beim Einrichten an. Danach rechnet die App mit festen Regeln im Browser.

| Baustein | Lösung | Laufende Kosten |
| --- | --- | --- |
| App | Öffentliches Repository `KlAIderschrank` mit GitHub Pages, nur Code und Zeichnungen | 0 € |
| Daten und Fotos | Privates Repository `KlAIderschrank-Daten` | 0 € |
| Verbindung | Schlüssel nur für das Daten-Repository, gespeichert auf iPhone und PC | 0 € |
| Wetter | Open-Meteo, ohne Schlüssel, für private Nutzung kostenlos | 0 € |
| Fotoverarbeitung | Python-Skript auf dem Windows-PC | 0 € |
| Look-Vorschläge | Regeln im Browser plus einmalig erstellte Look-Liste | 0 € |

**Warum zwei Repositories?** Im kostenlosen GitHub-Tarif geht Pages nur mit öffentlichen Repositories. Der Code darf öffentlich sein, die Fotos nicht. der Eigentümer nutzt genau dieses Muster schon bei `Referenzprojekt` und `Referenzprojekt-Daten`. Die Speicherlogik dort (GitHub-Schnittstelle, Schlüssel mit Leserecht und Schreibrecht nur für ein Repository) zuerst ansehen und übernehmen.

**Offline:** Fotos und Daten auf dem iPhone zwischenspeichern, damit die App morgens sofort startet. Änderungen später abgleichen.

**Technik:** Reines HTML, CSS und JavaScript, kein Framework, kein Build-Schritt. Anders als bei der Referenzprojekt mehrere kleine Dateien statt einer großen. Deren `index.html` hat 183 KB, und jede Änderung daran kostet unnötig Nutzungsvolumen.

## 4. Fotoordner und Bildverarbeitung auf dem PC

```
Projekt\
  Fotoordner\
    Original\       unveränderte JPG-Fotos
    Freigestellt\  Inventar, Styling, Verkauf und Protokoll
  kleiderschrank_freistellen.py
  daten\            später: kleidung.json, Kontaktbögen
```

Der aktuelle Bestand besteht aus 206 Originalbildern. Die Originale werden niemals verändert, verschoben oder gelöscht.

**Was das Skript tut:**

1. Neue JPG/PNG/WebP-Fotos finden und richtig drehen. HEIC ist derzeit noch nicht eingerichtet.
2. Hintergrund entfernen mit `rembg`, Modell `isnet-general-use`.
3. Drei Ausgabevarianten erzeugen: Inventar 800×800 WebP, Styling 1200×1200 WebP und Verkauf 2000×2000 JPEG auf Weiß.
4. Vorhandene vollständige Ergebnis-Sets überspringen und unterbrochene Läufe fortsetzen.
5. Ein Verarbeitungsprotokoll führen.
6. Qualitätsprüfung und lokale Kontaktbögen werden als nächster Arbeitsschritt ergänzt.

**Aktueller technischer Stand (29.12.):** Python 3.12.7, Pillow 13.0.0, `rembg` 2.0.98 und ONNX Runtime sind lokal installiert. `torch` und OpenCV fehlen, werden für den ersten Lauf aber nicht benötigt. Es gibt bereits 10 vollständige Ergebnis-Sets in `Freigestellt`. Die Fortsetzung mit explizitem Python-Pfad ist vorgesehen, weil der `py`-Launcher in der Agent-Umgebung nicht zuverlässig funktioniert.

**Bekannte Qualitätsgrenze:** Bei dem dokumentierten Prüffall bleiben Holzkleiderbügel, Metallhaken und ein Fremdteil sichtbar. Automatische Bügelentfernung und eine sichere Erkennung solcher Fehler sind noch nicht gelöst. Verkaufsbilder dürfen keine erfundenen Produktdetails enthalten; unklare Fälle müssen markiert und geprüft werden.

**Weitere Qualitätsprüfung:** Einige Originalfotos enthalten möglicherweise mehrere Kleidungs- oder Zubehörteile. Schuhe, Gürtel, Krawatten, Schals, Mützen und ähnliche Kleinteile müssen später einzeln erkannt, aussortiert und gegebenenfalls neu fotografiert oder separat freigestellt werden. Eine erzeugte Datei gilt daher erst nach der Kontaktbogenprüfung als freigegebenes Einzelteil.

### Fotoregeln für den Eigentümer

- Ein Foto pro Teil von vorn, mit Rand ringsum. Gleiche Basics nur einmal.
- Oberteile auf dem Bügel, Hosen und Schuhe auf ein einfarbiges Laken.
- Heller Hintergrund für dunkle Teile, dunkler für weiße.
- Etikett, Rückseite und Mängel nur bei Teilen im Ordner `Weg`, die verkauft werden sollen.
- Kein Zollstock, kein Foto vom Eigentümer nötig.
- Zuerst 5 Testfotos, dann der ganze Schrank.

## 5. Einmalige KI-Arbeit

Statt jedes Foto einzeln auszuwerten, bekommt Claude die Kontaktbögen. Bei 80 Teilen sind das 4 Bilder statt 80, geschätzt 20.000 statt mehrerer hunderttausend Tokens.

1. **Merkmale:** Claude liest die Bögen und liefert eine JSON-Liste mit Farbe, Muster, Förmlichkeit, Wärme und kurzem Namen. der Eigentümer korrigiert nur Fehler.
2. **Look-Liste:** Aus Merkmalen und Stil-Anamnese entstehen einmalig etwa 60 geprüfte Looks mit je einem Satz Begründung.
3. **Auffrischen:** Nur bei vielen neuen Teilen oder zum Saisonwechsel wiederholen.

Fehlt dieser Schritt, muss die App trotzdem laufen: mit Kategorie, gemessener Farbe und Standardwerten.

## 6. Funktionen

| Funktion | Ohne KI gelöst durch | Version |
| --- | --- | --- |
| Heute: 4 bis 5 Looks nach Anlass und Wetter | Look-Liste zuerst, sonst Regeln | 1 |
| Schrank: Katalog mit Filtern | Kategorie, Farbe, Jahreszeit | 1 |
| Status: verfügbar, in der Wäsche, mag ich nicht, weg | Ein Tipp | 1 |
| "Das ziehe ich an" | Zählt mit, verhindert Wiederholungen | 1 |
| Stil-Anamnese | Kurzer Fragebogen, steuert die Regeln | 1 |
| Sicherung als eine Datei | Komplettexport aller Daten | 1 |
| Kann das weg? | Lange nicht getragen, obwohl die Saison passte | 2 |
| Anzeige erstellen | Textvorlage aus den Merkmalen, zum Kopieren | 2 |
| Sinnvolle Ergänzung | Rechnet aus, welches fehlende Teil die meisten neuen Looks ergibt | 2 |
| Günstige Preise | Fertige Suchlinks mit Größe und Höchstpreis | 2 |

**Regeln für einen Look, in dieser Reihenfolge:** verfügbar, passend zu Temperatur und Regen, passend zum Anlass, Farben vertragen sich, nicht gerade erst getragen, Vorlieben aus der Anamnese und aus Daumen hoch oder runter.

**Ehrliche Grenze:** Aktuelle Marktpreise kennt die App ohne KI nicht. Dafür gibt es einen Knopf "Für Claude kopieren", der einen fertigen Text mit allen Angaben in die Zwischenablage legt. Das kostet nur dann Nutzungsvolumen, wenn der Eigentümer es will. Vinted verbietet Bots und automatisches Auslesen, also keine automatische Preisabfrage einbauen.

**Verkaufsregel:** Ab etwa 10 € erwartetem Erlös Anzeige vorbereiten, darunter spenden oder im Paket abgeben.

### Daten pro Teil

`id, kategorie, name, farbe, farbe2, muster, foermlichkeit (1-5), waerme (1-5), regenfest, groesse, marke, status, zuletzt_getragen, anzahl_getragen, bewertung, bild`

## 7. Aussehen

Vorhandener Entwurf: [Entwurfslink lokal in PROJEKT.md]. Nicht neu gestalten, sondern umsetzen.

| Element | Wert |
| --- | --- |
| Dunkelblau, Text und Logo | #1A2342 |
| Ockergelb, Hauptknopf | #F2B632 |
| Helles Blaugrau, Hintergrund | #E4EBF3 |
| Gedämpfter Text | #4C587A |
| Karten | #FFFFFF |
| Schrift | Outfit, als Datei im Repository statt über Google |

- **Name:** KlAIderschrank. Das A im Logo ist ein Kleiderbügel, der I-Punkt ein vierzackiger Stern.
- **Motiv:** Die Kleiderstange als dunkle Linie, an der die Teile hängen.
- **Seiten:** Heute, Schrank, Verkaufen. Die Anamnese erscheint beim ersten Start.
- **Gerät:** Zuerst iPhone, als Symbol auf dem Home-Bildschirm. Knöpfe mindestens 44 Pixel hoch.

Freigestellte echte Fotos auf ruhigem Hintergrund machen den Großteil der Wirkung aus. Deshalb zuerst die Fotoverarbeitung gut machen, dann an der Gestaltung feilen.

## 8. Arbeitspakete und Modelle

Ein Paket pro Chat. Danach neuer Chat, damit alte Inhalte kein Nutzungsvolumen kosten.

| Paket | Inhalt | Modell | Fertig, wenn |
| --- | --- | --- | --- |
| 0 | Briefing hinterfragen, Plan festlegen | Opus | der Eigentümer hat den Plan bestätigt |
| 1 | Fotoskript mit 5 Testfotos | Sonnet | Doppelklick liefert 5 saubere Bilder auf dem lokalen PC |
| 2 | App mit Beispieldaten: Heute, Schrank, Status | Sonnet | Läuft auf dem iPhone, sieht aus wie der Entwurf |
| 3 | Privates Repository anbinden | Sonnet | Änderung am iPhone ist nach Neustart noch da |
| 4 | Ganzer Schrank: Merkmale und Look-Liste | Sonnet | der Eigentümer hat die Fehler korrigiert |
| 5 | Zwei Wochen benutzen, dann nachbessern | Haiku oder Sonnet | Höchstens 5 Änderungen |
| 6 | Version 2: Weg, Anzeige, Ergänzung | Sonnet | Nur bauen, was der Eigentümer noch will |

**Sparregeln:**

- Opus nur für Paket 0 und wenn Sonnet zweimal am selben Fehler scheitert. Laut Anthropic gilt: mit Opus planen, mit Sonnet ausführen.
- Haiku für Texte, kleine Farb- und Abstandsänderungen und Umbenennungen.
- Nur die Datei lesen, die geändert wird. Nur geänderte Stellen ausgeben, nicht ganze Dateien.
- Fotos nie einzeln in den Chat laden, immer als Kontaktbogen.
- Logik wie Look-Regeln mit einem kleinen Testskript prüfen, nicht mit Bildschirmfotos.

**Nach Paket 2 wird entschieden:** Macht die App Spaß? Wenn nicht, hier aufhören. Bis dahin ist erst wenig Zeit investiert.

## 9. Aufgaben des Eigentümers

1. Fünf Testfotos: dunkel, weiß, gemustert, Hose, Schuhe.
2. Stil-Anamnese in Stichworten: Größe und Konfektionsgröße, normale Woche (Büro, Homeoffice, Freizeit, Ausgehen), Förmlichkeit im Büro, Stil, gewünschter Sitz, No-Gos, friert schnell oder nicht, Ziel.
3. Bei Paket 1: die vorhandene lokale Python-Installation und das bestehende Skript verwenden; keine erneute Installation nötig.
4. Bei Paket 2: öffentliches Repository `KlAIderschrank` anlegen und Pages einschalten. Bei Paket 3: privates Repository `KlAIderschrank-Daten` und einen Schlüssel anlegen, wie bei der Referenzprojekt.
5. Einen Fototermin von gut 2 Stunden machen und die Bilder in die Ordner ziehen.

## 10. Offene Punkte und Zweifel

- **Pflege:** Tippt der Eigentümer wirklich täglich an, was er trägt? Die App muss auch ohne das nützlich bleiben.
- **Look-Qualität:** Reichen Regeln und 60 Looks, oder wird es nach drei Wochen langweilig?
- **PC-Skript:** Python und die benötigten Pakete sind bereits eingerichtet. Die iPhone-Freistellung war nicht zuverlässig; der PC-Lauf ist jetzt der vorgesehene Weg.
- **Schlüssel:** Er läuft irgendwann ab. Die App muss das verständlich melden.
- **Merkmale:** Reichen Standardwerte pro Kategorie, sodass der KI-Schritt ganz entfallen kann?
- **Ordnerplatz:** Welches Laufwerk auf dem PC?

## 11. Quellen

- GitHub Pages im kostenlosen Tarif: https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages
- GitHub-Schnittstelle aus dem Browser: https://docs.github.com/en/rest/using-the-rest-api/using-cors-and-jsonp-to-make-cross-origin-requests
- Open-Meteo, Bedingungen: https://open-meteo.com/en/terms
- Modellwahl und Limits: https://support.claude.com/en/articles/14552983-models-usage-and-limits
- Vinted, Nutzungsbedingungen: https://legal-assets.vinted.com/legal/terms/de/de-DE/terms-and-conditions-v12.pdf
- Vorlage für App und Datenspeicher: lokal dokumentiert
