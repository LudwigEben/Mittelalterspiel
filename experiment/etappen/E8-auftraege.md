# E8 Aufträge, Ruf und kleine Wirtschaft

**Stand: in Arbeit.** Fertig und geprüft (`tests/x-auftraege.mjs`): Gespräch mit Antwortauswahl, Auftrag „Holz für
die Esse“ von der Vergabe bis zum Lohn, Journal mit Zielanzeige, Bedienung per Berührung. Im Code vorhanden, aber
noch nicht geprüft: die übrigen sechs Aufträge, Ruf mit Zeugen, Handel, Essen, Spielstand. Als Nächstes: diese Teile
der Reihe nach prüfen (Testdatei erweitern), Aufnahmen ansehen, Notiz, Plan und `EXPERIMENT.md` abschließen.

**Aufbau**
- Erweiterung `src/erweiterungen/auftraege.js` (+ `.css`), Inhalte `src/daten/auftraege.js` (Leute, Aufträge, Handel,
  Rufstufen, Texte), Stellschrauben `src/config/auftraege.js`.
- Eingriffe in den Bestand: `bewohner.js` gibt `sage` und `baueFigur` heraus; `dorf.js` kennt die Formen von Eimer
  und Fundbeutel; `gegenstaende.js` hat `essbar` und drei neue Gegenstände; im Inventar steht bei Essbarem „Essen“.
- Auftraggeber, Helfer und Händler sind nur Bewohner, die auf jeder Grafikstufe im Dorf stehen (die ersten fünf),
  dazu der Hirte an der Furt als eigene Figur der Erweiterung.
