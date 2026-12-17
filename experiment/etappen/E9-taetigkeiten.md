# E9 Tätigkeiten (in Arbeit)

**Fertig**
- Lagerfeuer (`src/erweiterungen/lagerfeuer.js`, `src/config/taetigkeiten.js`, `src/daten/taetigkeiten.js`,
  `src/ton/kurzton.js`): Knopf „Feuer anlegen“ am Holzscheit im Inventar; hinknien, schichten, vier Schläge mit
  Feuerstahl und Feuerstein, anblasen. Brennt drei Spielstunden je Scheit (höchstens neun), nachlegen am Feuer oder
  über das Inventar, wärmt und trocknet wie die Feuerstellen des Dorfs, Rauch, Fackel entzünden, Rast auf dem Stein
  daneben (Zeitraffer eine Stunde), neu entfachen, höchstens zwei Feuer, Spielstand. Prüfung: `tests/x-taetigkeiten.mjs`.

**Als Nächstes** (Reihenfolge des Auftrags): Pferd rufen und anbinden; Angeln samt Fisch und Braten; Mühlespiel;
Glocke läuten; historische Angaben prüfen und hier vermerken.

**Eingriffe in den Bestand**: `dorf.js` (Feuer in der Liste mit `fremd` halten Licht und Flackern auch fern des Dorfs
in Gang; `kraft` dämpft das Licht), `oberflaeche.js` und `gegenstaende.js` (`nutzen`: eigener Knopf im Inventar).
