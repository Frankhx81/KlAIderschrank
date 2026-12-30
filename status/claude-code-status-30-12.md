# Claude-Code-Statusbericht – 30.12.2026

Branch: `app/v1-codex-merge`
Live: https://frankhx81.github.io/KlAIderschrank/ (Version 1.6.1, `gh-pages` = `8c41116`)

Der Bericht umfasst die Arbeit dieser Claude-Code-Sitzung. Die Commits bis `4ed428b` sowie `2032edc`, `907151e` und `c523d97` tragen den Autor Claude, stammen aber nicht aus ihr.

## 1. Bearbeitete Issues

| Issue | Titel | Stand |
|---|---|---|
| #13 | QA: App testen und Bugs fixen für V1 | bearbeitet, Kriterien am Desktop-Chrome erfüllt, um 20:35 geschlossen |
| #3 | P1 – Bildpipeline und Qualitätsprüfung abschließen | nur Prüfanteil: Inventarstichprobe (Branch `claude/inventar-stichprobe`, `bdc6ed7`) und Inventarabnahme, Issue offen |
| #5 | P2 – Inventar, App und Kontrollzentrum | App-Teil ohne eigenen Issue-Kommentar weiterentwickelt, Issue offen |

Nicht bearbeitet: #1, #2, #4, #12, #14. Kommentare wurden in den Issues nicht geschrieben.

## 2. Erledigt

### App

| Version | Commit | Inhalt |
|---|---|---|
| vor 1.0 | `87ec088`, `71f255c`, `d4b5657` | Nutzerdaten bleiben beim Neuladen erhalten, Vorschlagsregeln und Anzeige repariert, App-Icons, Kleidungsbilder aufgenommen |
| 1.0 | `cf7de0c` | Service Worker, Collage, Bewertung, Tragehistorie, Verkaufsliste, Export, Tests |
| 1.1 | `cd0eb30` | Teiletausch, Look-Feedback, Wäsche, Import |
| 1.2 | `c235f57` | Korrekturen und Feedback in der App |
| 1.2.1 | `1230926` | neue Fassung nur bei zusammenpassenden Dateien, `scripts/version_setzen.py` |
| 1.2.2 | `70a0178`, `9c39812` | Fehler aus Issue #13 |
| 1.3 | `30d7824` | Wochengarderobe, besondere Anlässe, Wetter mit Tag |
| 1.4 / 1.4.1 | `248120e`, `d88fba8` | Reisegepäck, Teile einzeln tauschbar |
| 1.5 | `ae9ef14`, `26bc9f1` | neue Navigation, Angabenprüfung, Entdecken, 242 aufrechte Bilder in `app/bilder-neu` |
| 1.5.1 | `9e7c592` | Eingaben gehen beim Korrigieren nicht mehr verloren |
| 1.6.0 | `f7504b6` | Stilprofile, Stil-DNA, Anzug als ganzes Teil |
| 1.6.1 | `2dfdc1e` | zwei Blickfänge in einem Look sind selten |

Geänderte Dateien: `app/index.html`, `app/js/*.js`, `app/css/*.css`, `app/sw.js`, `app/manifest.json`, `app/icons/`, `app/app/index.html`, `app/vorschlaege.json`, `app/bilder-neu/`, `app/tests/test.html`, `scripts/version_setzen.py`, `docs/KONZEPT_REISEGEPAECK.md`, `STATUS.md`.

### Prüfung von 1.6.1 auf der Live-Seite

- `app/tests/test.html`: 91 von 91 Tests bestanden.
- Klickdurchlauf Heute, Status, Schrank, Aussortieren, Verkaufen, Neuladen: 0 Meldungen.
- Korrigieren und Speichern bei PC- und Handybreite: Werte nach dem Neuladen erhalten. Im ersten Lauf ein nicht getroffener Tipp, in der Wiederholung 0 Meldungen.
- Reisegepäck: Stand nach dem Neuladen gleich, Meldungen siehe Abschnitt 4.
- Service Worker installiert, Cache `klaiderschrank-1.6.1-1`.
- Aktualisierung mit gemischt ausgelieferten Dateien: lokal mit 1.6.0 geprüft, alte Fassung bleibt aktiv, bis alles zusammenpasst.

### Inventarabnahme

- 120 Teile einzeln am Original geprüft, 24 strittige groß nachgesehen, 98 nur mit einem früheren eigenen Befund abgeglichen.
- 242 Einträge zeigen 209 Teile, 33 sind weitere Fotos.
- Von 40 durch Codex nachbearbeiteten Bildern haben 23 einen schweren Mangel. In einer Stichprobe von 30 Bildern mit hoher Konfidenz waren es 8.
- 29 Codex-Notizen enthalten mindestens einen objektiven Fehler.
- Inventarvorschlag v2 erstellt, von Frank freigegeben und in den lokalen App-Ordner übernommen. Sicherung vorhanden, Rücknahme an einer Kopie getestet.
- v2-Daten und die 18 dazugehörigen Bilder liegen nur lokal. `app/kleidung.json` im Repository wurde dafür nicht geändert.

