# E3 Wald und Wiese (in Arbeit)

## Fertig

- **Baumarten** (`src/daten/baeume.js`): Eiche, Rotbuche, Birke, Schwarzerle, Fichte, Waldkiefer, dazu die Dorflinde
  (`DORF.baeume`). Standort nach Lage (`sorteFuer` in `src/welt/vegetation.js`): am Wasser Erlen, einzeln und am
  Waldrand Eichen und Birken, im Inneren Buchen- und Eichenbestände, Nadelbäume als Fichten, auf den Höhen Kiefern.
  Lage, Größe und Kollision der bisherigen Bäume sind unverändert; neu ist nur der Stamm der Linde.
- **Nahe Bäume** (`src/welt/baeume.js`, Erweiterung `src/erweiterungen/wald.js`): je Art Stamm und Äste mit Rinde
  und eine Krone aus Laubkarten (Alpha-Test), als Instanzen im Umkreis der Kamera (`CONFIG.wald.nah`: niedrig 26 m,
  mittel 42 m, hoch 68 m). Die einfachen Formen blenden sich dort aus und bleiben die Fassung für „einfach“.
- Texturen: `werkzeuge/wald/baue.py` (Rinde, Laubbüschel, kahles Gezweig aus dem Stunt-Rally-Satz, CC BY 4.0;
  Birkenrinde, Fichtenast und Kiefernzweig gezeichnet), Nachweise in `quellen/nachweise/wald.json`.

## Als Nächstes

Fernstufe (Bildtafeln je Art, Code liegt in `src/welt/baeume.js` bereit, über `CONFIG.wald.tafel` noch abgeschaltet),
Jahreszeiten und Schnee prüfen, Unterwuchs und Wiesenblumen, Aufnahmen, Zahlen vorher/nachher.
