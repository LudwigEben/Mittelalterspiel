# Bericht Etappe G3: Einbau vorbereitet

## Stand

- Zweig: `gasthaus`, abgezweigt von `experiment` bei d09a3ba. Gebaut und geprüft gegen `experiment` **7f29a45**,
  jeweils in einer Wegwerf-Kopie außerhalb des Repositorys. `experiment` ist nicht eingemischt.
- Während der Arbeit kam auf `experiment` die Etappe M4 hinzu: Stand jetzt **4d84176** (git fetch am 18.12.2026).
  Der Einbau passt auch dazu (Einbautest unten). Für M4 übernommen: Herdfeuer tragen jetzt ein Feld `haus` und
  leuchten nur, solange die Figur im selben Haus ist; das gilt nun auch für den Herd des Gasthauses.
- Außerhalb von `gasthaus/` ist nichts angelegt, geändert oder gelöscht.

## Was fertig ist

- **Modul in endgültiger Form** unter `gasthaus/modul/`, Aufbau wie `src/`: die Erweiterung
  (`erweiterungen/gasthaus.js`), Stellschrauben (`config/gasthaus.js`), Daten und neun Kodex-Einträge mit
  Quellenstatus (`daten/`), der Code im Ordner `gasthaus/` (elf Dateien). Neue fremde Dateien gibt es nicht; die
  Ordner `gasthaus/medien/` und `gasthaus/nachweise/` bleiben leer.
- **Neu in G3:**
  - Spielstand: Tür offen oder zu; eine bezahlte, noch nicht verzehrte Bestellung steht nach dem Laden wieder auf
    dem Schanktisch, ohne erneut zu bezahlen. Neues Spiel: Tür zu, keine Bestellung.
  - Bricht das Spiel das Trinken ab (etwa beim Laden), stellt die Figur den Becher zurück; die Bestellung bleibt.
  - „Drinnen“: Das Gasthaus meldet seinen Gastraum beim Dorf an (eine kleine Einhängestelle, Diff in EINBAU.md).
    Dann regnet es im Haus nicht, die Figur wird nicht nass, das Spiel meldet den Ortswechsel, Tiere bleiben draußen.
  - Die Figur geht nicht mehr durch Wirt, Magd und Gäste (sie wird hinausgeschoben wie bei den Dorfbewohnern).
  - Das Pferd passt nicht durch die Tür (freier Durchgang 0,9 m wie bei den Haustüren des Weilers).
  - Kodex-Eintrag zum Hauszeichen erscheint, wenn man sich dem Haus nähert (neues Ereignis „nahe“).
  - Sprechblasen der Leute erscheinen nur, wenn man sie sieht (Figur im Gastraum oder Blick durch die offene Tür).
    Vorher standen sie von draußen durch die Mauer im Bild; der Fehler zeigte sich erst im Einbautest.
- **Angepasst an den neuen Stand von `experiment`:**
  - Becher in der Hand: Seit der Etappe M3 liegt der Haltepunkt der Hand in der Mitte der Faust, gut 2 cm neben dem
    Punkt, auf den die Armrechnung die Hand stellt. Das Gasthaus richtet Gefäße jetzt nach diesem Punkt der
    Armrechnung; damit sitzt der Becher im alten wie im neuen Stand gleich (Becherrand 5 mm vor dem Mund).
  - Hat die Figur etwas aus der neuen Tasche in der rechten Hand (etwa einen Apfel), steckt sie es zum Trinken weg
    und nimmt es danach wieder (wie beim Trinken am Wasser).
  - Symbole am Aktionsknopf: Tür, Sprechen (Bestellen), Becher (Trinken), Essen.
  - Abstände werden ohne `Math.hypot` gerechnet (in Safari langsam), wie im Spiel seit Etappe M2.
- **EINBAU.md:** Dateien und Ziele, vier Diffs, Standort mit Begründung und Prüfliste, Kollision, „drinnen“,
  Ereignisse, Spielstand, Grafikstufen, Teile von K, Tests.
- **Einbautest** `gasthaus/vorschau/tests/einbau.test.mjs`: entpackt `experiment` in einen temporären Ordner,
  kopiert nach der Tabelle in EINBAU.md, wendet die Diffs aus EINBAU.md an, baut und prüft das Spiel im Testbrowser.

## Entscheidungen