## 3. Issue #13 (App QA)

Angefangen: ja. Bearbeitet mit Version 1.2.2, danach bei jeder Version erneut geprüft.

| Prüfpunkt | Ergebnis |
|---|---|
| Lädt ohne Konsolenfehler | ja |
| Bilder im Schrank | ja |
| Outfit-Vorschlag | ja |
| Status verfügbar / Wäsche / weg | ja, bleibt nach dem Neuladen |
| Verkaufen | ja, seit 1.5 unter „Entdecken“ und nicht mehr als eigene Hauptseite |
| Wetter | ja, Open-Meteo |
| `manifest.json`, Icons | vorhanden, Pfade und Größen eingetragen |
| Service Worker, Offline-Start | ja, Offline-Start in Chrome mit Version 1.0 geprüft |

Gefunden und behoben:

1. Wetter und Look blieben alt, wenn die App nach einer Pause wieder in den Vordergrund kam (`70a0178`).
2. Die im Issue genannte Adresse `/app/` lief über eine 404-Seite. Sie leitet jetzt ohne Fehler weiter (`70a0178`).
3. Auf der Weiterleitungsseite fehlte das Symbol (`9c39812`).

Schon vor dem Issue behoben: Nutzerdaten gingen beim Neuladen verloren (`87ec088`).
Später gefunden und behoben: Ein Tipp neben das Korrekturfenster verwarf Eingaben (`9e7c592`).

Nicht geprüft: echtes iPhone und Safari.

## 4. Bekannte Bugs und Probleme

- **Katalogdaten:** 173 von 242 Einträgen in `app/kleidung.json` wichen bei der Bildprüfung in mindestens einer Angabe ab. Die Live-App bietet dazu 180 Korrekturvorschläge an. Bis sie angenommen sind, beruhen Looks auf falschen Angaben.
- **Stilprofile online ohne Wirkung:** Die mitgelieferte `app/vorschlaege.json` enthält keine. Sie wirken erst nach Einlesen der v2-Datei im Profil.
- **Bilder:** In der ersten Bildprüfung blieben 19 stark beschädigte offen. 18 Bilder sind in v2 nachgebessert, online sind sie nicht.
- **Look-Regeln:** Zwei Blickfänge kommen noch vor, mit v2 in 10 von 3600 geprüften Looks.
- **Bedienung:** Die Kästchen der Packliste sind 22 × 22 Pixel groß und damit klein für den Finger.
- **Offline:** Es erscheinen nur Bilder, die mit der aktuellen Version schon geladen wurden.
- **Speicherung:** Der Nutzerstand liegt nur im jeweiligen Browser. Zwischen Geräten geht es nur über Export und Import.
- **`scripts/fix_originale.py`:** dreht Querformat pauschal und beachtet die Kameradrehung nicht. Vor einem weiteren Lauf korrigieren.
- **Lokaler Server:** `python -m http.server` wies Verbindungen ab, als zwei Browser gleichzeitig luden.

## 5. Vorfall, laufende und steckengebliebene Arbeit

- **Vorfall am 30.12. bei der Veröffentlichung von 1.6.1, durch Claude verursacht:** Das Erstellen des Commits schlug fehl, der Push lief trotzdem mit leerem Wert und löschte `gh-pages` auf GitHub. Nach wenigen Minuten um 20:26 mit vollständigem Verlauf wiederhergestellt, dabei 1.6.1 veröffentlicht. Ob die Seite dazwischen ausfiel, wurde nicht erfasst. Kein Datenverlust.
- Es läuft nichts mehr. Steckengeblieben ist nichts.
- Offen: Test auf dem iPhone, 19 neue Fotos, Farbe von 13 Teilen.

## 6. Offene Fragen und Blocker

1. Erledigt: #13 ist auf Franks Entscheidung geschlossen, der iPhone-Test steht noch aus.
2. Sollen v2-Vorschläge und die 18 Bilder auch online gehen? Bisher nicht freigegeben.
3. `app/preview-modern-atelier/` (`ad0b52a`) liegt im Ordner `app` und ginge bei der nächsten Veröffentlichung mit online. Ist das gewollt?
4. #12 und #14: Die 242 Bilder aus `output/step1_fixed` sollten nicht ungeprüft nach `app/bilder/`, siehe Drehfehler in Abschnitt 4.

Technische Blocker: keine.
