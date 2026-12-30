# Konzept: Reisegepäck

Stand 30.12.2026. Noch nicht gebaut. Entscheidungen von Frank stehen unten offen.

## Ziel
Frank gibt Reiseziel, Zeitraum und Anlässe an. Die App schlägt eine Packliste mit möglichst wenigen Teilen vor, aus denen sich für jeden Tag ein Look ergibt.

## Ablauf
1. Reise anlegen auf der Seite „Planen“: Name, Ort, von, bis.
2. Je Tag den Anlass wählen, zum Beispiel Freizeit, Büro, Ausgehen, Sport oder festlich.
3. Gepäckgröße wählen: Handgepäck oder Koffer.
4. Die App zeigt die Looks je Tag und daraus die Packliste.
5. Beim Packen Teile abhaken. Nach der Reise alles Getragene mit einem Tippen in die Wäsche geben.

## Regeln
- Anders als in der Woche ist Wiederholung erwünscht: Hosen, Jacken und Schuhe mehrfach nutzen, Oberteile je Tag wechseln.
- Zuerst Schuhe und Jacke festlegen, sie brauchen am meisten Platz. Richtwert Handgepäck: 2 Paar Schuhe und 1 Jacke einschließlich der am Reisetag getragenen.
- Teile auf der Packliste sind während der Reise in der Wochengarderobe zu Hause nicht verfügbar.
- Unterwäsche, Socken, Ladegerät und Ähnliches stehen nicht im Katalog. Dafür gibt es eine feste, anpassbare Zusatzliste mit Stückzahl nach Reisetagen.

## Was schon vorhanden ist
- `KAOutfits.suggest` mit `avoid` (Teile meiden) und die Kleiderregeln für besondere Anlässe
- Planung je Datum im Nutzerstand samt Export
- Vorhersage je Tag, bisher nur für Lüneburg

## Was fehlt
- Gegenstück zu `avoid`: bereits eingepackte Teile bevorzugen
- Wetter am Reiseziel. Die Ortssuche von Open-Meteo ist kostenlos und braucht keinen Schlüssel. Übertragen wird dabei der Ortsname, das braucht Franks Zustimmung.
- Vorhersagen reichen nur begrenzt voraus. Bei früher Planung fragt die App nach der erwarteten Temperatur und gleicht kurz vor der Abreise ab.

## Reihenfolge
1. Wochengarderobe im Alltag erproben
2. Packliste ohne Wetterdienst, Temperatur von Hand
3. Wetter am Reiseziel
4. Zusatzliste und Abhaken

## Offene Entscheidungen für Frank
- Darf der Ortsname an Open-Meteo gehen?
- Reist Frank meist mit Handgepäck oder mit Koffer?
- Soll die Packliste auch für Familienmitglieder gelten?
