# E5 Dorf-Optik (in Arbeit)

**Fertig**
- Oberflächen: Alle Bauteile des Dorfs tragen Texturkoordinaten und die Lage in einer Feldtextur mit zwölf Lagen
  (`src/dorf/flaechen.js`, `src/daten/dorfflaechen.js`, Erweiterung `dorfoptik`, `src/config/dorfoptik.js`); das Dorf
  bleibt ein Netz mit einem Material. Texturen selbst gezeichnet (`werkzeuge/dorf/baue.py`).
- Dächer mit Dicke, Überstand und Firstlage; Rauchloch statt Schornstein; Türgewände, Fenstergewände, Rähm.
- Schnee auf Dächern, nasse Wände und Dächer (gemeinsame Werte aus `natur.js`), dunkler Wandfuß.
- Kapelle als Saalkirche mit Apsis, Rundbogenfenstern, Portal und Glockenträger; Schmiede mit Esse und Blasebalg.

**Als Nächstes**: Hof und Flur (Garten, Heu, Dung, Bienenkörbe, Backofen, Karren, Äcker im Jahreslauf),
Innenräume, nächtlicher Schein; danach Notiz, Plan und `EXPERIMENT.md`.
