# Übergabe
Neue Projektleitung liest README, AGENTS, STATUS, SECURITY und offene Issues sowie nach Import das ursprüngliche Briefing. Prüft tatsächlichen Prozessstatus, übernimmt vorhandene Testnachweise, dokumentiert Entscheidungen und offene Blocker. Keine Abhängigkeit von Chatverlauf oder Anbieter. Lokale Ausführung nur bei verfügbarem PC; GitHub-Planung unabhängig davon.


Einstieg über BRIEFING.md und BESTAND.md. Lokal ist GitProjekt der gemeinsame Klon. Der übergeordnete Ordner enthält die privaten Quellen und das ursprüngliche PROJEKT.md. Vor Änderungen den Branch und offene Änderungen prüfen. Die lokale Sicherung unter _Privat/Sicherung-20261229 enthält das Manifest. Für die Rückkehr zur vorherigen Fassung den PR vor Übernahme zurückstellen oder nach Übernahme per geprüftem Revert-PR zurücknehmen. Lokal bleiben die alten Skripte als Referenz erhalten. Änderungen an der Bildpipeline zuerst in einem getrennten Testordner prüfen.

## Fotomanager · #2 · 29.12.2026

Im Klon die installierte Python-3.12-Umgebung verwenden. FOTOORDNER ist hier ein Platzhalter für den lokalen Elternordner von Original und Freigestellt. Das ältere Batchskript dient nur dem Vergleich. Im Stamm liegen die gesicherten alten Einstiege. Für die gemeinsame Arbeit manager.py aus GitProjekt verwenden.

```powershell
python manager.py status --root "FOTOORDNER"
python manager.py scan --root "FOTOORDNER"
python -m unittest -v test_manager
```

status liest den Bestand und prüft die Betriebssystem-Sperre. scan schreibt den Bestand vor einem Modellstart. Die neue manager_status.json liegt unter Freigestellt. Die alte Datei im Stamm ist historisch. Bei einer offenen Statusdatei zum Aktualisieren neu laden. active bezieht sich auf den lokalen Manager und dessen Sitzungssperre. PID und letzte Phase sind historische Felder. Bei Fehlern vor dem nächsten Versuch Quelle, Phase, Fehlertext und Worker-Ende prüfen.

Nur für gezielte Tests nach Review dient `python manager.py process --root "FOTOORDNER" --limit 1 --timeout 90`. Limit zählt offene Fotos. Das Zeitlimit gilt pro Modellstart und je Bild. Bereits vorhandene Varianten werden übersprungen. Der nächste Aufruf ergänzt fehlende Varianten. Die Veröffentlichung per Hardlink benötigt ein geeignetes Dateisystem wie NTFS. Leere Ziele und nachträglich veränderte Quellen gehen in Prüfung. done bedeutet drei vorhandene, nichtleere Dateien. Eine Sichtprüfung bleibt erforderlich. report schreibt eine lokale HTML-Statustabelle. Die Kontaktübersicht gehört zu #3.

### Nachweise und Grenzen

- Der Bestandslauf erkannte alle zehn vorhandenen Sets und alle offenen Quellen allein über Dateimetadaten. Die Phase open und die inaktive Sperre wurden anschließend geprüft.
- Der isolierte Modellversuch lief nach 25 s ins Zeitlimit. Ein Stack-Abzug nach 8 s zeigte beim rembg-Import Numba in der Cache-Prüfung beim Anlegen einer temporären Datei. Das erklärt den reproduzierten Wartepunkt. Die genaue Ursache sämtlicher alter Versuche bleibt offen.
- Lokales ISNet aus dem rembg-Cache, ONNX Runtime mit zwei CPU-Threads. Der Worker deaktiviert Numba-JIT für den Import, da die gewählte Freistellung kein Alpha-Matting benötigt. Modell bereit nach rund 2 s. Die alte BytesIO-Annahme bei Pillow-Eingabe wurde korrigiert.
- Ein erforderlicher Einzeltest in einem separaten Ausgabeordner lieferte zwei dekodierbare WebP mit Alpha von 0 bis 255 und ein JPEG mit weißer geprüfter Ecke in den drei Sollgrößen. Für den eigentlichen Bestand bleibt dieser Test separat. Offen sind Sichtprüfung, Masterbild und Bügeltest.
- Vier automatisierte Tests mit künstlichen Bildern bestanden. Modellfehler, Timeout und Neustart, Sperre und veraltete Startphase, unvollständiges Set, Fortsetzung, Erhalt vorhandener Dateien, geänderte Quelle und leeres Ziel. Der CLI-Test mit synthetischem Motiv und echtem Modell deckte zuerst einen Zeichensatzfehler bei umgeleiteter Windows-Ausgabe auf. Nach Korrektur waren Export, maschinenlesbarer Status, Exitcode 0 und Folgelauf ohne Modellstart erfolgreich.
- Für die Abnahme den Code auf dem Arbeitsbranch prüfen. Bei Problemen den Lauf beenden, Sicherung und Status vergleichen und die betroffenen Varianten einzeln prüfen. Eine alte Statusdatei darf keinen neuen Auftrag auslösen.
