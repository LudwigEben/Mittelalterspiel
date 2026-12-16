# E6 Tiere (in Arbeit)

**Fertig**
- Erweiterung `tiere` (`src/erweiterungen/tiere.js`, Verhalten `src/tiere/verhalten.js`, Gestalten
  `src/tiere/gestalt.js`, Arten und Orte `src/daten/tiere.js`, Stellschrauben `src/config/tiere.js`).
- Hoftiere aus eigener Geometrie, je Art ein Netz mit Instanzen (Beine, Kopf, Schwanz bewegen sich im Shader):
  Hühner mit Hahn am Stall, Schafe und Rinder auf einer Weide mit Stangenzaun am Nordwestrand des Dorfs, Schweine
  am Dunghaufen, Hofhund am Wohnhaus. Fressen, picken, gehen, ausweichen; abends in den Stall, morgens heraus;
  Hühner bei starkem Regen in den Stall. Der Hund kommt zur Figur, begleitet sie und bellt nachts.
- Spurensystem: Arten „paarhufer“ und „pfote“ in eigenem Ringpuffer (nicht im Spielstand).
- Test `tests/x-tiere.mjs`.

**Als Nächstes**
1. Modelle mit Skelett (Quaternius, CC0) für Rind und Hirsch, Nachweise.
2. Wild (Rothirsch, Hase, Fuchs) und Enten; Vögel am Himmel.
3. Fährten prüfen, Laute am Tier (Klang E1), Füttern und Streicheln.
4. Aufnahmen, Zahlen, Notiz, PLAN.md, EXPERIMENT.md.
