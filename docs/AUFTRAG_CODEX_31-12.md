# Auftrag für Codex ab 31.12.2026: sehr gute Fotos, danach App

Von Claude im Auftrag von Frank, 30.12.2026. Branch `app/v1-codex-merge`.
Dieser Auftrag geht den Issues #12, #14 und #15 bis #21 vor, wo sie sich widersprechen.

**Ziel:** Jedes der 209 Teile hat ein sehr gutes Foto: vollständig, aufrecht, scharf, ohne Fremdteile, echte Farbe.
**Reihenfolge:** Erst Teil A (Fotos) von oben nach unten, dann Teil B (App), dann Teil C. Aufgaben einzeln abhaken und nach jeder committen. Bei einem Problem die Aufgabe mit Grund als offen markieren und mit der nächsten weitermachen.

## Wer macht was (Frank, 30.12.2026, 23:30 Uhr)

- **Lauf auf Franks PC: nur Teil A (Fotos) und Teil C. Teil B überspringen,** auch wenn der Starttext das nicht erwähnt.
- **Cloud (ChatGPT/Codex): nur Teil B (App).** Ergebnis ist Pull Request #22. Fotos gehen dort nicht, weil die Originale nur auf dem PC liegen.
- **Stand 30.12., 23:50 Uhr:** Claude hat Pull Request #22 geprüft, fünf Fehler behoben (App 1.8.13) und B1 bis B12 in Chrome abgenommen. Der Prüfbericht steht im Pull Request. Zusammenführen und veröffentlichen erst nach Franks ausdrücklichem Ja.
- **Teil B ist damit fertig. Nicht noch einmal bauen,** auch wenn die Kästchen unten bis zur Zusammenführung leer sind.
- **Nacharbeit für die Cloud,** erst nach der Zusammenführung, eigener Branch und eigener Pull Request als Entwurf:
  - [ ] N1: Fotos nicht ungefragt über Mobilfunk vorladen. Heute lädt die App alle 242 Fotos, rund 14 MB. Safari meldet die Verbindungsart nicht, deshalb eine Einstellung anbieten.
  - [ ] N2: 29 von 242 Teilen haben bei „Passt gut zu“ keine Empfehlung. Ursache je Teil nennen, nur sinnvolle Fälle ergänzen.
  - [ ] N3: Nicht vergebene Sterne sind im dunklen Modus zu blass (1,8 zu 1, Ziel 3 zu 1).
- **Fotos bleiben das Wichtigste.** Die Detailansicht aus #22 erwartet die Fassung `gross` (A10) als `gross/<Dateiname>.webp` mit demselben Dateinamen wie in der Liste.

## Regeln

