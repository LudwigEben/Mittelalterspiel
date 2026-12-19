# E10 Figuren: Spielfigur, Pferd, Dorfbewohner

Ziel: Die Figuren, die man ständig sieht, wirken nicht mehr wie Platzhalter. Die prozedurale Bewegung (Beine mit
inverser Kinematik in `src/figur/beine.js`, Gangarten des Pferdes in `src/pferd/pferdanimation.js`, Abläufe der
Interaktion) bleibt unverändert; verbessert wird die Gestalt.

## Umfang

1. **Spielfigur** (`src/figur/figur.js`, Baukasten in `src/oberflaeche/baukasten.js`): rundere Glieder mit weichen
   Übergängen an Schulter, Ellbogen, Hüfte und Knie (glatte Schattierung, mehr Segmente), Hände und Füße mit Form,
   Hals, Kopf mit Nase, Ohren, Augenbrauen und Mund in den vorhandenen Gesichtsvarianten, Haar und Bart mit Volumen;
   Kleidung mit Stoffdicke, Saum, Falten am Rock, Gürtel mit Schnalle, Wendeschuhe; Stoffstruktur (Leinen, Wolle,
   Leder, Kettengeflecht) als feine Textur oder Normalen-Muster, prozedural oder aus freier Quelle; Mantel und
   Kapuze fallen natürlicher und bewegen sich leicht im Wind und im Lauf. Alle Wahlmöglichkeiten des Baukastens
   bleiben, alle Teilenamen (`figur.teile()`) ebenso (die Tests der Stufe 3 hängen daran).
2. **Pferd** (`src/pferd/pferdmodell.js`): Rumpf, Hals und Kopf mit glatter, muskulöser Form, Beine mit Gelenken und
   Hufen, Mähne und Schweif aus Strähnen, die sich im Wind und im Galopp bewegen; Sattel der Zeit mit hohem Vorder-
   und Hinterzwiesel, Satteldecke, Gurt, Steigbügel, Zaumzeug mit Gebiss, Zügel (Lage der Anschlagpunkte für
   Reiter und Zügel unverändert). Fellfarben wie bisher wählbar.
3. **Dorfbewohner** (`src/dorf/bewohner.js`): Gestalt nach demselben Muster wie die Spielfigur (vereinfacht),
   Kleidung der Zeit in gedeckten Naturfarben: Männer in knielanger Kotte mit Beinlingen, teils Bundhaube oder
   Strohhut; Frauen im knöchellangen Kleid mit Kopftuch bzw. Gebende; der Schmied mit Lederschurz. Datierung der
   Kopfbedeckungen kurz prüfen. Zwei oder drei Kinder, die am Tag im Dorf spielen und laufen. Sitzende Frauen
   ermöglichen (Rock, der sich beim Sitzen legt).
4. Schatten und Licht der Figuren passend zur neuen Beleuchtung aus E2.

## Vorgaben

- Die Maße der Figur (`figur.masse`), die Gelenkpunkte und die Schnittstellen zu Beinen, Armen, Fackel, Reiten und
  Interaktion bleiben; alle Tests der Stufen 1 bis 4a müssen bestehen.
- Zeichenaufrufe je Figur nicht erhöhen (Teile zusammenfassen); „einfach“: die heutige einfache Gestalt genügt.
- Ego-Sicht: eigene Arme und Hände sehen weiterhin richtig aus.

## Abnahme

`tests/x-figuren.mjs`: Baukasten mit allen Varianten ohne Fehler, Teilenamen unverändert, Zeichenaufrufe im Rahmen,
Bewohnerzahl und -arten, keine Konsolenfehler. Aufnahmen: Figur von vorn, hinten, Seite in drei Kleidungen, im
Sprint und im Sattel; Pferd in Schritt und Galopp; Dorfbewohner nah; Baukasten-Vorschau; „einfach“ und „hoch“.
