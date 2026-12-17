# M4 Licht, Wasser und weiche Übergänge

**Gebaut** (Version 0.8.0)
- **Licht der Feuer** (`dorf/dorf.js`): Die Lichter wurden alle 0,6 s hart den nächsten Feuern zugeteilt und gingen
  am Rand des Dorfs (110 m) auf einen Schlag aus. Jetzt blendet ein Licht, das zu einem anderen Feuer wechselt, dort in
  0,9 s aus und am neuen Feuer ein (beide zugleich, ohne Dunkelpause); ein Feuer, das Licht hat, behält es, bis ein
  anderes deutlich näher ist. Mit dem Abstand zur Figur wird das Licht weich schwächer (voll bis 30 m, aus bei 75 m).
  Reichweite 22 statt 13 m mit weicherem Abfall: Die Hauswände rings um einen Platz bekommen Feuerschein. Ein Herdfeuer
  leuchtet nur, solange die Figur im selben Haus ist (die Lichter werfen keine Schatten und schienen sonst durch die
  Wände nach draußen). Die Zahl der Lichter je Grafikstufe (1, 2, 3) ist unverändert.
- **Lichthof** (`erweiterungen/feuerschein.js`): Um jede Flamme (Dorf, Herd, Lagerfeuer) liegt ein weicher Hof; aus
  der Ferne bleibt er ein heller Punkt mit Mindestgröße (nachts kräftig, am Tag kaum). Die Flammen verblassen nachts
  nicht mehr im Dunst. Ein Zeichenaufruf für alle Feuer; Wände und Gelände verdecken ihn.
- **Bachbett** (`welt/boden.js`, `welt/gelaende.js`): Unter Wasser liegt Kies mit Geröll und Sandbänken (gerundete
  Steine je Zelle, jeder mit eigenem Ton, in der Ferne weich zum Mittelton) statt Erde und Weg. Die Wege enden am
  Wasser (sie lagen bisher unter dem Bachwasser weiter). Das Bachwasser ist im Flachen klarer (Kies sichtbar), der
  Teich bleibt trüb. Die Furten bleiben begehbar und erkennbar: Weg bis ans Ufer auf beiden Seiten, flacher heller
  Grund, Schaumstreifen.
- **Bäume ohne Umspringen** (`welt/baeume.js`, `erweiterungen/wald.js`): Ausgearbeiteter Baum und Bildtafel gehen über
  einen breiten Abstand ineinander über (sie teilen sich die Bildpunkte nach einem festen Muster, nie beide, nie
  keiner), statt hart umzuschalten. Später: voll ausgearbeitet bis 42 m, Übergang bis 60 m auf „mittel“ (vorher hart
  bei 42 m); „niedrig“ 27–38 m, „hoch“ 64–92 m. Die Auswahl der nahen Bäume reicht über den Übergang hinaus, das
  Nachführen ist unsichtbar. Die Tafeln sind heller gezeichnet und bekommen mehr Himmelslicht (gemessen: im Mittel
  etwa ±7 % Helligkeit gegenüber den nahen Bäumen derselben Stelle; vorher 10–20 % dunkler).
- **Gras und Kraut** (`welt/vegetation.js`, `erweiterungen/unterwuchs.js`): Statt alle Büschel in einem Ring zugleich
  aus dem Boden wachsen zu lassen, hat jedes seine eigene Grenze: Die Wiese wird zur Ferne allmählich lichter (dicht
  bis gut 20 m, licht bis 45 m auf „mittel“). Das Grasfeld ist größer (104 statt 64 m) mit gleicher Dichte in der Nähe
  (12 000 statt 4500 Büschel); ebenso Blumen und Kraut (88 statt 46 m) und die Büsche am Rand ihres Umkreises.
- **Uferlinie** (`welt/gelaende.js`, `welt/wasser.js`, `welt/boden.js`): Die Wassertiefe wird zwischen den Rasterpunkten
  (2 m) gekrümmt statt geradlinig ergänzt: Jeder Punkt trägt das Gefälle der Tiefe vor der Teilung in Dreiecke, der
  Shader nimmt das Mittel aus geradliniger Ergänzung und den Tangentenebenen der drei Ecken (für gekrümmte Böschungen
  genau). Wasserkante, Schaumsaum, Kiesgrund und nasser Uferstreifen verlaufen dadurch rund: gemessen im Mittel 0,9 cm
  von der glatten Uferform entfernt statt 14,5 cm, ohne die Knicke an den Dreieckskanten. Die Kante liegt knapp
  innerhalb der Schnittlinie mit dem Gelände und läuft etwas weicher aus.
- **Ackerrand** (`erweiterungen/dorfflur.js`): Die Streifen liegen am Rand 1,5 cm über dem Gelände statt knapp darunter
  (der Rand schnitt das Geländenetz und lief gezackt) und sind längs fein geteilt; zum Rand hin liegt offene Erde statt
  der Frucht bis an die Kante.