1. Originale in `F:\KI\Projekte\KlAIderschrank\Frank Fotos\Original` nur lesen. Vor und nach dem Lauf SHA-256 aller 254 Dateien vergleichen.
2. **Keine generative Bildbearbeitung.** Kein erfundener Stoff, keine ergänzten Ärmel, keine umgefärbten Teile. Fehlt etwas im Original, kommt das Teil auf die Neuaufnahmeliste.
3. Alle neuen Bilder nur lokal unter `F:\KI\Projekte\KlAIderschrank\Worktree-CodexMerge\output\foto_v3\`. Nicht nach `app/` kopieren und nicht committen, bis Frank die Übersicht aus A12 freigegeben hat.
4. `app/bilder`, `app/bilder-neu` und `app/kleidung.json` nicht ändern oder löschen. `bilder-neu` war am 30.12. gelöscht und ist auf Franks Entscheidung zurück.
5. Den Ordner `_Privat` nur lesen. Nichts daraus auf GitHub.
6. Beurteilt wird immer Original neben Ergebnis, auf hellem **und** auf farbigem Grund. Nie nur das Ergebnis auf dunklem Grund. Daher kamen die meisten Fehler der letzten Prüfung.
7. „Geprüft“ heißt: Bild in mindestens 800 Pixel angesehen und eigenen Befund notiert. Nie automatisch setzen.
8. Kein `git add .`, deutsche Commit-Messages, vor jedem Push `git pull --rebase`. Schlägt ein Befehl fehl, sofort anhalten und nicht mit leerem Wert weiterpushen.
9. Nichts veröffentlichen: `gh-pages` nicht anfassen. Der Jobrunner aus #9 bleibt aus. Keine Zusatzkosten, keine Downloads ohne Franks Ja, Kontingentgrenze aus `AGENTS.md` beachten.

## Ausgangslage, gemessen am 30.12.2026

| Bildsatz | quer liegend | am Bildrand | über 5 % halb durchsichtig | über 15 % |
|---|---|---|---|---|
| `app/bilder` | 68 | 95 | 22 | 3 |
| `app/bilder-neu` | 25, meist Gürtel und Schuhe | 0 | 28 | 0 |
| `output/step1_fixed` | 19 | 0 | 99 | 53 |

- **`bilder-neu` ist der beste Stand und die Messlatte.** `step1_fixed` nicht übernehmen: Teile sind durchsichtig oder stehen auf dem Kopf, zum Beispiel 4602, 4769 und 4776.
- Von 120 einzeln geprüften Bildern in `bilder-neu` waren 58 gut, 45 hatten kleine und 17 schwere Mängel.
- Die Originale haben bis zu 5712 × 4284 Pixel, die App-Bilder nur rund 740. Da ist viel Schärfe ungenutzt.
- **Das Modell `bria-rmbg` liegt schon auf dem PC** (`C:\Users\frank\.rembg\models\bria-rmbg`). Probe an der grauen Jeans 4733: 1,3 % halb durchsichtig statt 96 % mit `isnet-general-use`. Das ist ein Messwert. Angesehen hat das Ergebnis noch niemand, das macht A2.
- Dauer rund 60 Sekunden je Bild, dazu 12 Sekunden Laden. Spitze rund 6,5 GB Arbeitsspeicher, der PC hat 14 GB. In zwei von drei Versuchen wurde der Speicher zu knapp, weil nebenher andere Programme liefen.

---

# Teil A: Fotos

### A1 Speicherschonendes Werkzeug bauen
- [ ] Neues Skript `scripts/foto_v3.py`. `fix_originale.py` nicht weiter verwenden: Es dreht Querformat pauschal, beachtet die Kameradrehung nicht und hat keine Prüfung auf Durchsichtigkeit.
- [ ] Original mit `ImageOps.exif_transpose` laden, auf 2400 Pixel lange Kante verkleinern, Maske mit `bria-rmbg` rechnen.
- [ ] Sparsam rechnen. Diese Einstellung hat funktioniert:

```python
import onnxruntime as ort
_so = ort.SessionOptions
def sparsam():
    o = _so(); o.enable_cpu_mem_arena = False; o.enable_mem_pattern = False; o.intra_op_num_threads = 3
    return o