- **Einhängestelle statt größerer Änderungen:** Eine Funktion `registriereInnen` in `src/dorf/dorf.js` reicht. Alles,
  was das Spiel für Häuser schon kann (Regen, Ton, Spuren, Tiere, Ortswechsel), gilt dann auch für das Gasthaus;
  `src/main.js` bleibt unverändert.
- **Kodex:** Das Spiel hat schon genau 60 Einträge, und sein Test erlaubt höchstens 60. Ich schlage vor, die Grenze
  auf 70 zu setzen (Diff). Wer das nicht will, müsste Einträge zusammenlegen; das entscheidet die Hauptsitzung.
- **Fundstellen** stehen jetzt nicht mehr in den Daten, sondern als Diff für `experiment/notizen/kodex-quellen.md`,
  wie bei den übrigen Einträgen.
- **Kein Eintrag in HANDEL** (in G2 angekündigt): Der Wirt handelt über das eigene Auswahlfeld; ein Eintrag in HANDEL
  bliebe ungenutzt.
- **Offene Hand:** Die neuen Handformen des Spiels (Faust, hohle Hand) nutze ich für den Becher noch nicht. Die Lage
  von Hand, Becher und Mund ist für die offene Hand abgestimmt und gemessen; die hohle Hand bräuchte eine neue
  Abstimmung.
- **Standort bleibt** bei (−27, 4) relativ zur Dorfmitte, Tür nach Süden: frei, eben, alle Abstände eingehalten.
  Ehrlich dazu: Das Haus steht hinter dem Holzhaus am Ende der Dorfgasse; vom Dorfplatz sieht man nur Obergeschoss,
  Hauszeichen und Rauch. Für den Umbau des Dorfs schlage ich einen kurzen Weg zum Vorplatz vor und rate zu einem
  Platz an der Dorfstraße (EINBAU.md, Abschnitt 4).
- **Laden einer Bestellung:** Das Bier steht nach dem Laden sofort auf dem Schanktisch, statt dass der Wirt es neu
  zapft. Wirt, Magd und Gäste werden wie die Dorfbewohner nicht gespeichert.
- `nachweise/vorschau-eingebettet.json` heißt jetzt `vorschau/nachweise-eingebettet.json`: Die Datei gehört zur
  Vorschau und hat nicht das Format von `quellen/nachweise/`; beim Einbau darf sie nicht mitkopiert werden.

## Tests

- **Einbautest gegen `experiment` 7f29a45** (Stand, gegen den gebaut wurde): **50 von 50 Prüfungen bestanden**
  (`vorschau/tests/einbau-ergebnis-7f29a45.json`; gelaufen vor der Übernahme des Felds `haus`, das dieser Stand nicht
  kennt). Darin:
  - Einbau: Dateitabelle gelesen, 17 Dateien kopiert, keine Datei des Spiels überschrieben, alle vier Diffs angewendet,
    Nachweise geprüft, Bau ohne Fehler, Start ohne Konsolenfehler.
  - Standort: alle Abstände eingehalten (siehe EINBAU.md, Abschnitt 4), Boden eben.
  - Mauern und geschlossene Tür sperren; die Tür öffnet sich mit Ring und Riegel; durch den offenen Durchgang passt die
    Figur, das Pferd nicht.
  - Drinnen: Das Spiel meldet den Ortswechsel (`ort` mit `haus: 'gasthaus'` und zurück), im Regen bleibt die Figur
    drinnen trocken (Nässe 0), draußen wird sie nass (0,32 nach 25 s).
  - Bestellen mit den Pfennigen des Spiels (2 → 1, Ereignis `handel`), der Wirt stellt das Bier nach 13 s hin,
    Trinken: Becherrand 5 mm vor dem Mund, Hand an ihrem Ziel; ein Apfel in der Hand wird dafür weggesteckt und danach
    wieder genommen.
  - Die Figur wird aus dem Reisenden hinausgeschoben (0,50 m Abstand).
  - Abbruch mitten im Trinken: Becher wieder auf dem Schanktisch, Bestellung bleibt. Speichern, neues Spiel, Laden:
    Tür offen und Bier auf dem Schanktisch wie gespeichert, Pfennige wie gespeichert, das Bier lässt sich trinken.
  - Alle neun Kodex-Einträge durch Erleben freigeschaltet; die Prüfung der Auslöser durch das Spiel findet keinen
    Fehler; 69 Einträge insgesamt.
  - Grafikstufen: Leute, Rauch und Funken je Stufe wie eingestellt. Kein Fehler in der Konsole, kein Abruf aus dem Netz.
  - Tests des Spiels in der Kopie: x-klang, x-kodex, stufe4a, x-auftraege, x-dorf-optik bestanden.
