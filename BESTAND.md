# Bestandsübergabe · 29.12.2026

## Quellen und Sicherung

Lokale Quellen sind CLAUDE.md, PROJEKT.md (Übergabe, Konzept, Logo, App-Entwurf und Ideen), KlAIderschrank Briefing.md, BESTANDSBERICHT.md, beide Python-Skripte, manager_status.json und verarbeitungsprotokoll.csv. Die vollständige lokale Kopie enthält außerdem Originale und bestehende Ausgaben. Alle 244 Dateien wurden mit SHA-256 gegen die Quellen geprüft. Manifest und Originalfassungen liegen lokal im privaten Sicherungsordner auf demselben Laufwerk. Das ist eine Rückfallkopie für Änderungen. Bei Laufwerksausfall besteht weiterhin ein Verlustrisiko.

Die Git-Fassung enthält das fachliche Briefing, Arbeitsregeln, bereinigte Skripte und diesen Bericht. Private Links, Bildnamen, Maschinenpfade und Rohprotokolle verbleiben lokal. Die Skripte verwenden einen frei wählbaren Fotoordner. Der ältere Bestand dient als Referenz für #2. Für den produktiven Einsatz ist eine Abnahme erforderlich.

## Bisherige Nachweise

- Die frühere System.Drawing-Prüfung konnte alle Originale öffnen. Zwei Auflösungen mit 5712 × 4284 und 4032 × 3024 Pixeln. Dateinamen und CSV stimmen für zehn Dreiersets überein. Technisches OK erfordert weiterhin Sichtprüfung.
- Die iPhone-Freistellung war unzuverlässig. Lokales rembg mit isnet-general-use bleibt die erste Wahl wegen der vorhandenen Installation und Ergebnisse. Keine vergleichende Modellmessung. Python 3.12.7, Pillow 13.0.0, rembg 2.0.98 und ONNX Runtime laut lokalem Bericht. py -3 scheiterte, der direkte Python-Aufruf gelang. OpenCV und Torch wurden für den Basistest entbehrlich eingeschätzt. Hardwareabfrage über WMI verweigert.
- Der alte Stapellauf blieb ohne neue Ausgaben. Ein isolierter Modellstart mit erweitertem Zugriff meldete ready nach rund vier Sekunden. Im eingeschränkten Kontext erreichte der Manager nach rund 16 Minuten keine Bildmeldung. Der erneute Versuch mit 1200 statt 1800 Pixeln blieb vor Bildbeginn stehen. Die Eingabegröße beeinflusst diesen Schritt nicht. Einzelbildversuch vor der ersten sichtbaren Startmeldung abgebrochen. Import, Modellzugriff und Laufzeitumgebung bleiben als Ursachen offen. Eine kleinere Eingabe begrenzt zudem die nutzbare Detailauflösung.
- Der Manager schrieb die Startphase vor Import und Modellaufbau, übernahm vollständige Sets aber erst danach. Die letzte alte Statusdatei blieb beim Start stehen. Frühere Stopps betrafen teils pauschal Python-Prozesse. Künftig nur den eigenen Prozess überwachen. Keine erneute Bildanalyse bei der Bestandssicherung.
- Dokumentierter Beispielbefund mit Holz, Haken und diagonalem Fremdteil. Mehrfachobjekte und Zubehör prüfen. Lokale Kontaktübersicht, transparente Master, fünf geprüfte Bügeltests und Qualitätsfreigabe sind offen. Rekonstruktionen nur gekennzeichnet für Inventar und Styling. Verkauf ausschließlich mit belegbaren Details.

## Zuordnung

Issue #1 sichert die Grundlagen. #2 betrifft Paket 1, #3 die Bildprüfung vor Paket 4. #4 benötigt eine separate Sicherheitsabnahme. #5 umfasst die App-Pakete ab Paket 2. Der erste Nutzentest entscheidet über weiteren Ausbau.
