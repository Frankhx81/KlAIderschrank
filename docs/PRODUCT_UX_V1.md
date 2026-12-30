# Produktentscheidungen und UX v1 – 29.12.2026
## Bestätigte Entscheidungen
1. Familie, getrennte Schränke.
2. Automatische Outfit-Empfehlungen als Kernnutzen.
3. Proaktive Verbesserungsvorschläge.
4. KI schlägt Tragehistorie vor, Nutzer bestätigt.
5. Collage als Standard, virtuelle Anprobe optional.
6. Anlass, Wetter, Kalender, Reisen, Dresscodes und Routinen berücksichtigen (Integrationen opt-in).
7. Inventar inkl. Kategorie, Farbe, Marke, Material, Passform, Saison, Zustand, Kaufpreis, Kaufdatum, Wert, Nutzung.
8. Wunschliste, Preisbeobachtung und konkrete Kaufberatung.
9. iPhone, Tablet, PC gleichwertig.
10. Minimalistisch, hochwertig, Premium Fashion.
11. Modetrends erkennen, auf individuellen Stil und Bestand beziehen; Verschleiß und Ersatzbedarf vorschlagen, nicht ohne Bestätigung feststellen.
12. Lokale Händler in Lüneburg bevorzugen, z.B. Roy Robson; Sales und Angebote beobachten.
13. Outfit-Vorschläge optional mit Familienpartner teilen und Feedback einholen.
## UX-Vorschlag (noch nicht abgenommen)
Navigation: Heute, Schrank, Stylist, Entdecken, Profil. Insights im Schrank/Heute, Reiseplanung im Stylist. Mobile Bottom Nav, Desktop Sidebar, Tablet adaptiv. Familienprofilwechsel, getrennte Daten und explizite Freigaben.
Heute: Kontext anzeigen/ändern -> 1 Hauptoutfit + 2 Alternativen -> Teile tauschen, begründen, speichern, Feedback erbitten -> getragen bestätigen (kein automatischer Wear-Eintrag); bei Änderung tatsächliche Teile bestätigen.
Schrank: Bildraster, Filter, Detail, Zustand, Pflege, Kaufdaten, Nutzung; KI-Merkmale als Vorschläge, Unsicherheit sichtbar, unbekannte Werte nicht erfinden. Mehrere Teile je Foto unterstützen.
Stylist: Anlass, Dresscode, Wetter, Reise, Stil; Collage aus echten Fotos; optional virtuelle Anprobe nur mit gesonderter Datenfreigabe und Kostenprüfung.
Entdecken: Trends mit Quelle/Datum, Bestand zuerst, Lücken und Ersatzbedarf, lokale Händler bevorzugt sofern passend, Preis/Verfügbarkeit mit Zeitstempel, Wunschliste und Benachrichtigung opt-in. Keine automatischen Käufe. Keine unzulässigen Scrapes. Keine behaupteten lokalen Lagerbestände ohne Beleg.
Feedback: explizite Freigabe einzelner Outfits an berechtigten Partner, Bewertung und optional Kommentar; widerrufbar, keine Freigabe des gesamten Schranks, keine öffentlichen Links als Standard. Eigene Präferenz bleibt maßgeblich.
Insights: bestätigte Trageereignisse, Kosten pro Tragen nur bei bekanntem Preis und Anzahl, selten genutzt, Pflege/Ersatzvorschläge; keine Verwechslung von angesehen und getragen.
## Umsetzungsvorschlag
MVP: getrennte Profile, 30 geprüfte Teile, Inventar, regelbasierte Outfit-Rangfolge mit erklärbaren Gründen, Collage, Tausch, Tragebestätigung, responsive Oberfläche. Danach Feedback, Reise, Insights; anschließend Trend-/Händlerquellen, Wunschliste/Preisalarme; virtuelle Anprobe zuletzt. Keine bezahlten API-Aufrufe oder Credits. Abonnementzugang nicht als kostenlose App-API voraussetzen. Hosting/Synchronisierung und Authentifizierung separat klären; private Nutzerdaten nicht auf GitHub. Kein externes Bild- oder Kalender-Sharing ohne Zustimmung.
## Abnahme
Profile isoliert, Outfit nur aus verfügbaren Teilen, Tausch und Bestätigung konsistent, keine Doppelzählung, Feedback nur für freigegebene Outfits, unbekannte Daten sichtbar, responsive Tastatur-/Touch-Bedienung. Metriken lokal: Outfit-Akzeptanz, Zeit bis Auswahl, bestätigte Nutzung, Feedbackquote, sinnvolle Kaufvorschläge; keine personenbezogenen Daten auf GitHub.
## Offene Abhängigkeit
Vorhandenes lokales Claude-Briefing und Codex-Testergebnisse noch nicht abgeglichen. Dieser Entwurf ergänzt, ersetzt nicht. Keine App-Programmierung oder laufende Angebotsüberwachung durch dieses Dokument aktiviert.