- **Alle 23 Testdateien des Spiels** in einer Kopie von 7f29a45 mit Gasthaus (Lauf vor den letzten beiden Korrekturen,
  44 Minuten; `vorschau/tests/einbau-ergebnis-alle-spieltests.json`): 22 bestanden. x-klang scheiterte, und zwar nur
  mit Gasthaus: Der Klangtest erwartet, dass alle Klang-Sätze aus Dateien bestehen, das Gasthaus hatte zwei Sätze aus
  selbst erzeugten Klängen angemeldet. Behoben (die Varianten wählt jetzt das Gasthaus selbst); danach besteht x-klang.
  Die zweite Korrektur nach diesem Lauf betrifft nur die Kollision an der Gasthaustür.
- **Einbautest gegen den neueren Stand `experiment` 4d84176** (Etappe M4): **54 von 54 Prüfungen bestanden**
  (`vorschau/tests/einbau-ergebnis.json`, 20 Minuten): dieselben 45 Prüfungen zum Einbau wie oben, dazu neun Tests des
  Spiels in der Kopie, darunter der neue Übergangstest und die in M4 geänderten Tests: x-uebergaenge, x-klang,
  x-kodex, stufe4a, x-auftraege, x-dorf-optik, stufe1, x-wald, x-wasser. Die Diffs passen ohne Änderung.
- **Vorschau:** `node gasthaus/vorschau/tests/ablaeufe.test.mjs`: 65 von 65 Prüfungen bestanden (wie in G2).
- **Bilder** aus dem Spiel mit Gasthaus: `vorschau/einbau/` (Blick von der Dorfstraße, Vorplatz, Gastraum,
  Übersicht von oben). Selbst angesehen; daran fiel der Fehler mit den Sprechblasen auf.

## Vereinfachungen und Grenzen

- Die Diffs passen zu `experiment` 7f29a45 und 4d84176. Ändert die Hauptsitzung dieselben Stellen, zeigt der
  Einbautest das („Diffs lassen sich anwenden“); die Änderungen sind dann von Hand schnell gemacht.
- Im Spiel klingen Schritte auch im Erdgeschoss wie auf Holz: Das Spiel nimmt in allen Häusern einen Holzboden an
  (in der Vorschau klingt der Lehmboden wie Erde).
- Gespeichert werden nur Tür und Bestellung, nicht die Lage der Gefäße und nicht, was die Leute gerade tun.
- Der Standort ist nur für den heutigen Weiler geprüft; nach einem Umbau des Dorfs den Einbautest erneut laufen
  lassen.

## Ungeprüft

- Bildrate und Bedienung auf dem iPad; Verhalten in Safari; die Klänge (erzeugt und gezählt, nicht angehört).
- Wetter- und Windgeräusche im Gastraum: Das Spiel dämpft sie in Häusern; im Test geprüft ist nur, dass es drinnen
  nicht nass wird.
- Das Pferd am Gasthaus selbst: geprüft ist nur, dass sein Kollisionskreis nicht durch den Türdurchgang passt.

## Neue und geänderte Dateien

- `EINBAU.md` (neu geschrieben), `BERICHT-G3.md`.
- Modul: `modul/gasthaus/mathe.js` (neu); geändert: `erweiterungen/gasthaus.js`, `config/gasthaus.js`,
  `daten/gasthaus-kodex.js`, `gasthaus/schank.js`, `gasthaus/ablaeufe.js`, `gasthaus/leute.js`, `gasthaus/tuer.js`,
  `gasthaus/figuren.js`, `gasthaus/bau.js`, `gasthaus/ton.js`.
- Vorschau: `vorschau/tests/einbau.test.mjs` (neu), Ergebnisse `vorschau/tests/einbau-ergebnis.json` (letzter Lauf,
  gegen 4d84176), `einbau-ergebnis-7f29a45.json` und `einbau-ergebnis-alle-spieltests.json`, Bilder
  `vorschau/einbau/*.jpg` (neu); `vorschau/gasthaus-vorschau.html` neu gebaut; `vorschau/vorschau.js` (Pfad der
  Nachweise); `vorschau/nachweise-eingebettet.json` (verschoben).
