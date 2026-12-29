# Sicherheitsübergabe #4 · PR #9

Gegenstand der unabhängigen statischen Prüfung war der Stand 1efdb7d. Ein vom Implementierer getrennter Codex-Prüfer las die vier Entwurfsdateien. Die Zuordnung zum Git-Stand hat der Bearbeiter separat per rev-parse und PR-Head geprüft. Die neun bisherigen Tests waren dem Prüfer als Vorbefund bekannt. Es gab kein unabhängiges Nachspielen und keine produktive Abnahme.

## Befunde und Reaktion

- Ein explizites Startargument ist keine Identitätsprüfung. Ein GitHub-Text erhält keine Ausführungsberechtigung. Der ergänzte Leseweg beschränkt sich auf ein synthetisches, bytegenau festgelegtes Beispiel. Der serielle Prüfer vergleicht den lokalen SHA-256-Pin. Lokale Zustimmung, bekanntes Wochenbudget unter 40 Prozent und nachgewiesene Nullkosten werden separat verlangt. Bei unbekanntem Verbrauch bleibt die Vorschau gesperrt.
- Der lokale Stand schützt gegen einfache Wiedervorlage. Nach Löschen oder Rücksetzen des Ledgers ist Replay möglich. Ein administrativ geschütztes monoton wachsendes Register wäre vor Produktivbetrieb erforderlich. Eine ungeklärte Reservierung stoppt nun die Wiederaufnahme. Bereits gebuchte Schritte werden weiter übersprungen. Diese engere Regel ersetzt die Aussage zur automatischen Neuberechnung im alten Testleitfaden.
- Sperre, Heartbeat und Not-Aus wirken an den Schrittgrenzen. Gegen lokale Pfadwechsel während des Zugriffs und blockierenden Fremdcode besteht keine harte Isolation. Unabhängige Zeitüberwachung und lokale Rechteprüfung wären vor weiterer Öffnung erforderlich.

## Kontrollierter Leseversuch

Ein benutzergestützter GitHub-Lesezugang holt ausschließlich synthetic.json aus dem privaten Projekt anhand einer festgelegten Commit-ID. Repository, Pfad, Commit und Inhalt extern zum Auftrag prüfen. Dem Vorschauadapter ausschließlich die unveränderten Bytes übergeben. Er prüft die synthetische Struktur als feste Byte-Allowlist, Sperre, STOP, Budget, Reservierung und Replay. Kein Zugriff aus dem Simulator auf GitHub, keine Polling-Schleife, kein Token im Code, kein Dispatch zum Runner. Die direkte CLI des Vorschauadapters verweigert Ausführung. Ein selbst gesetzter lokaler Freigabewert wäre keine belastbare produktive Identität.

Lokal mit Python-Standardbibliothek: `python -B -E -s -S -m unittest -q test_preview test_dry_runner`. Nach Änderung 15 Tests erfolgreich, einschließlich unbekanntem Budget, unzulässigen Typen, Wiederholung, belegter Sperre, beschädigtem Stand und Abbruch. Synthetische Daten im Testverzeichnis. Die alte Neuberechnungserwartung ist durch eine explizite Sperrprüfung ersetzt.

## Übergabe

Eigenes Review für die Änderungen an #9 offen. Weiterhin nur manuelle Trockenprobe mit festen Beispielen. Kein Providerbetrieb, kein geplanter Start, keine produktive Schaltung. Rücknahme durch Zurückstellen des Entwurfs, lokale unklare Reservierungen zur Prüfung erhalten.
