# E2 Gelände und Licht

Ziel: Der Boden sieht nach Wiese, Waldboden, Weg, Fels, Sand und Schnee aus, und das Licht wirkt stimmig. Heute ist
das Gelände ein Netz mit Vertexfarben (`src/welt/gelaende.js`, Untergrundarten aus `gelaende.untergrund`), beleuchtet
mit einfachem Licht; Jahreszeit, Nässe und Schnee kommen über die gemeinsame Shader-Einhängung `src/umwelt/natur.js`.

## Umfang

1. **Bodentexturen** (CC0, Stunt-Rally-Satz laut `experiment/notizen/quellen.md`; Proben liegen evtl. noch unter
   `/tmp/claude-0/s/338938882480/scratchpad/exp/proben/bild/sr3_terrain/`): Wiese, Wiese mit Kräutern, Waldboden mit
   Laub, Erdweg, Matsch, Fels/Geröll, Sand/Kies, Schnee, festgetretener Hof. Auf 1024 und 512 Bildpunkte bringen
   (JPG, gute Kompression), Normalen nur dort, wo sie sichtbar etwas bringen.
2. **Mischung im Shader:** nach Untergrundart (vorhandene Daten), Hangneigung (Fels an Steilhängen) und Rauschen,
   mit weichen Übergängen und ohne sichtbare Kachelung (zweite Skala oder gedrehte Zweitabfrage, großflächige
   Farbabweichung). Wege mit Fahrspur-Anmutung, Ufer dunkel und feucht. Die Texturabrufe je Bildpunkt begrenzen
   (Richtwert: mittel höchstens 6, niedrig höchstens 4).
3. **Jahreszeit und Wetter** bleiben wirksam (die Werte aus `natur.js`): Wiese frisch/satt/fahl, Herbstlaub auf dem
   Waldboden, Nässe dunkelt ab und glänzt leicht, Pfützen in Senken der Wege bei Regen, Schnee deckt nach Schneedecke
   zu (auf Steilhängen weniger), Matsch auf Wegen.
4. **Licht:** Tonwertabstimmung (z. B. ACES oder AgX mit Belichtung nach Tageszeit) so, dass Himmel, Gelände und
   Figuren zusammenpassen und die Nacht deutlich dunkel bleibt (die Nachthelligkeit ist einstellbar und wird
   getestet); weiche Schattenkanten; Himmelslicht (Halbkugel) passend zur Himmelsfarbe; warmes Licht am Abend.
   Schatten nur alle `schattenTakt` Bilder neu berechnen.
5. **Ferne:** Dunst/Luftperspektive stimmig zum Wetter; kein harter Abriss an der Sichtweite.

## Vorgaben

- „einfach“: wie bisher Vertexfarben ohne Texturen; „niedrig“: Texturen mit 512 Bildpunkten ohne Normalen.
- Die Untergrundlogik für die Bewegung (`gelaende.untergrund`, Widerstände, Spuren) bleibt unverändert.
- Fußspuren, Wasserringe und der Schnee auf Bäumen müssen zum neuen Boden passen.

## Abnahme

`tests/x-gelaende.mjs`: Texturen geladen, Material je Stufe (einfach ohne Texturen), Stufenwechsel zur Laufzeit,
Schnee und Nässe verändern die Shader-Werte, keine Konsolenfehler. Aufnahmen: Startplatz, Wald, Weg, Teichufer, Hang,
Dorf; je Tag, Abend, Nacht, Regen, Schnee; je „einfach“ und „hoch“. Etappennotiz mit Zeichenaufrufen, Dreiecken,
Texturzahl und Texturspeicher vorher und nachher.
