# Figurenwerkstatt: Stand

Auftrag: eigene Prüfseite für die Spielfigur, danach Arbeit an der Figur in fünf Schritten (W1 Prüfseite, W2 Bedienung,
W3 Körperbewegung, W4 Stoff, W5 Gesicht, Haare, Hände). Zweig `experiment`. Der Mega-Auftrag (Stadt, S3, S4) ruht.
Ausgebaut wird nur die Grafikstufe „hoch“; die niedrigeren bleiben bestehen und werden nur repariert.

| Schritt | Inhalt | Stand |
| --- | --- | --- |
| W1 | Prüfseite | fertig (0.18.0) |
| W2 | Bedienung | fertig (0.18.1) |
| W3 | Körperbewegung | fertig (0.18.2) |
| W4 | Stoff | fertig (0.18.3) |
| W5 | Gesicht, Haare, Hände | fertig (0.18.4) |

## Aufbau

- `werkstatt.html` ist der zweite Einstieg (`vite.config.js`), der Code steht in `src/werkstatt/`: `haupt.js` (Ablauf,
  Werkzeuge), `platz.js` (Boden, Prüfkörper, Studiolicht), `studiokamera.js`, `felder.js` (Umschalter), `einrichtung.js`
  (Maße und Stufen der Werkzeuge).
- Damit nichts doppelt besteht, sind aus dem Spiel ausgelagert und werden von beiden Seiten benutzt:
  `src/figur/fuehrung.js` (Kameraführung und Steuerung zu Fuß, bisher `main.js`), `src/figur/leben.js` (Stoff, Atmen,
  Blinzeln, bisher `erweiterungen/figuren.js`), `src/figur/merkmale.js` und `src/kern/einstellungen.js` (bisher `main.js`),
  `src/oberflaeche/steuerfeld.js` (Stick und Knöpfe, bisher `oberflaeche.js`), `src/kern/fehlerliste.js` (bisher
  `diagnose.js`). Das Sitzen auf der Bank läuft über das Interaktionssystem des Spiels (`src/dorf/interaktion.js`).
- Spielstand: Benutzt werden nur `ladeNeuesten`, `ladeEinstellungen` und `importiere`; der Test zählt Schreibzugriffe (0).
- Prüfplatz: Rampen 10°, 20°, 30°, 38° (begehbar bis 40°), Treppe (0,17 m hoch, 0,30 m tief), Hindernisse 0,40 m und
  0,90 m, Balken mit Unterkante 1,50 m, Bank, Becken mit 0,6 m und 2,1 m Tiefe.

## Hilfen

- Test: `TEST_PORT=4210 node tests/x-werkstatt.mjs`
- Aufnahmen: `TEST_PORT=4210 node werkzeuge/werkstatt/bilder.mjs <Ordner> <Bild,…>` (Namen in der Datei; „-folge“ ergibt
  ein Blatt mit acht Phasen)

## Messungen vor Beginn (Stand 0.17.0)

- `tests/x-figur-f.mjs`: 44 von 46. Rot: Mantelruhe (2,07 mm/s nach 3 s, erlaubt 2) und Durchdringung beim Reiten
  (Trab 16,6 mm; Mantel auf dem Pferd, nach Auftrag außen vor).
- FABLE-BEDARF Eintrag 1 besteht: In der Laufserie kippen die vorderen Teile des Waffenrocks um, Kettenhemd und Oberschenkel
  liegen frei.

## W2 Bedienung: Kennzahlen (`node werkzeuge/werkstatt/bedienung.mjs`)

| Größe | vorher | nachher |
| --- | --- | --- |
| Lauf: 90 % des Tempos nach | 0,333 s | 0,317 s |
| Bremsweg Lauf / Sprint | 0,73 / 1,91 m | 0,67 / 1,71 m |
| Ruck beim Stehenbleiben | 15 m/s² | 1,7 bis 2,5 m/s² |
| Drehen, Rate im ersten Bild | 2,4 rad/s (sofort voll) | 0,6 rad/s, nach 0,1 s 2,0 |
| Kehrtwende: volle Fahrt nach | 0,833 s | 0,783 s |
| Kamera: Einsetzen des Rückschwenks | 96 rad/s² | 24 rad/s² |
| Kamera: Rückstand in der Dauerkurve | 93° | 52° |
| Perspektivwechsel, größter Weg je Bild | 3,14 m (Sprung) | 0,25 m, Dauer 0,32 s |
| Geduckt unter 1,50 m hindurch | nein | ja (Figur bleibt darunter geduckt) |

## W3 Körperbewegung: Kennzahlen (`node werkzeuge/werkstatt/koerper.mjs`)

