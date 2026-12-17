# E12 Himmel und Wetter: Feinheiten (in Arbeit)

Stand: Zwischenstand. Schalter je Grafikstufe in `src/config/feinheiten.js` (`feinheiten.an`), Bedingungen in
`src/erweiterungen/feinheiten.js`, gezeichnet in `src/umwelt/himmel.js` (Kuppel und Nebel-Einhängung).

## Fertig

- Talnebel am kühlen, feuchten, windstillen Morgen: Dichte fällt mit der Höhe ab, liegt in Senken und über dem
  Teich, löst sich mit steigender Sonne auf. Über die Nebel-Einhängung aller Materialien (kein Zusatzdurchlauf).
- Himmel: Überstrahlen der Sonnenscheibe, Abendrot auf Wolkenunterseiten, Mondmeere und Mondhof nach der Phase
  (Phasen und Mondlicht nach Phase gab es schon), Regenbogen nach einem Schauer bei tiefer Sonne.
- Aufnahmen: Lagen `talnebel, fruehnebel, abendwolken, regenbogen, vollmond, neumond, sichel` und weitere.

- Schwebeteilchen in einem Zeichenaufruf (`src/erweiterungen/_feinteilchen.js`): Aufschlagspritzer des Regens,
  Atemwolken von Figur und Pferd, fallendes Laub, Glühwürmchen, Mücken, Blütenstaub, Staub auf trockenen Wegen;
  Böen im Gras (`src/umwelt/natur.js`, `uBoe`); der Blitz hellt Landschaft und Dunst auf. Neues Ereignis `huf`.
- Test `tests/x-himmel.mjs` (23 Prüfungen), `tests/stufe2.mjs` unverändert grün.

## Als Nächstes

- Aufnahmen der Teilchen ansehen und nachbessern (Sichtbarkeit von Atem, Laub, Glühwürmchen, Mücken), Zahlen
  (Zeichenaufrufe), Plan und EXPERIMENT.md.
