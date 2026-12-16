# E4 Wasser (in Arbeit)

## Fertig (gepusht)

- Wasser-Shader für Teich und Bach (`src/welt/wasser.js`, Erweiterung `src/erweiterungen/wasser.js`, Stellschrauben
  `src/config/gewaesser.js`): Netz auf dem Raster des Geländes mit Tiefe je Eckpunkt (`aWasser`), Farbe und Durchsicht
  nach Tiefe, zwei Wellenlagen, Himmelsspiegelung nach Blickwinkel, Glitzern, weicher Rand mit Schaumsaum, Fließen im
  Bach (schneller an der Furt), Tropfenringe bei Regen, Wind, Eis vom Ufer her. Detailgrad 0 („einfach“): bisherige
  Fläche; 1: berechnete Wellen; 2: Wellen aus einer beim Start berechneten Normalen-Textur (keine externe Datei).
- `tests/x-wasser.mjs`.

- Ufer (`src/welt/uferpflanzen.js`, Erweiterung `src/erweiterungen/ufer.js`, Abschnitt `ufer` der Konfiguration):
  Schilf, Rohrkolben, Binsen, Seerosenblätter (ein Zeichenaufruf, gezeichnetes Pflanzenbild, Alpha-Test), Ringe
  springender Fische in der Dämmerung, Libellen an Sommertagen. Glanz von Sonne und Mond begrenzt und nahe der
  Kamera in Lichtpunkte zerlegt, lückiger Schaumsaum, kurze Schaumstreifen an den Furten.

## Als Nächstes

- Aufnahmen aller Lagen ansehen und nachbessern, Zahlen (Zeichenaufrufe, Dreiecke), übrige Tests, PLAN und EXPERIMENT.md.
