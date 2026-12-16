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

- Modelle mit Skelett ab „niedrig“: Rind und Rothirsch (Quaternius, CC0), Fuchs (Khronos-Beispielmodell, CC0/CC BY 4.0),
  aufbereitet mit `werkzeuge/tiere/baue.py`; Nachweise in `quellen/nachweise/tiere.json`.
- Wild (Rothirsch mit Hirschkühen, Feldhasen, Fuchs in der Dämmerung), Enten auf dem Teich, Vögel am Himmel
  (Krähen, Bussard, Schwalben im Sommer, Starenschwarm im Herbst), Fährten im Schnee, Laute am Tier (Hund und Ente
  neu aus dem Oculus Audio Pack), Streicheln und Füttern (Hund, Schaf, Rind, Pferd).

**Als Nächstes**
1. Aufnahmen prüfen und nachbessern (Vögel, Fährte, Hof bei Nacht), Zahlen für die Leistung.
2. Notiz fertigstellen, PLAN.md, EXPERIMENT.md, übrige Tests (x-grundlage, stufe2, stufe4a, x-auftraege).
