# Fable-Bedarf

Aufgaben, die nach den Regeln „Modellwechsel“ in `EXPERIMENT.md` an eine Sitzung mit Fable gehen. Je Aufgabe ein
Eintrag; die Sitzung bearbeitet nur diese Aufgaben.

## 1. Waffenrock beim Laufen: Kotte und Oberschenkel schauen vorn durch den Saum (Etappe F6)

**Erledigt** in der Figurenwerkstatt, Schritt W4 (Version 0.18.3): Der Waffenrock ist zu Fuß ein eigenes feines Gewebe
(`src/figur/gewebe.js`), der Rock darunter liegt an den Schenkeln an, und ein letzter Durchgang hält jede Ecke auf Abstand.
Die Messung im Lauf, im Sprint und in der Kurve findet keine Ecke mehr unter 1 cm. Die Beschreibung bleibt als Nachweis stehen.

- **Aufgabe**: Beim Laufen und im Sprint soll der Saum des Waffenrocks (Standardausstattung) die darunter getragenen
  Gewänder und die Beine vorn verdecken (Auftrag F, 4.6 c und 4.7 b; Checkliste der Bildkontrolle).
- **Symptom**: In der Bildfolge `std-lauf-folge` (8 Zeitpunkte über einen Schrittzyklus, Stufe „hoch“) zeigen sich
  in 6 von 8 Bildern blaue Flecken vorn unten am weißen Waffenrock (vermutlich die Kotte, die bis zum Knie reicht),
  in 3 von 8 Bildern zeichnet sich der vordere Oberschenkel braun auf dem Rock ab (er stößt durch). Auf „einfach“
  (ohne Stoffsimulation, Beinfolge allein über den Shader-Versatz der Etappe M3) gibt es dasselbe in kleinerer Form:
  dunkle Zacken am Saum in allen Bildern, Oberschenkel in 3 von 8. Die Prüfungen „Rock vor dem vorderen Knie“ in
  `tests/x-fehler.mjs` bleiben grün; sie prüfen nur das Knie.
- **Versuche mit Ergebnis**:
  1. Schlitz vorn und hinten im Ring des Rocksaums (für den Ritt eingeführt) zu Fuß geschlossen, nur am Pferd offen:
     kein sichtbarer Unterschied im Lauf (Tests grün, im Zweig enthalten).
  2. Verschiebung des Rings in Zylinderlage statt bilinear (damit zwischen zwei Gitterspalten keine Sehne nach innen
     entsteht): kein sichtbarer Unterschied, Rechenzeit über der Grenze (0,309 statt 0,3 ms); zurückgenommen.
  (Vorher, als Ursache anderer Mängel behoben und hier ohne Wirkung: Falten nur nach außen statt als Sinus.)
- **Vermutung**: Zwei Verfahren arbeiten gegeneinander. Die Kotte (und das Kettenhemd) folgen den Beinen nur über den
  Shader-Versatz (`src/figur/stoff.js`, `stoffVersatz`: Versatz je Höhe nach der Lage von Hüfte, Knie und Knöchel),
  der Waffenrock zusätzlich über das Gitter der Stoffsimulation (`src/figur/tuch.js`, Rocksaum 8 × 3, ohne Kollision
  mit den Beinen). Verschiebt das Gitter Ecken des Waffenrocks in der Höhe oder seitlich, bekommen sie einen anderen
  Versatz als die darunter liegenden Ecken der Kotte; die Regel „nie enger als in Ruhe“ (`saumEnger`) schützt nur den
  Abstand zur Achse an den Gitterpunkten. Der Oberschenkel stößt schon ohne Simulation durch, weil der Versatz
  zwischen Hüft- und Kniehöhe nur linear mischt.
- **Betroffene Dateien**: `src/figur/tuch.js` (Rocksaum: `saumGitter`, `teilschritt`, `zeichne`), `src/figur/stoff.js`
  (`stoffVersatz`), `src/figur/figur.js` (Röcke: `merkeRock`, Lagen Kotte, Kettenhemd, Waffenrock),
  `src/config/figurdetail.js` (`tuch`).
- **Reproduktion**: `npm run build`, dann
  `TEST_PORT=4188 node werkzeuge/figuren/nah.mjs bilder hoch std-lauf-folge` (8 Bilder und ein Bogen in `bilder/`);
  zum Vergleich dasselbe mit `einfach` statt `hoch`.
- **Auslöser**: 4 (zwei aufeinanderfolgende Bildkontrollen ohne sichtbaren Fortschritt).
