# E9 Tätigkeiten

**Neu** (je Tätigkeit eine Erweiterung; Stellschrauben `src/config/taetigkeiten.js`, Inhalte `src/daten/taetigkeiten.js`)
- **Lagerfeuer** (`lagerfeuer.js`): Knopf „Feuer anlegen“ am Holzscheit im Inventar, nur im Freien auf trockenem,
  freiem, nicht zu steilem Boden. Hinknien, schichten, vier Schläge mit Feuerstahl und Feuerstein, anblasen; bis zum
  Funken abbrechbar. Drei Spielstunden je Scheit, höchstens neun; nachlegen am Feuer oder über das Inventar; wärmt,
  trocknet und knistert wie die Feuerstellen des Dorfs, Rauch im Wind, Fackel entzünden, Rast auf dem Stein daneben
  (Zeitraffer eine Stunde), niedergebrannt neu entfachen. Höchstens zwei, im Spielstand.
- **Pferd** (`pferdruf.js`, Verhalten in `src/pferd/pferdverhalten.js`): Pfiff (Knopf oben rechts, Taste P): Es kommt
  im Trab, wenn es in Hörweite (70 m) steht und der gerade Weg frei ist. Am Anbindebalken an- und losbinden
  (Standplatz, Strick, im Spielstand; Aufsitzen bindet los). Beim Füttern (E6) senkt es den Kopf zur Hand.
- **Angeln** (`angeln.js`): Angeln liegen am Dorfplatz und am Teichweg. Am Ufer „Angel auswerfen“, warten, beim Biss
  „Anschlagen“ (1,0 bis 1,7 s je Art). Teich: Rotauge, Flussbarsch, Schleie, Hecht, Aal; Bach: Bachforelle, Gründling,
  Döbel, Barsch, Aal. Dämmerung: schneller; Nacht: langsamer, fast nur Aal und Schleie; Regen: schneller. Der Fisch
  lässt sich an jedem Feuer braten, gebraten essen (E8), verschenken; Mechthild kauft rohen.
- **Mühlespiel** (`muehle.js`, Regeln und Gegner `src/spiele/muehle.js`): Spieltisch und Sitzklotz neben Berthold am
  Feuer. Brett zum Antippen (24 Flächen, je 50 Bildpunkte am iPad), um einen Pfennig oder ohne Einsatz; der Gegner
  übersieht etwa jeden vierten Zug; „Aufgeben“ jederzeit; Remis nach 50 Zügen ohne Mühle. Zähler im Spielstand.
- **Glocke** (`gelaeut.js`): Seil am Portal der Kapelle; zwölf Schläge der Glocke aus E1, Aufhören jederzeit; die
  Bewohner im Umkreis von 60 m wenden den Kopf zur Kapelle.

**Eingriffe in den Bestand**: `dorf.js` (Feuer mit `fremd` halten Licht und Flackern auch fern des Dorfs in Gang,
`kraft` dämpft das Licht; Formen für Angel und Fisch), `pferdverhalten.js` (`rufe`, `binde`, `fuettere`),
`oberflaeche.js`, `gegenstaende.js` (`nutzen`: Knopf im Inventar; drei Gegenstände), `daten/dorf.js` (zwei Angeln),
`config/auftraege.js` (Bratfisch sättigt). Neue Ereignisse: `notizen/erweiterungen.md`. **Externe Dateien**,
npm-Pakete, angepasste vorhandene Prüfungen: keine. Geräusche prozedural (`src/ton/kurzton.js`).

**Leistung** (Dorfplatz, „einfach“, `renderer.info`): 104 → 108 Zeichenaufrufe (Spieltisch 1, Glockenseil 3), + 600
Dreiecke. Je Lagerfeuer 3 Aufrufe, dazu einer für den Rauch (zwei Feuer: + 7 Aufrufe, + 2500 Dreiecke); Angel (bis 5)
und Strick (2) nur während der Tätigkeit. Das Lagerfeuer hat kein eigenes Licht: Es bekommt eines aus dem Vorrat
des Dorfs, wenn es der Kamera am nächsten ist (auf „einfach“ gibt es eines); Rauch so wenig wie dort.

**Historisches** (Websuche am 17.12.2026; gelesen sind nur die Suchergebnisse, nicht die Aufsätze selbst)
- Feuerstahl, Feuerstein, Zunder: laut journals.ub.uni-heidelberg.de/index.php/air/article/view/113047 im ganzen
  Mittelalter belegt. Status: gesichert. Dass ein Knappe beides bei sich trägt, ist eine Annahme.
- Mühlespiel: im „Libro de los juegos“ Alfons’ X. (um 1283; en.wikipedia.com/wiki/Book_of_Games); Brett des 11.
  Jahrhunderts aus Staraja Russa (livescience.com), des 13. aus Wharram Percy (english-heritage.org.uk). Status: im
  Hochmittelalter gesichert, in einem Dorf im Reich Rekonstruktion; die Regeln sind die heutigen: ungeprüft.
- Fische: Hecht, Barsch, Karpfen, Wels in frühmittelalterlichen Fischknochen aus Mikulčice (mikulcice.arub.cz,
  SBM5_09_Zawada.pdf). Status: Hecht und Barsch gesichert, übrige Arten heimisch, für Ort und Zeit ungeprüft; der
  Karpfen fehlt, weil seine Verbreitung um 1200 offen blieb. Angelhaken sind seit der Steinzeit belegt
  (Suchergebnis); Rute, Schnur, Schwimmer: ungeprüft. Glockenseil außen am Giebel: erfunden.

**Weggelassen und Mängel**: Köder; Fischarten als eigene Gegenstände (im Inventar nur „Fisch“); das Pferd kommt nur
auf geradem Weg; angebunden säuft es nicht an der Tränke (Auftrag aus E8); Kodex-Einträge macht E7; Berthold
wendet nur den Oberkörper zum Brett; der Rauch nutzt wie im Dorf Alpha-Blending.
**Ungetestet**: iPad selbst (Brett im Hochformat, Bissfenster mit dem Finger), Ton (nur gezählt), Feuer bei Regen und
Schnee im Bild, Stufen „niedrig“ und „mittel“. Geprüft: `tests/x-taetigkeiten.mjs` (47), stufe1b, stufe4a,
x-auftraege, x-tiere, x-klang (grün); in stufe1c scheitert „Das Pferd hat Steigbügel“ (zählt Sattelteile; seit E10
ist der Sattel ein Netz; von E9 nicht berührt, nicht angepasst). Aufnahmen auf „einfach“ und „hoch“.