| Größe | vorher | nachher |
| --- | --- | --- |
| Rutschen des Standfußes: Lauf / Sprint / Kurve | 20 / 17 / 25 mm | 0 / 0 / 3 mm |
| Rutschen: Anlauf / Rampe / Treppe | 39 / 39 / 39 mm | 0 / 0 / 8 mm |
| Schweben: Lauf / Sprint / Kurve | 20 / 41 / 33 mm | 0 / 0 / 0 mm |
| Schweben: Rampe / Treppe | 31 / 49 mm | 14 / 14 mm |
| Ruck je Bild im Sprint | 48 mm | unter 30 mm |
| Nachgeben beim Aufkommen: Stand / Lauf | keines | 82 / 30 mm |
| Höhe des Kopfes geduckt (Balken 1,50 m) | 1,54 m | 1,46 m |

Neu: Gewichtsverlagerung (Standbein und Spielbein), Neigung in die Kurve, Zurücklehnen beim Bremsen, Beinhaltung im Sprung
(Absprung, Scheitel, Aufkommen), Armhaltung im Lauf. Werte: `src/config/koerperbewegung.js`. Als Vergleichsmaß dienten
Aufnahmen der CMU Motion Capture Database; im Spiel steckt davon nichts.

Angepasste Prüfungen, weil sich das Verhalten bewusst geändert hat (keine Grenze ist gelockert):
- `stufe1`: misst die Sohlenspitze in ihrer wirklichen, mitgedrehten Lage; wartet das Gleiten des Perspektivwechsels ab.
- `x-figuren`: lässt der Kamera 30 Bilder Zeit, bevor die Ego-Sicht geprüft wird; auf „hoch“ darf es mehr Netze mit
  Stoffstruktur geben als auf „mittel“.
- `x-rueckmeldung`: Der volle Eimer wird nach 0,8 s Geradeauslauf gemessen (die Figur neigt sich jetzt in die Kurve).

## W4 Stoff (`node werkzeuge/werkstatt/stoff.mjs`, `src/figur/gewebe.js`)

Zu Fuß ist jede gezeichnete Ecke von Mantel und Waffenrock ein Massepunkt (Verfahren XPBD mit 480 kleinen Teilschritten je
Sekunde; Gewicht, Luftwiderstand, Falten, Stöße gegen Beine, Arme, Rumpf und Waffen). Der Rock des Kettenhemds liegt als
glatte Haut um die Schenkel. Zuletzt hält ein eigener Durchgang die Lagen auf Abstand. Auf „mittel“ gilt dasselbe mit
weniger Punkten (das alte Tuch hielt dort die neue Körperbewegung nicht aus), auf „niedrig“ und „einfach“ sowie zu Pferd
rechnet weiter das bisherige Tuch.

| Größe | vorher | nachher |
| --- | --- | --- |
| Mantel in Ruhe, 3 s nach dem Anhalten (erlaubt 2 mm/s) | 2,07 mm/s | 0,1 mm/s |
| Ecken näher als 1 cm an der Lage darunter („hoch“) | 0 | 0 (jetzt auch in der Kurve gemessen) |
| Rechenzeit je Bild, Testbrowser: „hoch“ / „mittel“ | – / 3,0 ms | 4,5 / 2,6 ms |

- FABLE-BEDARF, Eintrag 1, ist erledigt. Der Mangel war schon vorher nicht als Abstand messbar (0 Ecken), sondern nur im
  Bild: Die vorderen Teile des Rocks kippten um und gaben Kettenhemd und Schenkel frei. Geprüft wird deshalb jetzt der
  Anteil umgeklappter Maschen (im Lauf 0 %, im Sprint rund 2 %) und die Bildfolge.
- Budget: „hoch“ braucht 15 252 Dreiecke; die Grenze dieser Stufe in `tests/x-figur-f.mjs` ist bewusst von 14 000 auf
  16 000 angehoben (Vorgabe: nur für die höchste Stufe bauen).
- Unter dem Mantel holt der Arm im Sprint nach hinten weniger weit aus, sonst stieß der Ellbogen durch das Tuch (in
  14 bis 16 von 80 Bildern eines Zwischenstands, jetzt in höchstens einem).
- Bekannte Grenze: Der Mantel zu Pferd dringt im Trab weiter 13 bis 17 mm ein, je nach Lauf (vorher 16,6 mm; nach Auftrag außen vor).
  Beim Aufsitzen wechselt der Stoff auf das bisherige Tuch, nach dem Absteigen gleitet er in 0,35 s zurück.

## W5 Gesicht, Haare, Hände (`node werkzeuge/werkstatt/gesicht.mjs`)

