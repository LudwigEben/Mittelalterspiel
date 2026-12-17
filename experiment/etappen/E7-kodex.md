# E7 Kodex und Entdeckungen

**Neu** (Erweiterung `src/erweiterungen/kodex.js` + `.css`, Einträge `src/daten/kodex.js`, Stellschrauben
`src/config/kodex.js`, Fundstellen `experiment/notizen/kodex-quellen.md`)
- **60 Einträge in acht Rubriken** (Orte 7, Bauen und Wohnen 8, Alltag 12, Kleidung 7, Pferd und Reiten 6, Natur und
  Tiere 8, Zeit und Wetter 8, Spielregeln 4), je höchstens 60 Wörter, mit Quellenstatus und, wo das Spiel abweicht,
  dem Absatz „Abweichung vom Realismus“. Behandelt wird nur, was es im Experiment gibt; aus E9 sind Lagerfeuer
  („Feuer schlagen“) sowie Pfiff und Anbinden aufgenommen (Angeln, Mühle, Glockenläuten lagen noch nicht vor).
- **Auslöser** über Ereignisse und Zustände: Haus betreten; Nähe zu Gebäude, Außenanlage, Baum oder Punkt; Ding
  benutzt (Brunnen, Leiter, Bett, Laden, Feuer); Gegenstand aufgehoben; Gespräch; beliebiges Ereignis mit Bedingung
  (Truhe, Reiten, Handel, Auftrag, Ruf, Lagerfeuer, Pferd); angelegte Kleidung und Rüstung; Tier in Sichtweite;
  volle Stunde (Glocke); im Takt von 0,4 s geprüfte Zustände (Galopp, Trab, Furt, Schwimmen, Eis, Schnee, Gewitter,
  Nacht, Nacht im Haus, Fackel bei Nacht, Kälte, Sprint, Wald, offenes Feld, Teich, Fährte, 250 Schritte), dazu der
  erste Wechsel der Jahreszeit. Im Zeitraffer wird nichts freigeschaltet. Drei Einträge sind von Anfang an lesbar.
- **Meldung** „Neuer Eintrag im Kodex: …“ oben in der Mitte (mehrere zugleich werden zusammengefasst), abschaltbar
  in den Einstellungen; Antippen öffnet den Kodex beim neuen Eintrag.
- **Seite „Kodex“** (Hauptmenü, Taste K): Rubriken mit Zähler „n von m“ und Punkt für Neues, Einträge als Karten
  (zuletzt Entdecktes zuerst, Neues markiert bis zum Ansehen), Verborgenes nur als Zahl, Legende der fünf Status.
  iPad: breite Tafel (bis 940 Bildpunkte) mit Rubrikspalte links, unter 720 Bildpunkten Breite eine Rubrikleiste zum
  Wischen; die Kopfzeile mit „Zurück“ bleibt beim Rollen stehen; Schrift 16, Knöpfe mindestens 46 Bildpunkte hoch.
- **Spielstand:** Freischaltungen in ihrer Reihenfolge und die Markierungen „neu“ (Codes des Hauptspiels und ältere
  Stände laden mit den drei Einträgen des Anfangs). Neues Ereignis `kodex`; Zugriff `K.erweiterungen.kodex`.

**Quellenstatus:** erfunden 15, Rekonstruktion 4, umstritten 2, ungeprüft 39, **gesichert 0**. Die Websuche lieferte
nur Trefferlisten mit Auszügen; keine Fundstelle ließ sich öffnen und lesen (die Rechner liegen außerhalb der
Netzfreigabe der Sitzung). Nach der Regel der Etappe bleibt damit alles Historische „ungeprüft“, soweit es nicht
Annahme (Rekonstruktion), Vorgabe der `CLAUDE.md` (umstritten: Waffenrock mit Kreuz, Helmformen) oder erfunden ist.
`kodex-quellen.md` nennt je Angabe die gefundene Adresse und den Auszug; bei den markierten Zeilen wird nach einer
Netzfreigabe voraussichtlich „gesichert“ möglich (dann ist nur das Feld `status` zu ändern).

**Externe Dateien**, neue npm-Pakete, Eingriffe in bestehende Module, angepasste vorhandene Prüfungen: keine.
**Leistung:** kein Zeichenaufruf, kein Dreieck, keine Textur mehr (nur HTML). Je 0,4 s eine Prüfung über höchstens
60 Einträge, die Tierliste und bis zu 320 Fährtenabdrücke.
**Abweichungen von der `CLAUDE.md`:** keine (der Kodex war dort für Stufe 6 vorgesehen und ist hier vorgezogen).

**Weggelassen und Mängel**
- Kein Eintrag zur Musik (im Experiment gibt es noch keine), zu Angeln, Mühlespiel und Glockenläuten (E9 unfertig).
- Kein Verweis vom Ding im Spielbild auf seinen Eintrag, keine Suche, keine heutigen Ortsnamen (kein realer Ort).
- „Vieh im Weiler“ erscheint oft zugleich mit dem Weiler; das Rotwild steht am Waldrand und bringt den Wald mit.
- „Fährte“ zählt nur Tierfährten, nicht die eigenen Fußspuren. Die Lage der Flur steht als Koordinate im Eintrag.

**Ungetestet:** das iPad selbst (Rollen mit dem Finger, stehende Kopfzeile in Safari; die breite Tafel braucht
`:has()`, Safari ab 15.4, sonst bleibt sie schmal). Die Auslöser Trab, Schwimmen, Eis, Gewitter, Kälte, Sprint,
Teich, offenes Feld, Schritte, Truhe, Leiter, Bett, Laden, Backofen, Linde, Handel und die übrigen Tiere sind nur
über die gemeinsame Prüfung der Auslöser gedeckt, nicht einzeln durchgespielt. Geprüft: `tests/x-kodex.mjs`
(43 Prüfungen, davon 15 auf drei Tablet-Größen mit Berührung), x-grundlage, x-auftraege, stufe4a.