**Zweck im Spiel**
- Feuerlicht: Nachts führt der Feuerschein durchs Dorf, ohne dass Lichter an- und ausspringen.
- Lichthof: Ein Feuer in der Nacht ist von Weitem ein Ziel (Lager, Dorf, Gehöft).
- Bachbett: Wasser wirkt wie Wasser; wo es flach ist (Furt), sieht man es am Grund.
- Übergänge: Beim Gehen und Reiten springt nichts mehr ins Bild; die Welt wirkt ruhiger.
- Ufer und Acker: Kanten sehen gewachsen bzw. gepflügt aus, nicht wie Dreiecke.

**Entscheidungen** (änderbar)
- Licht: Überblendung 0,9 s, Auswahl alle 0,3 s, ein Feuer mit Licht zählt gut ein Fünftel näher, volles Licht bis 30 m, aus bei
  75 m, Reichweite 22 m (`CONFIG.dorf.feuerLicht`, `CONFIG.dorf.feuer`).
- Herdfeuer leuchten nur für die Figur im selben Haus (sonst Licht durch Wände); durch offene Türen sieht man von außen
  die Flamme und ihren Hof, aber keinen Lichtschein im Raum.
- Lichthof: Halbmesser 0,9 m, in der Ferne mindestens 0,008 rad, Stärke nachts 0,85, am Tag 0,12 (`src/config/feuerschein.js`).
- Bäume: Übergang über 30 % des Abstands mit einem festen Bildpunktmuster (auf dem iPad sehr fein; aus der Nähe und in
  Bewegung kann es leicht flimmern). Alternative wäre ein weiches Ausblenden mit Transparenz, das aber Sortierfehler
  und mehr Rechenarbeit kostet.
- Gras und Kraut: Kachel je Grafikstufe (`CONFIG.graswelt.kachel`, `unterwuchs.feldKachel`), Ausdünnen zwischen 40 und
  97 % des Halbmessers (`graswelt.blende`, `unterwuchs.feldBlende`, `buschBlende`). Mehr Büschel: auf „mittel“ 12 000.
- Bachwasser klarer als Teichwasser (`gewaesser.bachDichte` 0,9 statt 1,5).

**Historisches**: keine neuen Angaben (Kies, Furt und Ackerrand sind Gestaltung).

**Tests**: neue Datei `tests/x-uebergaenge.mjs` (16 Prüfungen): Licht am Feuer und Reichweite, weiches Schwächerwerden
beim Weggehen (Sprung je Bild), Wechsel zwischen zwei Feuern auf „niedrig“ (Sprung je Bild, keine Dunkelpause), Herdfeuer
nur im Haus, Lichthof aus 140 m (mit und ohne Hof gemessen) und am Tag schwach, kein Weg unter Wasser, Furt begehbar,
Farbe des Bachbetts gegen den Weg, Übergang der Bäume (Abstände, Auswahl), Fahrt auf einen Waldrand und über eine Wiese
(Unterschied von Bild zu Bild ohne Ausreißer), Ausdünnen von Gras und Kraut, Uferlinie gegen die glatte Uferform
(Abstand und Knicke), Ackerrand über dem Gelände, keine Konsolenfehler. Angepasst, weil sich das Verhalten bewusst
geändert hat: `x-wald` (der Abstand der nahen Bäume ist jetzt das Ende des Übergangs; die einfachen Formen enden in
seiner Mitte), `stufe1` (Zahl der Grasbüschel aus der Konfiguration), `x-wasser` (die Prüfung „zwei Wasserflächen“
zählt jetzt die Dreiecke der Wassernetze selbst; der Unterschied des ganzen Bilds zwischen „einfach“ und „mittel“
enthält seit M4 auch das dichtere Gras und die weiteren nahen Bäume). Vollständiger Testlauf (`npm test`, 25 Läufe):
949 von 950 Einzelprüfungen bestanden; gescheitert ist nur diese Prüfung in `x-wasser`. Nach ihrer Korrektur
`x-wasser` erneut: 22 von 22 bestanden.

**Ungeprüft**: alles auf dem iPad, vor allem die Bildrate mit den weiteren nahen Bäumen (auf „mittel“ etwa 2,5-mal so
viele) und dem größeren Grasfeld; ob das Überblendungsmuster der Bäume auf dem iPad auffällt.

**Grenzen**: Die Feuerlichter werfen keine Schatten (deshalb kein Herdlicht nach draußen). Der Lichthof ist ein
gemaltes Leuchten, kein Licht. Der Kies liegt nur auf dem Grund der Gewässer, nicht an Land. Die Uferlinie folgt der
Form des Geländes; sie ist rund, aber nicht genauer als das Gelände selbst.
