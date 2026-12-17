# E9 Tätigkeiten (in Arbeit)

**Fertig**
- Lagerfeuer (`src/erweiterungen/lagerfeuer.js`, `src/config/taetigkeiten.js`, `src/daten/taetigkeiten.js`,
  `src/ton/kurzton.js`): Knopf „Feuer anlegen“ am Holzscheit im Inventar; hinknien, schichten, vier Schläge mit
  Feuerstahl und Feuerstein, anblasen. Brennt drei Spielstunden je Scheit (höchstens neun), nachlegen am Feuer oder
  über das Inventar, wärmt und trocknet wie die Feuerstellen des Dorfs, Rauch, Fackel entzünden, Rast auf dem Stein
  daneben (Zeitraffer eine Stunde), neu entfachen, höchstens zwei Feuer, Spielstand. Prüfung: `tests/x-taetigkeiten.mjs`.

- Pferd (`src/erweiterungen/pferdruf.js`, Verhalten in `src/pferd/pferdverhalten.js`): Pfiff (Knopf oben rechts,
  Taste P): Es kommt im Trab, wenn es in Hörweite (70 m) steht und der gerade Weg frei ist. Anbinden und Losbinden am
  Anbindebalken im Dorf (Standplatz, Strick, im Spielstand; Aufsitzen bindet los). Beim Füttern senkt es den Kopf.

- Angeln (`src/erweiterungen/angeln.js`): Angel im Dorf und am Teich; auswerfen, warten, beim Biss „Anschlagen“;
  Fisch (roh) ins Inventar, an jedem Feuer braten, essen, verschenken, verkaufen. Dämmerung, Nacht, Regen ändern
  Wartezeit und Arten. Mühlespiel (`src/erweiterungen/muehle.js`, Regeln in `src/spiele/muehle.js`) am Spieltisch
  neben Berthold am Feuer, um einen Pfennig oder ohne Einsatz. Glocke läuten (`src/erweiterungen/gelaeut.js`).

**Als Nächstes**: Prüfung am Tablet, Aufnahmen, historische Angaben und Zahlen hier vermerken, Abschluss.

**Eingriffe in den Bestand**: `dorf.js` (Feuer in der Liste mit `fremd` halten Licht und Flackern auch fern des Dorfs
in Gang; `kraft` dämpft das Licht), `oberflaeche.js` und `gegenstaende.js` (`nutzen`: eigener Knopf im Inventar).
