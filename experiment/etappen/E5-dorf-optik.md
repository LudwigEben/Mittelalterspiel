# E5 Dorf-Optik

**Neu**
- Oberflächen (`src/dorf/flaechen.js`, `src/daten/dorfflaechen.js`, Erweiterung `dorfoptik`, `src/config/dorfoptik.js`):
  Jedes Bauteil trägt Texturkoordinaten und die Lage in einer Feldtextur (sampler2DArray, zwölf Lagen: Lehmputz,
  Bohlen, Balken, Bruchstein, Stroh, Schindeln, Bohlentür mit Eisenbändern, Flechtwerk, Lehmboden, Heu, Ackererde,
  Kalkputz). Das Dorf bleibt ein Netz mit einem Material; die Flächenfarbe tönt die Textur. Im Shader: dunkler
  Wandfuß, verschattete Unterseiten, über die Werte aus `natur.js` Schnee auf Dächern, Zäunen und Haufen und nasse
  dunkle Wände und Dächer (Innenräume und alles unter Dach bleiben trocken). „einfach“: Flächenfarben ohne Textur.
- Formen: Dächer mit Dicke, Überstand, Firstlage; Rauchloch mit Haube statt Schornstein (dort steigt der Rauch
  auf); Türgewände mit Sturz und Schwelle, Fenstergewände, Rähm, Firstständer. Kapelle als Saalkirche (First jetzt
  längs): Apsis, Rundbogenfenster, Portal, Glockenträger. Schmiede: Esse mit Kohlebett, Blasebalg, Werkzeug.
- Hof und Flur: Flechtzäune, Krautgarten (Kohl, Lauch, Rüben, Erbsen an Reisern), Bienenkörbe, Heuhaufen,
  Dunghaufen, Backofen, zweirädriger Karren, Tränke, Anbindebalken (alles im Dorfnetz). Südlich des Dorfs elf
  gewölbte Ackerstreifen mit Grasrainen (Erweiterung `dorfflur`, `src/daten/dorfflur.js`): Winterfrucht,
  Sommerfrucht, Brache; Saat, grünes und gelbes Korn, Stoppeln und gepflügte Erde im Jahreslauf, Halme im Wind.
- Innenräume: Lehmboden mit Stroh, rußige Deckenbalken, Kesselhaken mit Kessel, Kugeltöpfe, Daubenschalen,
  Regalbrett, Kienspanhalter, Kräuterbündel, Betten mit Strohsack. Nachts Schein aus Türritzen, Läden und Rauchloch.

**Externe Dateien**: keine fremden; selbst gezeichnet (`werkzeuge/dorf/baue.py`, 300 kB, `quellen/nachweise/dorf.json`).

**Leistung** (Standort „dorf“, „mittel“, Bild ohne Schattendurchgang; vorher → nachher)
- Zeichenaufrufe 216 → 212, Dreiecke 335 792 → 358 433, Texturen 17 → 19. Netze der Dorfgruppe 32 → 29 (Türgriff
  im Türblatt), dazu Flur 2 („einfach“ 1), nachts 1 für den Schein. Dreiecke: Außennetz 13 631, Innenräume 5031,
  Flur 3696, Halme 1400/2600/4000 (niedrig/mittel/hoch), Rauch + 6240. Feldtextur 17 MB (niedrig 4 MB).
- „einfach“: 168 Aufrufe, 316 166 Dreiecke (vorher nicht gemessen: zwei Netze weniger, rund 14 000 Dreiecke mehr).

**Historische Angaben** (Websuche; gelesen wurden nur die Trefferzusammenfassungen, nicht die Seiten selbst)
- Gartenbohne erst im 16. Jh. aus Amerika (bmluk.gv.at, „Gartenbohne“): deshalb Erbsen statt „Bohnen an Stangen“.
- Wölbäcker und Dreifelderwirtschaft (journals.ub.uni-heidelberg.de, Mitt. DGAMN; lwl.org, „Mittelalterliche
  Landwirtschaft“): Beete mit Rücken und Furche, meist 8 bis 33 m breit, Beginn umstritten; hier 7 m (zu schmal).
- Ländlicher Hausbau des 11.–13. Jh. ist kaum datiert (ebd.): Pfostenbau, Rauchloch und Haube sind Rekonstruktion.
  Ungeprüft: Strohkörbe für Bienen um 1200, Form von Blasebalg, Backofen, Karren, Kienspanhalter, Glockenträger.

**Abweichungen und Grenzen**
- Neue Hindernisse: Apsis, Blasebalg, Gartenzaun, Haufen, Backofen, Karren, Tränke, Anbindebalken. Bestehende
  Kollision, Türen, Läden, Truhen und Ziele sind unverändert; keine vorhandene Prüfung wurde angepasst.
- Außerhalb des Dorfs geändert: `gelaende.js` kennt rechteckige Flächen; die Flur zählt als „ufer“ (weiche Erde,
  kein Gras; Bäume und Büsche entfallen dort); das Licht der Feuer sitzt 0,4 m höher.
- Weggelassen: Obstbäume (bräuchten eine eigene Baumart), Schubkarre (Datierung unsicher), getretene Halme.
- Mängel: Der Ackerrand schneidet das Gelände gezackt; der Türschein bleibt bei offener Tür stehen; Stroh und
  Stein wiederholen sich aus der Ferne sichtbar; Gartenpflanzen stehen auch im Winter.

**Ungetestet**: iPad (Feldtextur braucht WebGL 2; Füllrate der Halme), Wind, Wege der Bewohner an den neuen
Hindernissen. Geprüft: `tests/x-dorf-optik.mjs` (31), stufe4a, x-grundlage, x-gelaende, x-wald; Aufnahmen aller Lagen.
