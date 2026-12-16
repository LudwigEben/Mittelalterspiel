# E6 Tiere

**Neu** (Erweiterung `tiere`: `src/erweiterungen/tiere.js`, Verhalten `src/tiere/verhalten.js`, Gestalten
`src/tiere/gestalt.js`, Vögel `src/tiere/voegel.js`, Arten und Orte `src/daten/tiere.js`, Stellschrauben
`src/config/tiere.js`)
- **Hoftiere:** Hühner mit Hahn am Stall (picken, stieben auseinander), Schafe und Rinder auf einer Weide mit
  Stangenzaun und Gatter am Nordwestrand des Dorfs, Schweine am Dunghaufen, ein Hofhund am Wohnhaus (liegt, kommt
  zur Figur, wedelt, begleitet sie ein Stück, bellt nachts Fremde an). Abends gehen die Stalltiere durch das Gatter
  zum Stalltor und verschwinden, morgens kommen sie heraus; Hühner suchen bei starkem Regen den Stall auf.
- **Wild:** ein Rothirsch mit Hirschkühen am Waldrand nördlich des Übungsplatzes (äsen, sichern, fliehen in den
  Wald, kehren zurück; wer schleicht, kommt etwa halb so nah heran; tags in der Deckung, in der Dämmerung im
  Freien), Feldhasen auf der Wiese (flüchten in Haken und Sätzen), ein Fuchs (tags im Bau, in der Dämmerung und
  nachts unterwegs), Erpel und Enten auf dem Teich (treiben, gründeln, weichen zum anderen Ufer, stehen auf dem Eis).
- **Vögel am Himmel** (ein Netz, Instanzen, Flügelschlag im Shader): Krähen, ein kreisender Bussard, Schwalben im
  Frühling und Sommer über dem Dorf, im Herbst alle ein bis zwei Minuten ein Starenschwarm; nachts fliegt nichts.
- **Fährten:** Spurensystem um die Arten „paarhufer“ und „pfote“ erweitert (eigener Ringpuffer mit 320 Abdrücken,
  nicht im Spielstand). In Schnee, Matsch und auf nassem Boden führt eine frische Fährte lückenlos zum Tier.
- **Laute** räumlich am Tier: Die Rufe aus E1 (Huhn, Schaf, Rind, Schwein) erklingen dort, wo ein Tier der Art
  steht; neu Hundegebell und Entenquaken. **Zuwendung:** Hund, Schafe und Rinder streicheln, dem Hund Brot und dem
  Pferd einen Apfel geben (das Pferd erholt sich; ein gefütterter Hund folgt länger und bellt nachts nicht mehr).
- Tiere bleiben auf begehbarem Gelände, meiden tiefes Wasser, Häuser und Hindernisse; gerechnet wird nur im
  Umkreis von 170 m um die Figur. Ihr Zustand wird nicht gespeichert.

**Grafikstufen:** Jede Art ist ein Netz aus eigener Geometrie mit Instanzen (Beine, Kopf, Schwanz drehen sich im
Shader um ihr Gelenk): ein Zeichenaufruf je Art. Ab „niedrig“ tragen Rind, Hirsch und Fuchs ein Modell mit Skelett
(höchstens 7 Tiere), „einfach“ zeigt nur die einfachen Formen. Je Stufe (einfach/niedrig/mittel/hoch) 15/19/27/32
Tiere und 3/28/53/88 Vögel; Sichtweite 80 bis 180 m.
**Externe Dateien** (Nachweise: `quellen/nachweise/tiere.json`, `klang.json`, `CREDITS.md`): Rothirsch und Rind von
Quaternius (CC0, über castle-engine; mit `werkzeuge/tiere/baue.py` auf vier Bewegungen gekürzt, Farben als
Eckenfarben, Rind rotbraun umgefärbt: 444 und 374 KB), Fuchs (Khronos-Beispielmodell: Modell CC0, Skelett und
Bewegungen CC BY 4.0, 163 KB), Gebell und Quaken aus dem Oculus Audio Pack (CC BY 4.0, 4 Dateien, 56 KB). Für
Schaf, Schwein, Hund, Huhn, Hase und Ente war kein passendes freies Modell erreichbar.
**Leistung** (`renderer.info`, ohne → mit Tieren am selben Standort): „einfach“ Hof 65 → 73 Zeichenaufrufe und
311 → 319 Tsd. Dreiecke, Weide 50 → 54, Waldrand 49 → 53. „hoch“ Hof 197 → 224 Aufrufe und 432 → 484 Tsd.
Dreiecke, Weide 172 → 194, Waldrand 134 → 157 (samt Schattendurchgängen; gemessen, bevor der Schattenwurf der
Modelle auf den Umkreis der Schattenkarte begrenzt wurde). Die Animation der Modelle ruht jenseits von 60 m.

**Abweichungen:** neue Hindernisse (Weidezaun, etwa 1 m hoch, nicht überspringbar; das Gatter steht offen). Die
Prüfung der Hoftier-Rufe in `tests/x-klang.mjs` erlaubt nun 60 statt 40 m Abstand zur Dorfmitte (Rufe am Tier).
Tiere haben keinen Körper für die Figur: Sie weichen aus, lassen sich aber durchschreiten.
**Historisches (ungeprüft, nicht nachgeschlagen):** alle Arten um 1200 heimisch bzw. als Haustier üblich; bewusst
ohne Fasan, Wildkaninchen und Truthuhn. Kleine dunkle Landschläge und das rotbraune Rind sind Annahmen.
**Weggelassen / bekannte Mängel:** kein Laut für Hirsch, Fuchs und Hase; Vögel fliegen ohne Hindernisprüfung
(Schwalben können ein Dach streifen); Enten fliegen nicht auf; das reiterlose Pferd stört die Tiere nicht; der
Fuchs beachtet die Hühner nicht; die einfachen Formen (Schwein, Hund, Schaf) wirken aus der Nähe schlicht; auf dem
Weg zum Stall prüfen die Tiere keine Hindernisse (fester Weg). Das Streicheln tritt hinter jedes andere Ziel zurück.
**Ungetestet:** Leistung und Aussehen auf dem iPad, der Höreindruck von Gebell und Quaken (nur Pegel angeglichen).
