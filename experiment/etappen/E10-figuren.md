# E10 Figuren (in Arbeit)

Stand: Schritt 1 (Spielfigur) liegt vor; Pferd, Dorfbewohner, Mantel in Bewegung folgen.

- **Bausteine** `src/figur/gestalt.js`: Röhren aus Ringen (`rohr`), verformte Grundkörper (`forme`), Zusammenfassen je
  Gelenk (`fuege`), Farben innerhalb eines Netzes als Eckfarben im Verhältnis zur Materialfarbe (`faerbe`),
  Stoffkacheln (Wolle, Leinen, Leder, Kettengeflecht, Steppung, Haar, Fell; prozedural, 64 Bildpunkte).
- **Spielfigur** `src/figur/figur.js`: Kopf mit Gesicht (Nase, Ohren, Augen, Lider, Brauen, Mund), Hals, Hände, Schuhe,
  runde Gelenke, Haar und Bart mit Volumen, Kotte mit Saum, Falten, Gürtel mit Schnalle; Überrock, Waffenrock, Mantel,
  Kapuze, Kettenhaube, Nasalhelm, Waffen je ein Netz. Gelenke, Maße und Teilenamen unverändert (zusammengefasste Teile
  bleiben als leere, benannte Knoten).
- Erweiterung `figuren`: schaltet die Stoffkacheln auf „einfach“ ab.
- Werkzeug `werkzeuge/figuren/nah.mjs`: Nahaufnahmen mit eigener Kamera, zählt Netze und Dreiecke je Figur.

Zeichenaufrufe der Figur (Netze, mit Fackel): Knappe 31 → 17, Reisender 36 → 20, Ritter 46 → 20.

Als Nächstes: Pferd (`src/pferd/pferdmodell.js`), Dorfbewohner (`src/dorf/bewohner.js`) samt Kindern, Mantel in
Bewegung, Test `tests/x-figuren.mjs`, Plan und EXPERIMENT.md.
