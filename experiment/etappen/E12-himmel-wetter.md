# E12 Himmel und Wetter: Feinheiten

**Neu** (Erweiterung `src/erweiterungen/feinheiten.js`: Bedingungen; Stellschrauben und Schalter je Grafikstufe in
`src/config/feinheiten.js` unter `feinheiten.an`; gezeichnet in `src/umwelt/himmel.js` und `_feinteilchen.js`)
- **Talnebel:** am kühlen, feuchten, windstillen Morgen; die Dichte fällt mit der Höhe ab, er liegt in Senken und
  über dem Teich und löst sich mit steigender Sonne auf (Nebel-Einhängung aller Materialien, kein Zusatzdurchlauf).
- **Licht:** Überstrahlen der Sonnenscheibe, Abendrot auf den Wolkenunterseiten, Mondmeere und Mondhof nach der
  Phase (Mondphasen im Lauf der Spieltage und Mondlicht nach der Phase gab es schon), Regenbogen der
  Sonne gegenüber nach einem Schauer bei tiefer Sonne. Der Blitz hellt Landschaft, Dunst und Regenschleier auf.
- **Schwebeteilchen** (alle Arten in einem Punktenetz, ein Zeichenaufruf; Bewegung in der Grafikkarte):
  Aufschlagspritzer des Regens am Boden (nicht auf Wasser, nicht im Haus), Atemwolken von Figur und Pferd unter
  6 °C (im Lauf schneller, in der Ego-Sicht vor der Kamera), fallendes Laub im Herbst von den Kronen naher
  Laubbäume (im Wind mehr), Glühwürmchen in warmen, trockenen, windarmen Nächten von Spätfrühling bis Frühsommer an
  Bäumen über Gras und Waldboden (ohne Lichtquelle), Mückenschwärme und Blütenstaub über Sommerwiesen, Staub unter
  eiligen Schritten und Hufen auf trockenem Weg und bei starkem Wind von selbst.
- **Böen:** Bei Wind laufen Wellen durchs Gras, die Halme legen sich um und scheinen hell auf (`uBoe` in
  `src/umwelt/natur.js`).
- **Grafikstufen:** „einfach“: nichts davon, nur der Mond mit Phasen; „niedrig“: ohne Spritzer, Mücken,
  Blütenstaub und Böen, weniger Teilchen; „mittel“ und „hoch“: alles. Der Wechsel zur Laufzeit ist geprüft.

**Eingriffe in den Bestand:** `himmel.js` (Kuppel, Nebel-Einhängung; Schritt 1), `natur.js` (Böen im Gras-Shader),
`main.js` (neues Ereignis `huf`: `{ x, y, z, staerke, untergrund, bein }`), `werkzeuge/aufnahmen.mjs` (Lagen
`talnebel, fruehnebel, abendwolken, regenbogen, schauer, vollmond, neumond, sichel, schneetreiben, frost,
herbstlaub, sommernacht, sommerwiese, boeen, blitz, staub`; `vorlauf`, `eingabe`, `fein`, `tage`).
**Externe Dateien**, npm-Pakete, angepasste Prüfungen: keine.

**Leistung:** Himmel und Talnebel kosten keinen Zeichenaufruf (Rechnung im vorhandenen Shader). Die Teilchen: ein
Zeichenaufruf mit höchstens 420 Punkten, nur solange welche leben (im Regen auf „mittel“ 65 statt 64 Aufrufe, sonst
keiner); je Schritt wenige Zufallszahlen, die Bäume im Umkreis werden einmal je Sekunde gesucht. Böen: zwei
Sinuswerte je Grashalm-Eckpunkt, auf allen Stufen mit Gras (auf „einfach“ mit Stärke 0). Keine Texturen, kein Licht.

**Weggelassen** (schon vorhanden oder nicht sauber genug): Schnee auf Dächern (E5), Tropfenringe auf dem Wasser
und Libellen (E4), Zugvögel (E6), Laubfall an den Kronen (E3), Rauchfahnen (4a/E9) gibt es schon. Nicht gebaut:
tropfende Dachkanten, Ringe auf Pfützen an Land, Schnee auf Zäunen und Gegenständen, zusätzlicher nasser Glanz.

**Prüfstand:** `tests/x-himmel.mjs` (23 Prüfungen: jede Einzelheit über Zeit, Wetter und Jahreszeit ausgelöst, an
oder aus je Stufe, Nacht bleibt dunkel, ein Zeichenaufruf, keine Konsolenfehler); dazu `stufe2`, `x-gelaende`,
`x-grundlage`, `x-wald`, `x-wasser`. Den vollständigen Lauf übernimmt die Hauptsitzung. Aufnahmen auf „hoch“
angesehen und nachgebessert (Größe und Deckkraft von Atem, Laub, Glühwürmchen, Mücken, Blütenstaub, Staub).

**Grenzen und Ungeprüftes:** Atem und Staub sind vor hellem Schnee bzw. braunem Weg nur schwach zu sehen; die
Staubwolke bekommt 60 % des Lauftempos mit, sonst läge sie beim Sprint sofort hinter der Kamera. Mücken und
Blütenstaub sind bewusst spärlich. Die Böen sind im Standbild schwer zu beurteilen (wenige Grasbüschel), in
Bewegung nur im Headless-Browser mit etwa vier Bildern je Sekunde gesehen. Wirkung und Bildrate auf dem iPad sind
ungemessen. Historisch ungeprüft (keine Websuche): Flugzeit der Glühwürmchen (hier Spätfrühling bis Frühsommer).