## Genehmigte Strategie-Erweiterung – 30.12.2026
Vision: persönlicher KI-Stylist und Garderobenmanager, der Stil versteht, Alltag berücksichtigt, Bestand optimal nutzt und die Garderobe strategisch weiterentwickelt. Bestehende bestätigte Entscheidungen bleiben gültig.
1. Stil-DNA: kontextabhängige Stilprofile (Business, Executive Casual, Freizeit, Sport, Abend), Inspirationen und bestätigtes Feedback; lernende Rangfolge, keine unbestätigten Stammdatenänderungen.
2. Autopilot: Wochen- und Reiseplanung mit Kalender/Wetter (opt-in), Verfügbarkeit, Wäsche/Reinigung und bestätigter Tragehistorie; Nutzer bestätigt oder tauscht.
3. Garderobenstrategie: Lücken, Überbestand, Ersatz, Kombinationspotenzial, optionales Jahresbudget; Händler/Angebote nur passend zur Strategie, keine automatischen Käufe.
4. Selbstpflege: optionaler Import aus Bestellbestätigungen, Rechnungen, Produktlinks, Etikettenfotos und Sprache; Dubletten vermeiden, Änderungen bestätigen, minimale priorisierte Rückfragen. Keine externe Datenübertragung ohne Freigabe.
5. Nutzenorientierte Entwicklung: sofort mit 30 lokalen Profilen im Alltag testen; restliche Erfassung parallel; tatsächliches Feedback priorisiert Backlog. Jobrunner als gemeinsame anbieterneutrale KI-Infrastruktur getrennt entwickeln; keine unbeaufsichtigte Aktivierung vor Sicherheitsfreigabe.
## Aktualisierte Roadmap und Prioritäten
P0 sofort: laufende #3 Bildpipeline unverändert fortsetzen (getrennte Qualitätsstandards, 20er-Pilot, geeignete Serie, Neuaufnahmeliste); #5 nutzbaren vertikalen MVP mit 30 Profilen, Tagesoutfit, Collage, Tausch, Begründung, Tragebestätigung und Feedback vor Vollinventar liefern. P0 Infrastruktur separat: #4 unabhängiges Sicherheitsreview und kontrollierte read-only GitHub-Anbindung, keine Aktivierung. Keine laufenden Jobs abbrechen oder neu starten.
Phase 1 – KlAIderschrank: Inventar und Profile, parallel erster täglicher Nutzentest.
Phase 2 – KlAI Stylist (P1): Stil-DNA, Tagesoutfits, Familienfeedback mit Freigabe; frühe Alltagsvalidierung.
Phase 3 – KlAI Autopilot (P1 Wochenplanung, P2 automatische Pflege): Wochen-/Reiseplanung, Verfügbarkeit, Import und Sprache. Hosting, Authentifizierung, Synchronisierung und Opt-in vor mobiler Mehrgeräte-/Familiennutzung klären.
Phase 4 – KlAI Advisor (P2 Strategie/Budget, danach Trends/Händler/Verkauf): Bestand zuerst; virtuelle Anprobe zuletzt. Logo zurückgestellt.
## Erfolgskriterien (Zielwerte, keine Ist-Messung)
Outfit-Auswahl unter 30 Sekunden; über 80% akzeptierte Vorschläge (explizite Annahmen / bewertete Vorschläge); Inventarpflege unter 5 Minuten pro Woche im Normalbetrieb; 5–7 Nutzungstage pro Woche; 0 EUR zusätzliche KI-Kosten. Lokal messen, keine personenbezogenen Daten auf GitHub. 40%-Wochenkontingent organisatorische Obergrenze, nicht als technisch gemessen behaupten. Keine bezahlten APIs. Nach erster Alltagswoche Feedback und Prioritäten überprüfen. Neue Arbeit erst am nächsten sicheren Übergabepunkt aufnehmen.
