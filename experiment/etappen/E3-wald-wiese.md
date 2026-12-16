# E3 Wald und Wiese

**Neu**
- Baumarten (`src/daten/baeume.js`): Eiche, Rotbuche, Birke (weiße Rinde), Schwarzerle, Fichte, Waldkiefer und eine
  Dorflinde (`DORF.baeume`). Standort nach Lage (`sorteFuer` in `src/welt/vegetation.js`): am Wasser Erlen, einzeln
  und am Waldrand Eichen und Birken, im Inneren Buchen- und Eichenbestände, Nadelbäume als Fichten, auf den Höhen
  Kiefern. Lage, Größe und Kollision der bisherigen 5585 Bäume sind unverändert; neu ist der Stamm der Linde.
- Nahe Bäume (`src/welt/baeume.js`, Erweiterung `wald`, `src/config/wald.js`): je Art Stamm und Äste mit Rinde und
  eine Krone aus Laubkarten mit Alpha-Test (188 bis 340 Dreiecke je Baum), als Instanzen im Umkreis der Kamera
  (niedrig 26 m, mittel 42 m, hoch 68 m; je Art zwei Zeichenaufrufe); die Krone wirkt im Licht wie ein Körper.
- Jahreszeiten über `natur.js`: frisches Hellgrün nach dem Austrieb, Herbstfarben je Art und je Baum zu eigener Zeit,
  Laubfall Karte für Karte, im Winter kahles Gezweig ohne Laubschatten, Schnee auf Kronen und Ästen; Wind wiegt Kronen.
- Fernstufe: Jede Art wird nach dem Laden einmal belaubt und kahl als Bild gezeichnet (zwei Bilder 1024 × 512, auf
  „niedrig“ 512 × 256); jenseits des Umkreises steht je Baum eine Tafel aus zwei Dreiecken, die sich zur Kamera
  dreht, je Kachel ein Zeichenaufruf. Herbst, Laubfall, Schnee und Wind gelten auch dort.
- Unterwuchs (Erweiterung `unterwuchs`, `src/daten/pflanzen.js`): 828 Büsche (Hasel, Holunder) vor allem am Waldrand;
  Krautschicht als mitwanderndes Feld (niedrig 180, mittel 460, hoch 950 Pflanzen): im Wald Farn, im Frühling Teppiche
  von Buschwindröschen, im Herbst Pilze; auf der Wiese Wiesenblumen, Löwenzahn, Ziest, Grasbüschel. Je ein
  Zeichenaufruf für Büsche und Kraut. Das Grasfeld steht in Horsten und wechselt fleckig den Farbton.
  „einfach“ behält die bisherigen Baumformen, ohne Texturen und ohne Unterwuchs (Zahlen wie zuvor).

**Externe Dateien** (`public/medien/texturen/`, 8 Dateien, 1,8 MB; geladen 0,5 MB auf „niedrig“, sonst 1,3 MB):
Rinde und Laub von Eiche, Buche, Ulme (LordSamueliSolo / LadyLionStudios, CC BY 4.0), Büsche und Kräuter (yughues,
CC0; Farn CC BY 3.0), Löwenzahn (Poly Haven, CC0), alle aus Stunt Rally 3, Commit `667daf3` (Lizenztexte gelesen,
zwei Dateien per Git-Hash verglichen). Selbst gezeichnet: Birkenrinde, Fichtenast, Kiefernzweig, Wiesenblumen,
Buschwindröschen, Pilze, Grasbüschel. Werkzeug `werkzeuge/wald/baue.py`, Nachweise `quellen/nachweise/wald.json`.
Nicht verwendet: die Kiefer des Satzes (ohne Lizenzangabe) und `grassForest` (Herkunft unklar).

**Leistung** (Zeichenaufrufe / Dreiecke, vorher → nachher)
- Nur der Wald, Waldpfad, „mittel“: 91 / 214 674 → 58 / 20 908 (54 Bäume nah, 3714 Tafeln), Unterwuchs 2 / 2100.
- Ganzes Bild „mittel“: Wald 64 / 414 538 → 61 / 337 060; Waldrand 69 / 419 869 → 63 / 335 140; Fernblick
  160 / 382 725 → 160 / 346 276; Dorf 222 / 379 769 → 216 / 335 792. „hoch“: Waldrand 108 / 493 746 → 94 / 415 048.
  „einfach“: Waldrand 51 / 312 873, Wald 48 / 307 788, beides unverändert.
- Texturen auf der Grafikkarte: 11 → 17 („mittel“), rechnerisch rund 21 MB mehr (auf „niedrig“ ein Viertel).

**Abweichungen und Grenzen**
- Büsche, Farn und Blumen haben keine Kollision. Am Bach wurden keine Erlen hinzugepflanzt (die Tests schwimmen dort
  an festen Stellen durch); Erlen sind die vorhandenen Bäume bis 16 m vom Ufer. Die Weide entfällt.
- Der Wechsel von der Tafel zum ausgearbeiteten Baum geschieht ohne Überblendung (am Rand des Umkreises sichtbar).
- Alle Arten sind heimisch; die Fototexturen sind nur angenähert zugeordnet (Ulmenlaub für Birke und Linde,
  Buchenlaub für die Erle): botanisch ungeprüft.

**Ungetestet**: Leistung und Aussehen auf dem iPad (viele Karten mit Alpha-Test hintereinander kosten Füllrate; WebP
mit Alpha braucht iOS 14 oder neuer); die Bewegung im Wind nur als Standbild. Geprüft: `tests/x-wald.mjs` (20
Prüfungen), x-grundlage, x-gelaende, stufe1, stufe2, stufe4a; Aufnahmen aller Jahreszeiten auf drei Stufen.
