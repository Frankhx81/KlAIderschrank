# Lokale Trockenprobe zu #4

Entwurf für die Sicherheitsprüfung. Die erlaubten Eingaben beschränken sich auf drei synthetische Rechenbeispiele. Der Benutzer startet jeden Durchgang einzeln im Vordergrund. Es gibt keine Verbindung zu GitHub, KI-Anbietern, Bildverarbeitung, Zeitplanung oder einer externen Warteschlange.

## Reproduzieren

Im getrennten Arbeitsverzeichnis des Entwurfs innerhalb des Projekts ausführen. Voraussetzung sind das vorhandene private Geschwisterverzeichnis `_Privat` und Python 3.12. Keine Installation erforderlich.

```powershell
python -E -s -S -B -m unittest -v test_dry_runner
python -I -S -B dry_runner.py --dry-run --jobs 1 --units 1
python -I -S -B dry_runner.py --dry-run --jobs 2 --units 4
```

Der erste Aufruf testet in kurzlebigen Verzeichnissen. Die beiden nächsten Aufrufe zeigen bei frischem Zustand zuerst `paused 1 1`, dann `complete 3 4`. Bereits abgeschlossene Demonstrationen bleiben abgeschlossen. Die erwarteten Werte stehen in der Reihenfolge Phase, Anzahl Ergebnisse und reservierte synthetische Einheiten.

## Prüfung und Grenzen

- Der Testkatalog ist fest im Code verankert. Auftragsparameter, Pfade, Modellnamen und fremde Befehle können nicht als Jobs eingereicht werden.
- Unter `_Privat/Runner-Demo` liegen Sperre und Zustand. Eine Betriebssystem-Sperre schützt einen Lauf je lokalem Verzeichnis. Ein alter Zeitstempel allein löst keinen Neustart aus.
- Ein Heartbeat mit PID und Zeit wird bei jeder Reservierung, nach erfolgreichem Schritt und zum Abschluss atomar veröffentlicht. Für diese kurzen Berechnungen reicht der Schrittwechsel. Lange oder blockierende Aufgaben wären separat abzusichern.
- Für den Not-Aus eine leere Datei namens `STOP` im Demo-Ordner anlegen. Der Prozess prüft sie vor Start, zwischen Schritten und vor der Übernahme eines Ergebnisses. Die Sperre gilt bis zum manuellen Zurücksetzen des Signals. Ein neuer Lauf braucht einen neuen ausdrücklichen Aufruf. Der Not-Aus ist kooperativ.
- Pro Aufruf höchstens drei Schritte und zehn Sekunden bis zur nächsten Grenzprüfung. Maximal vier synthetische Einheiten insgesamt pro erhaltenem Prüfstand. Reservierung vor Berechnung. Ein abgebrochener Schritt nutzt beim Wiederanlauf dieselbe Reservierung. Ein reiner Rechenschritt kann nach Abbruch erneut berechnet werden. Bereits verbuchte Ergebnisse werden ausgelassen.
- Das Einheitenbudget ist ein Simulationstest. Es hat weder Kontozugriff noch Zugriff auf Abrechnung oder Nutzungsgrenzen. Statusvalidierung erkennt inkonsistente Zustände, bietet aber keinen Manipulationsschutz gegen lokale Administratoren. Bei defektem Status manuell prüfen und den Stand vor Änderungen sichern.
- Abnahme erfordert unabhängige Prüfung der Pfadgrenzen, Abbruchbedingungen und Wiederaufnahme. Für produktive Operationen fehlen insbesondere eine gesonderte Ausführungsfreigabe, verbindliche Ressourcenabrechnung, Härtung gegen konkurrierende Dateiumleitungen und ein unabhängiger Mechanismus für harte Zeitgrenzen. Kein automatischer Start vor separater Sicherheitsabnahme.
- Rücknahme durch Zurückstellen des Entwurfs oder geprüften Revert nach Übernahme. Beim Beenden besteht kein registrierter Dienst. Private Laufdaten im lokalen Prüfbereich belassen.
