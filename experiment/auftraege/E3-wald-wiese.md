# E3 Wald und Wiese

Ziel: Bäume, Büsche und Bodenpflanzen sehen nach mitteleuropäischem Mischwald und Wiesenland aus. Heute sind Bäume
einfache Formen aus wenigen Flächen (`src/welt/vegetation.js`), Gras ein mitwanderndes Feld aus Halmen.

## Umfang

1. **Baumarten** der Zeit und Gegend: Eiche, Rotbuche, Birke (weiße Rinde), Fichte oder Kiefer, am Wasser Erle oder
   Weide; im Dorf eine Linde. Stamm und Äste als eigene Geometrie mit Rindentextur, Krone aus Laubkarten oder
   dichten Laubballen mit Blatt-Textur (Alpha-Test, kein Alpha-Blending), je Art unterscheidbar in Wuchs und Farbe.
   Texturen: Buche, Eiche, Ulme (CC BY 4.0) und Kiefer aus dem Stunt-Rally-Satz laut `quellen.md` (Lizenz je Datei
   lesen und nachweisen); was fehlt, prozedural erzeugen.
2. **Jahreszeiten** über die vorhandenen Werte (`natur.js`): Austrieb, Sommergrün, Herbstfarben je Art verschieden,
   Laubfall, kahle Äste im Winter (Nadelbäume bleiben grün), Schnee auf Kronen; Wind bewegt Kronen und Äste.
3. **Fernstufe:** ab einer Entfernung einfache Fassung oder Bildtafel (Impostor), damit der Wald weit sichtbar
   bleibt, ohne die Dreieckszahl zu sprengen; Instanzen; Sichtweite nach Grafikstufe.
4. **Unterwuchs:** Büsche (Hasel, Holunder), Farn im Wald, Gras- und Blumenbüschel auf Wiesen nach Jahreszeit
   (Frühling: Buschwindröschen im Buchenwald; Sommer: Wiesenblumen), Pilze im Herbst, Schilf am Ufer kommt in E4.
   Dichte nach `vegetation`-Stufe; das vorhandene Grasfeld verschönern statt ersetzen.
5. Die Kollision der Stämme (Figur und Pferd weichen aus bzw. werden geblockt) bleibt, ebenso die baumfreien
   Streifen an Wegen und die Lichtungen.

## Vorgaben

- Keine Arten, die es um 1200 dort nicht gab (z. B. Rosskastanie, Robinie, Douglasie, Lärche im Tiefland).
- „einfach“: die heutigen einfachen Formen (oder schlichter), ohne Texturen.
- Dreieckszahl und Zeichenaufrufe im Wald dürfen auf „mittel“ gegenüber heute höchstens um etwa die Hälfte steigen.

## Abnahme

`tests/x-wald.mjs`: Arten vorhanden und nach Standort verteilt, Jahreszeiten ändern Laub und Farbe, Fernstufe greift,
Kollision unverändert, Stufenwechsel, keine Konsolenfehler. Aufnahmen: Waldrand, im Wald, Wiese, Dorflinde; alle
vier Jahreszeiten; „einfach“ und „hoch“. Etappennotiz mit Zahlen vorher/nachher.
