# E5 Dorf-Optik

Ziel: Der Weiler sieht nach einem Dorf um 1200 aus statt nach farbigen Kästen. Heute baut `src/dorf/dorf.js` alle
festen Teile aus Quadern mit Vertexfarben in ein Netz (Daten: `src/daten/dorf.js`).

## Umfang

1. **Oberflächen:** Lehmputz über Flechtwerk mit sichtbaren Pfosten, Bohlenwände, Strohdach mit Dicke, Traufkante
   und First, Holzschindeln, Bruchsteinmauer (Kapelle, Steinhaus), Bohlentüren mit Eisenbändern, Läden. Texturen aus
   erreichbaren freien Quellen (siehe `quellen.md`, dort auch die Lücken) oder prozedural im Canvas erzeugt
   (Rauschen, Fasern, Fugen); UV-Koordinaten für die Bauteile ergänzen.
2. **Formen:** Dachüberstand, Giebel, Rauchloch im First statt Schornstein, Schwellen, Türstürze; Kapelle als kleine
   romanische Saalkirche (Rundbogenfenster, kleine Apsis oder gerader Chorschluss, Glockenträger); Schmiede mit Esse.
3. **Hof und Flur:** Flechtzäune statt Lattenzäune, Krautgarten (Kohl, Lauch, Bohnen an Stangen), Obstbäume,
   Heuhaufen, Dunghaufen am Stall, Holzstöße, Bienenkörbe aus Stroh, Backofen im Freien, zweirädriger Karren, Trog,
   Anbindebalken; um das Dorf einige lange schmale Äcker mit gewölbtem Profil und Getreide im Jahreslauf (Saat im
   Frühjahr, gelb im Sommer, Stoppeln im Herbst), Brache, Wiese.
4. **Innenräume:** Lehmboden mit Stroh, rußige Balken, Kesselhaken über der Herdstelle, Kugeltöpfe, Daubenschalen,
   Regalbrett, Kienspanhalter, aufgehängte Kräuter; Betten mit Strohsack.
5. **Wetter und Zeit:** Schnee auf Dächern und Zäunen (wie auf Bäumen, über `natur.js`), nasse dunkle Wände bei
   Regen, nachts warmer Schein aus Türritzen und Rauchloch der bewohnten Häuser, Rauch nur, wo ein Feuer brennt.

## Vorgaben

- Alles bleibt in wenigen Netzen (Zeichenaufrufe im Dorf höchstens +20 % gegenüber heute auf „mittel“).
- Kollision, Türen, Läden, Truhen, Leiter, Treppe und alle Ziele der Interaktion bleiben in Lage und Verhalten
  unverändert (die Tests der Stufe 4a müssen bestehen).
- Historische Angaben kurz prüfen (Websuche) und in der Etappennotiz mit Quelle und Status vermerken; nichts, was
  es um 1200 im Dorf nicht gab (Schornstein, Glasfenster, Spinnrad, Schubkarre: Datierung prüfen).
- „einfach“: wie heute, ohne Texturen.

## Abnahme

`tests/x-dorf-optik.mjs`: Texturen/Material je Stufe, Schnee wirkt auf Dächer, Äcker folgen der Jahreszeit,
Zeichenaufrufe im Rahmen, keine Konsolenfehler; `tests/stufe4a.mjs` unverändert grün. Aufnahmen: Dorfgasse, Kapelle,
Schmiede, Hof mit Garten, Äcker, zwei Innenräume; Tag, Abend, Nacht, Winter; „einfach“ und „hoch“.
