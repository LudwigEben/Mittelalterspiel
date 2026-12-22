# Figurenwerkstatt: Stand

Auftrag: eigene Prüfseite für die Spielfigur, danach Arbeit an der Figur in fünf Schritten (W1 Prüfseite, W2 Bedienung,
W3 Körperbewegung, W4 Stoff, W5 Gesicht, Haare, Hände). Zweig `experiment`. Der Mega-Auftrag (Stadt, S3, S4) ruht.
Ausgebaut wird nur die Grafikstufe „hoch“; die niedrigeren bleiben bestehen und werden nur repariert.

| Schritt | Inhalt | Stand |
| --- | --- | --- |
| W1 | Prüfseite | fertig (0.18.0) |
| W2 | Bedienung | offen |
| W3 | Körperbewegung | offen |
| W4 | Stoff | offen |
| W5 | Gesicht, Haare, Hände | offen |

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