| Größe (bei 1,80 m) | vorher | nachher |
| --- | --- | --- |
| Kopfbreite über den Augen | 19,5 cm | 17,4 cm |
| Kopflänge | 21,7 cm | 21,0 cm |
| Augensprünge je Minute im Stand | 0 (starrer Blick) | 32 |
| Lidschläge je Minute | 13 (gleichmäßig) | 17 (schließen schneller als sie öffnen, selten doppelt) |
| Oberlid folgt dem Blick | nein | 3,3 mm |
| Miene bei Anstrengung | keine | Mund atmet mit, Brauen senken sich |
| Finger der ruhenden Hand | starr | wandern langsam (höchstens 16 mm an der Kuppe) |

- Kopf: neue Grundform (Stirn, Schläfe, Wange, Kiefer), tiefer liegende Augen, natürlicher Haaransatz, Stirnbüschel mit
  Überhang, langes Haar gescheitelt; Kinn- und Vollbart liegen als Fläche am Kiefer an. Hand mit Ballen und breiteren
  Fingerwurzeln. Werte: `src/config/figurdetail.js` (`kopfform`, `haarform`), `src/config/gesichtsregung.js`.
- Blick, Lidschlag und Miene (`src/figur/gesichtsregung.js`) gelten für die Spielfigur; die Dorfbewohner behalten ihre
  bisherige Mimik, bekommen aber die neue Kopfform.
- Zwei ältere Fehler sind mit behoben: Die zurückgeschlagene Kettenkapuze lag vorn am Kinn statt im Nacken, und der Kragen
  der Kettenhaube trat durch die Brust des Waffenrocks.
- Budget: „hoch“ 15 388, „mittel“ 11 988 Dreiecke.

### Freier Kopf (Vergleich in 0.18.4, seit 0.19.0 im Spiel übernommen)

Die Werkstatt zeigte einen Kopf aus dem Grundnetz von MakeHuman (CC0 1.0) umschaltbar neben der prozeduralen Form. Er wirkte
deutlich glaubwürdiger und ist nach Freigabe übernommen (siehe unten „Köpfe“).

Bewegungsdaten: Der Laufzyklus 09_01 der CMU-Datenbank diente nur als Maßstab für W3; eine umschaltbare Fassung gibt es dafür
nicht, weil Schrittlänge und Fußplatzierung im Spiel dem Tempo und Gelände folgen müssen.

## Abschluss (0.18.5)

Vollständiger Testlauf am Stand 0.18.4: 34 Testdateien, rot waren zwei.
- `x-figur-f`: Mantel zu Pferd (bekannt, nach Auftrag außen vor).
- `x-umwelt`: Fehler aus W4. Wurde die Figur aus dem Sattel weit versetzt (Laden, „Zum Dorf“), zog der Stoff vom alten Ort
  herüber, und die Rechnung brach ab. Behoben (`gewebe.js`: Das Gewebe beginnt dann in Ruhe), eigene Prüfung in `x-figur-f`.

Werkstatt: Die Ansicht „Oberkörper“ zielt jetzt auf die Brust (vorher auf den Gürtel, der Kopf lag hinter der Leiste).

## Köpfe (0.19.0)

Spielfigur und nahe Bewohner haben Köpfe aus den freien Daten von MakeHuman (CC0 1.0, `quellen/nachweise/figuren.json`). Die
prozedurale Kopfform und der Umschalter in der Werkstatt sind entfernt.

- Werkzeug `werkzeuge/figuren/kopf-makehuman.mjs <Ordner makehuman/data>`: schneidet den Kopf aus, vereinfacht eine Hälfte
  (Quadriken; Augen, Mund und Nase bleiben fein) in vier Stufen, berechnet Verschattung und die Hülle für das Haar und schreibt
  `public/medien/modelle/kopf-makehuman.json` (130 kB).
- `src/figur/kopfnetz.js` liest, mischt und spiegelt die Daten; `src/figur/gesicht.js` setzt Augäpfel, Wimpern, Brauen, Bart,
  Farben, Lidschlag und Mimik. Die Schnittstelle von `baueKopf` ist gleich geblieben.
- Gesichtstypen und die sechs Regler des Baukastens wirken über Formziele der Daten (`form` in `src/daten/aussehen.js`); gespeicherte
  Figuren behalten ihre Werte, sehen aber neu aus. Frauen, Alte und Kinder haben eigene Formen.
- Der Bart wölbt und färbt die Haut und trägt einzelne Büschel; Hauben und Kopftücher richten sich nach dem Kopf darunter.

| Dreiecke des Kopfes je Stufe | vorher | jetzt |
| --- | --- | --- |
| hoch / mittel / niedrig / einfach | 3308 / 2548 / 1550 / 1132 | 3336 / 2516 / 1536 / 1150 |

Grenzen: Aus der Ferne zeigen die Bewohner weiter ihre schlichte Fernfassung. Der Regler Nasenlänge wirkt nur noch bis ±13 %
(vorher ±20 %), sonst hinge die Nasenspitze. Der Schulterkragen unter Helm und Haube ist unverändert.
