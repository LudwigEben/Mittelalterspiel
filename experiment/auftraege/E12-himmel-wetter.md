# E12 Himmel und Wetter: Feinheiten

Ziel: Momente, die man sich merkt. Himmel, Wetter und Jahreszeiten gibt es schon (`src/umwelt/`); diese Etappe fügt
billige, wirkungsvolle Einzelheiten hinzu.

## Umfang (jede Einzelheit einzeln abschaltbar nach Grafikstufe)

1. **Morgen- und Talnebel:** Nebel mit Höhenabfall in Senken und über dem Wasser bei kühlem, feuchtem Morgen, der
   sich mit der Sonne auflöst (über die gemeinsame Shader-Einhängung, kein Zusatzdurchlauf).
2. **Licht:** Sonnenscheibe mit sanftem Überstrahlen, Mond mit Phasen im Lauf der Spieltage und Mondlicht nach
   Phase, Abendrot auf Wolkenunterseiten; nach einem Schauer bei tiefer Sonne ein Regenbogen gegenüber der Sonne.
3. **Regen und Schnee:** Aufschlagspritzer am Boden und Ringe auf Pfützen, tropfende Dachkanten, nasser Glanz;
   Schneeflocken mit Wind, zunehmende Schneedecke auch auf Dächern, Zäunen und liegenden Gegenständen; Atemwolken
   von Figur und Pferd bei Kälte; Blitz erhellt kurz die Landschaft.
4. **Jahreszeiten-Leben:** fallendes Laub im Herbst (wenige Instanzen im Blickfeld), Blütenstaub und Insekten über
   Sommerwiesen, Glühwürmchen an warmen Juninächten am Waldrand, Zugvögel im Herbst.
5. **Wind:** sichtbare Böen im Gras, Staub auf trockenen Wegen, Rauchfahnen.

## Vorgaben

- Alles zusammen darf auf „mittel“ höchstens wenige Zeichenaufrufe und kaum Rechenzeit kosten; „einfach“: nichts
  davon außer dem Mond.
- Keine Übertreibung: lieber selten und stimmig als ständig.

## Abnahme

`tests/x-himmel.mjs`: jede Einzelheit lässt sich über ihre Bedingungen auslösen (Zeit, Wetter, Jahreszeit setzen) und
ist je Stufe an oder aus, keine Konsolenfehler. Aufnahmen: Talnebel am Morgen, Regenbogen, Vollmond und Neumond,
Schneetreiben im Dorf, Herbstlaub, Glühwürmchen.
