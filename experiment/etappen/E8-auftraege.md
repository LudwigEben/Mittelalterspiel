# E8 Aufträge, Ruf und kleine Wirtschaft

**Neu** (Erweiterung `auftraege`: `src/erweiterungen/auftraege.js` + `.css`; Inhalte `src/daten/auftraege.js`;
Stellschrauben `src/config/auftraege.js`)
- Gespräch: Nach dem „Ansprechen“ erscheint über der Sprechblase ein Auswahlfeld mit zwei bis vier Antworten (löst
  bei der Berührung aus, auch bei gehaltenem Stick; am Computer Zeiger oder Tasten 1 bis 4). Wer weggeht, beendet es.
  Die Meldungen stehen währenddessen unten in der Mitte. Die Sätze der Stufe 4a bleiben der Gruß.
- Sieben Aufträge mit je zwei Schritten, Vergabe und Abgabe im Gespräch: Holz für die Esse (Bruchholz am Waldrand,
  lose Scheite, Berthold gibt welche; Abgabe im Gespräch oder Stück für Stück durch Reichen), Wasser für den Kessel
  (Eimer in der Hand, am Brunnen füllen; Rennen, Springen, Schwimmen verschütten), Der verlorene Beutel (Fährte
  durch eine feuchte Senke; zurückgeben oder behalten), Nachricht für den Hirten (neue Figur an der Furt), Äpfel
  auflesen (nur im Herbst), Das Pferd tränken (Tränke im Dorf oder flaches Ufer), Feuerwache (nachts mit einem
  Scheit, Zeitraffer bis zum Morgen). Kein Zeitdruck; jeder Auftrag lässt sich im Journal abbrechen.
- Journal (Menüseite, Taste J, Antippen der Zielanzeige): Ruf, Pfennige, offene Aufträge mit dem nächsten Schritt,
  erledigte Aufträge. Im Spielbild steht das laufende Ziel (abschaltbar), wahlweise mit Richtungsangabe (Standard
  aus). Jeder Bewohner weist auf „Ich suche den Weg.“ den Weg.
- Ruf im Dorf (verrufen, fremd, bekannt, geachtet): steigt durch Aufträge und Gaben (höchstens vier am Tag), sinkt,
  wenn ein Bewohner mit freier Sicht zusieht, wie die Figur etwas aus einem Haus oder einer Truhe nimmt (Wände und
  geschlossene Türen verdecken). Folgen: knapper oder freundlicher Gruß; „verrufen“ bekommt weder Auftrag noch
  Handel; das Bett im Holzhaus erst ab „bekannt“; ab „geachtet“ kostet Teureres einen Pfennig weniger.
- Pfennige: Lohn; Handel beim Schmied (Seil, Messer; kauft Holzscheite) und bei Mechthild (Brot, Äpfel). Brot und
  Äpfel lassen sich im Inventar essen: Die Ausdauer erholt sich einige Minuten 1,6-mal so schnell. Kein Hunger.
- Spielstand: eigener Abschnitt der Erweiterung; Codes des Hauptspiels laden mit leerem Stand.

**Eingriffe in den Bestand**: `bewohner.js` gibt `sage` und `baueFigur` heraus; `interaktion.js` kennt `vorrang` bei
Zielen; `dorf.js` Formen für Eimer und Fundbeutel; `gegenstaende.js` `essbar`, `fest`, drei Gegenstände; Inventar mit
„Essen“; `daten/dorf.js` zwei Apfelbäume (kleine Bäume der Art „eiche“; Früchte und Fallobst von der Erweiterung);
`daten/welt.js` Fläche „senke“ (Matsch, Radius 6,5 m, links des Wegs nach Norden); ein Kurzhinweis.

**Externe Dateien**: keine. **Neue npm-Pakete**: keine. **Angepasste vorhandene Prüfungen**: keine.

**Leistung** (Standort „dorf“, „einfach“; gemessen durch Aus- und Einblenden der Gruppe): schlimmster Fall (Herbst,
offener Beutel-Auftrag) 109 → 114 Zeichenaufrufe, + 3500 Dreiecke; sonst im Dorf kein zusätzlicher Aufruf. Bruchholz
und Fallobst sind je ein Instanznetz, alles ist ab 90 m ausgeblendet (Hirte 140 m); die Apfelbäume laufen im Wald mit.

**Abweichungen von der `CLAUDE.md`**: Stufe 4a nennt „kein Dialogsystem, kein Handel“ für die Dorfbewohner; hier
gibt es beides in kleiner Form. Auftraggeber sind nur die fünf Bewohner, die auf jeder Grafikstufe im Dorf stehen,
und der Hirte (auf „einfach“ und „niedrig“ fehlen Irmgard, Konrad und Adelheid).

**Historisches** (nicht nachgeschlagen, ungeprüft): Pfennig als gängige Silbermünze; Preise und Löhne sind
Spielwerte. Die Namen sind als für die Zeit gebräuchlich angenommen. Feuerwache, Schur am Montag, Reden: erfunden.

**Weggelassen und Mängel**: Schaf (E6 fehlt, stattdessen der Beutel), Kodex-Einträge (E7 fehlt), Fisch (nur als
Preis in den Daten), Nachricht in der Kapelle. Die Mulden der Fährte wirken gezeichnet. Im Gespräch bleibt das
Bedienelement „Ansprechen“ stehen. Im Haus steht nie jemand: Zeugen gibt es nur durch offene Türen und Läden. Der
Hirte hat keinen Tagesablauf. Bruchholz und Fallobst kommen am nächsten Spieltag wieder.

**Ungetestet**: iPad (Lage des Auswahlfelds bei schmalem Bild, Hochformat), Regen auf der Fährte, Tränken am Bach,
Abbruch der Feuerwache. Geprüft: `tests/x-auftraege.mjs` (42), stufe4a, x-grundlage, stufe3b, x-wald, x-gelaende,
x-dorf-optik; Aufnahmen auf „einfach“, „niedrig“ und „hoch“.