ort.SessionOptions = sparsam          # vor dem Import von rembg
from rembg import new_session, remove
session = new_session("bria-rmbg")
```

- [ ] Je Bild ein eigener Prozess mit niedriger Priorität, nie zwei gleichzeitig. Start nur bei mindestens 8 GB freiem Speicher, Abbruch unter 0,6 GB, dann warten und erneut versuchen. Keine fremden Programme beenden.
- [ ] **Ausweichweg, wenn der Speicher nicht reicht:** `bilder-neu` als Vorlage nehmen, das Original in 2400 Pixel laden, die vorhandene Maske darauf übertragen und nur die Mängel aus A5 bis A8 bearbeiten. So werden die Fotos auch ohne `bria` deutlich schärfer.
- [ ] Jede Maske sofort speichern (`masken/IMG_xxxx.png`). `--weiter` überspringt Fertiges. Nach einem Absturz geht nichts verloren.
- [ ] Protokoll `protokoll.csv`: id, Modell, Dauer, Anteil halb durchsichtig, Fläche, Randberührung, Drehung, Prüfsumme von Original und Ergebnis.

**Fertig, wenn** 4733, 4745, 4762 und 4628 nacheinander ohne Eingriff durchlaufen.

### A2 Probe an 20 schwierigen Teilen
- [ ] 4582_02, 4582_05, 4594, 4611, 4613, 4618, 4628, 4632, 4633, 4638, 4643, 4654, 4661, 4733, 4741, 4745, 4747, 4764, 4776, 4777.
- [ ] Je Teil nebeneinander: Original, `bilder-neu`, `isnet`, `bria`. Jede Fassung mit gut, klein oder schwer benoten.

**Fertig, wenn** feststeht, für welche Art Teil welches Verfahren besser ist. Ist `bria` schlechter, dort `bilder-neu` behalten.

### A3 Großer Lauf
- [ ] Alle 209 Hauptteile, danach die 33 Zusatzfotos. Rechne mit etwa vier bis fünf Stunden. Der Lauf darf unterbrochen und fortgesetzt werden.
- [ ] Reihenfolge: zuerst A5 und A6, dann Oberteile und Jacken, Hosen, Schuhe, zuletzt Accessoires.
- [ ] Während gerechnet wird, an Aufgaben ohne Speicherbedarf weiterarbeiten (A8, Teil B).

Zusatzfotos: 4588 4590 4592 4594 4596 4598 4600 4602 4604 4606 4608 4610 4615 4616 4617 4620 4621 4624 4627 4629 4637 4640 4656 4662 4667 4668 4709 4721 4726 4741 4756 4762 4765.

### A4 Aufrecht stellen
- [ ] Die Ausrichtung in `app/bilder-neu` ist die Vorlage. Neue Maske in 0, 90, 180 und 270 Grad damit vergleichen und die beste Deckung nehmen.
- [ ] Hosen mit dem Bund nach oben, Oberteile mit dem Kragen nach oben, Schuhe mit der Sohle nach unten, soweit das Foto es hergibt.
- [ ] Schiefe Teile bis 8 Grad gerade richten. Gürtel dürfen quer liegen.

**Fertig, wenn** kein Teil auf dem Kopf oder auf der Seite liegt, einzeln mit Augen geprüft.

### A5 Schwere Mängel beheben
- [ ] 4582_06: Rest des Nachbarschuhs und Teppich links
- [ ] 4582_08: Teppich oben rechts
- [ ] 4584_03: vorderer Schuh abgeschnitten, neu aus dem Gruppenfoto `IMG_4584` ausschneiden
- [ ] 4618: Rückenfutter ausgeschnitten, weißer Rest an den Seiten
- [ ] 4628: große Türschattenfläche
- [ ] 4728_03 und 4728_09: Hintergrundrest rundum
- [ ] 4733: weißer Sofarest
- [ ] 4770: Bund unten links fehlt, prüfen, ob das Original ihn zeigt
- [ ] 4613: linker Ärmel fehlt, unten angeschnitten, prüfen, ob das Original ihn zeigt
- [ ] 4762 (Zusatzfoto): Kapuze und Schulter beschädigt

### A6 Kleine Mängel beheben
- [ ] **Türgriff:** 4617 4622 4623 4625 4626 4634 4654
- [ ] **Türschatten oder Türflächen:** 4611 4632 4633 4638 4643
- [ ] **Türfuge als Strich:** 4590 4594
- [ ] **Sofareste:** 4655 4741 4744 4745 4747 4748
- [ ] **Teppichreste:** 4582_04 4582_07 4584_02
- [ ] **Fremde Schnur oder Schuhe:** 4580_06 4582_02 4582_09 4602
- [ ] **Loch oder fehlende Stelle:** 4582_02 (Mesh), 4661 (Saum), 4666 (Etikett), 4696 (Kragen)
- [ ] **Heller oder weicher Rand:** 4582_05 4729_12 4764 4778

Für 18 davon gibt es Vorarbeiten in `_Privat\Claude-Review-20261230\abnahme\inventarvorschlag_v2\bilder-neu`. Erst ansehen, nur besser machen, wo nötig.

Fremdteile nie mit Rechtecken ausschneiden. So gingen bei der letzten Runde Ärmel verloren. Stattdessen Maske mit Kontur nacharbeiten. Lieber bleibt ein Rest stehen, als dass Stoff fehlt.

### A7 Gürtel und Krawatten
- [ ] 4728_01 bis 4728_10 und 4729_01 bis 4729_12 einzeln bearbeiten. Hier versagt die Automatik am häufigsten: grauer Teppich bleibt als Streifen stehen.
- [ ] Vor der Maske den Ausschnitt eng wählen und mindestens doppelt so groß rechnen.
- [ ] Gürtel mit Schnalle, alle Löcher und Spitze vollständig, Krawatten mit beiden Enden.

### A8 Saubere Kanten
- [ ] Farbsaum entfernen: Randfarbe aus dem Inneren des Teils übernehmen, Maske höchstens 1 bis 2 Pixel einziehen.
- [ ] Inneres des Teils voll deckend, weicher Übergang nur am Rand. Echte Öffnungen zwischen Ärmel und Körper bleiben offen.
- [ ] Lose Inseln unter 0,5 % der Fläche entfernen, außer Schnürsenkel, Kordeln und Trägern.

**Fertig, wenn** weniger als 3 % der Fläche halb durchsichtig sind. Ausnahmen wie Mesh einzeln begründen.

### A9 Licht und Farbe
- [ ] Fotos mit Farbstich finden, vor allem Hemden vor der Tür: 4632 und 4638 sind weiß und wirken grau oder beige.
- [ ] Nur Helligkeit und Weißabgleich über das ganze Bild, höchstens 15 %. Als Bezug dient eine neutrale Stelle im Original wie Tür oder Etikett. Wert je Bild ins Protokoll.
- [ ] Das Teil daneben mit dem Original vergleichen. Im Zweifel nichts ändern.
- [ ] Die offenen Farben schwarz, dunkelblau oder dunkelgrau **nicht** entscheiden, das macht Frank.

### A10 Einheitlicher Bildausschnitt
- [ ] Teil mittig, längste Seite 90 % der Fläche, transparenter Grund, nie am Rand.
- [ ] Hosen untereinander gleich groß, Oberteile untereinander gleich groß. Heute wirken manche Teile in der Collage doppelt so groß.

Drei Fassungen je Teil unter `output\foto_v3\`:

| Ordner | Lange Kante | Format | Zweck |
|---|---|---|---|
| `master` | 2400 | PNG | Vorlage, nur lokal |
| `gross` | 1400 | WebP, Qualität 88 | Detailansicht |
| `app` | 800 | WebP, Qualität 86, höchstens 120 KB | Schrank und Collage |

Nie hochrechnen. Ist der Ausschnitt kleiner, die echte Größe behalten und im Protokoll vermerken.

### A11 Automatische Prüfung
- [ ] `scripts/foto_pruefen.py`: 242 Dateien je Fassung, quer liegend, Randberührung, halb durchsichtig, lose Inseln, Dateigröße, Schärfe.
- [ ] Fläche mit `bilder-neu` vergleichen. Bei mehr als 8 % Unterschied einzeln ansehen: Dort fehlt Stoff oder es blieb Hintergrund stehen.
- [ ] Prüfsummen erst nach der letzten Bildänderung schreiben. Letztes Mal waren 40 von 242 veraltet.

### A12 Sichtprüfung und Übersicht für Frank
- [ ] **Alle 209 Hauptteile einzeln ansehen**, Original neben Ergebnis. Note 1 bis 5 für vollständig, Kante, Fremdteile, Farbe und Schärfe, dazu ein eigener Satz. Kein Vorlagentext.
- [ ] Alles unter Note 4 zurück in die Bearbeitung, höchstens drei Runden. Danach auf die Neuaufnahmeliste.
- [ ] `output\foto_v3\uebersicht.html`: je Teil vorher und nachher, Noten, Filter „unter 4“ und „neu fotografieren“. Muss auf dem Handy lesbar sein.

**Ziel:** mindestens 90 % der Hauptteile mit Note 4 oder 5, kein Teil liegt falsch, keinem fehlt Stoff, der im Original zu sehen ist.

### A13 Neuaufnahmen vorbereiten
- [ ] Liste mit Vorschaubild und genauem Grund. Stand Claude: 4584_03, 4613, 4618, 4628, 4733, 4737, 4770, Gürtel 4728_03 _04 _05 _09 _10, Krawatten 4729_03 _04 _08 _12, Schuhe 4582_06 _07 _08. Streichen, was nach A3 bis A8 gut ist.
- [ ] Eine Seite Fotoanleitung: einfarbiger Grund in anderer Farbe, Tageslicht ohne Blitz, ganzes Teil mit Rand, Bund oder Kragen oben, ein Teil je Foto, Handy gerade darüber.
- [ ] `foto_v3.py` nimmt einzelne neue Fotos an: `foto_v3.py --neu <datei> --id IMG_xxxx`. Das alte Original bleibt.

### A14 Verkaufsfotos
- [ ] Für Schrank und Collage bleibt der Grund transparent. Zusätzlich `verkauf`: weißer Grund, 2000 Pixel, JPG, dezenter Schatten außerhalb des Teils.
- [ ] Mängel am Teil nie wegretuschieren. Für Anzeigen gelten strengere Maßstäbe: nur Note 5, kein Bügelrest.
- [ ] Lizenz von `bria-rmbg` nachlesen und notieren. Nach Claudes Kenntnis nur für nichtkommerzielle Nutzung frei. Wichtig, falls aus der App ein Geschäft wird.

---

# Teil B: App

Vieles aus #15 bis #20 gibt es schon. **Nicht neu bauen:** Collage, Teiletausch, Alternativen, „Das ziehe ich an“, Suche, Filter, Detailansicht, Preisvorschlag mit Anzeigentext, Reisegepäck, Lücken, Wetter-, Farb- und Saisonregeln, Offline-Betrieb, Manifest. Zu jedem dieser Punkte kurz prüfen und im Issue abhaken.

Technik: kein Framework, kein Build, Farben nur über CSS-Variablen. Nutzerdaten nur über `KAData` speichern. Die in #17 genannten eigenen Schlüssel `verkauf_status_{id}` nicht verwenden, sie fehlen sonst in Export und Sicherung. Nach jeder Änderung `python scripts/version_setzen.py X.Y.Z` und `app/tests/test.html`: alle Tests grün, neue Funktion mit neuem Test. Heute sind es 91.

- [x] **B1 Große Bilder in der Detailansicht:** Fassung `gross` laden, Tippen vergrößert. In der Liste bleibt `app`. Fehlt die Datei, die kleine zeigen. Bis zur Freigabe mit Testbildern arbeiten.
- [x] **B2 Kaputte Bilder abfangen:** Fehlt ein Bild aus `vorschlaege.json`, auf `bild` aus dem Katalog zurückfallen. Am 30.12. waren sonst alle Fotos weg. Test dazu.
- [x] **B3 Sortierung im Schrank:** Name, Farbe, wie oft getragen, zuletzt getragen. Auswahl merken.
- [x] **B4 Verkaufen:** Status markiert, inseriert, verkauft. Anzahl und geschätzter Gesamtwert. In Export und Import aufnehmen.
- [x] **B5 „Passt gut zu“** in der Detailansicht: drei Teile nach den Regeln in `outfits.js`, Tippen öffnet das Teil.
- [x] **B6 Größere Tippflächen:** Kästchen der Packliste sind 22 × 22 Pixel, Ziel 44 × 44.
- [x] **B7 Hinweis zum Installieren** auf dem iPhone, einmalig und wegklickbar.
- [x] **B8 Bewegung:** sanfter Seitenwechsel, Platzhalter beim Laden, Druckgefühl. Bei `prefers-reduced-motion` aus.
- [x] **B9 Dunkler Modus** über die vorhandenen Variablen. Dunkle Kleidung muss darauf erkennbar bleiben, notfalls heller Bildgrund.
- [x] **B10 Bilder offline:** nach und nach speichern, Obergrenze festlegen, bei neuer Version nur geänderte Bilder neu laden.
- [x] **B11 Navigation mit vier Seiten nachprüfen** (seit 1.7.0): alle Inhalte von „Profil“ und „Entdecken“ erreichbar, Texte in der App nennen keine alten Seiten mehr.
- [x] **B12 Breiten 320, 375, 768 und 1280 Pixel:** kein Überlauf, keine verdeckten Knöpfe, keine Konsolenfehler. Am 30.12. von Claude in Chrome geprüft. Echtes iPhone offen.

Zurückgestellt: Wetter am Reiseziel. Der Ortsname ginge an einen fremden Dienst, das braucht erst Franks Ja.
`app/preview-modern-atelier` nicht weiterbauen und vor einer Veröffentlichung klären: Der Ordner liegt in `app` und ginge mit online.

---

# Teil C: Abschluss

- [ ] **C1** `docs/BILDQUALITAET_ERGEBNIS.md`: Zahlen vorher und nachher, Noten, offene Fälle. Ohne Bilder. Erfüllt #12 und #14 inhaltlich, schließen erst nach Franks Abnahme.
- [ ] **C2** `status/codex-status-31-12.md`: erledigt, offen, Fehler, nächste Schritte, Commits.
- [ ] **C3** Fragen an Frank gebündelt ans Ende des Statusberichts, höchstens fünf.
- [ ] **C4** `STATUS.md` ergänzen.
- [ ] **C5** Ist noch Zeit: zweite Sichtrunde über alle Bilder mit Note 4 und die schwächsten 20 verbessern.

Reicht die Zeit nicht, zählt: **A1 bis A8 und A12 zuerst.** Lieber 80 sehr gute Fotos als 242 halb fertige.
