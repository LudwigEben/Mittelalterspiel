# E10 Figuren

**Neu**
- Bausteine `src/figur/gestalt.js`: glatte Röhren aus Ringen (`rohr`, mit Falten, Saum, Teilbögen für Umhänge),
  verformte Grundkörper (`forme`), Zusammenfassen je Gelenk (`fuege`). Verschiedene Farben in einem Netz sind
  Eckfarben im Verhältnis zur Materialfarbe (`faerbe`): `material.color` bleibt die Farbe des Kleidungsstücks, ein
  Netz ist ein Zeichenaufruf. Stoffstruktur als prozedurale Kacheln (64 Bildpunkte: Wolle, Leinen, Leder,
  Kettengeflecht, Steppung, Haar, Fell, Stroh); „einfach“ ohne Kacheln (Erweiterung `figuren`).
- Spielfigur (`src/figur/figur.js`): Kopf mit Kiefer, Nase, Ohren, Augen, Lidern, Brauen und Mund je Gesichtsvariante,
  Hals, Hände mit Daumen, Wendeschuhe, runde Schultern, Ellbogen, Hüften und Knie, Haar und Bart mit Volumen (lang,
  gewellt, Stirnfransen), Kotte mit Saumborte, Falten und Stoffdicke, Gürtel mit Schnalle; Überrock, Waffenrock mit
  Kreuz, Mantel mit Fibel, Kapuze mit Kragen, Kettenhaube, Nasalhelm, Waffen und Schild je ein Netz. Gelenke, Maße
  (`figur.masse`) und Teilenamen sind die der Stufe 3; zusammengefasste Teile bleiben als leere, benannte Knoten.
- Mantel in Bewegung (Erweiterung `figuren`, `src/config/figuren.js`): schwingt an der Schulterlinie nach hinten,
  je schneller Figur oder Pferd sind, und flattert im Wind.
- Pferd (`src/pferd/pferdmodell.js`): Rumpf mit Kruppe, Bauch und Brust als eine Röhre, Hals, Kopf mit Ganasche,
  Augen und Nüstern, Beine mit Gelenken, Fessel und Huf, Mähne in sechs Lagen und Schweif aus Langhaar (wehen wie
  bisher über die Animation), Sattel mit hohem Vorder- und Hinterzwiesel, Decke, Gurt, Steigbügel, Zaum mit Trense.
  Anschlagpunkte (Sattel, Bügel, Gebiss, Zügel) unverändert; Fellfarben wie bisher.
- Dorfbewohner (`src/dorf/bewohner.js`, `src/daten/dorf.js`): Gestalt nach demselben Muster, ein gemeinsames
  Material. Männer in knielanger Kotte (der Rock hängt in zwei Hälften an den Oberschenkeln und legt sich beim Sitzen
  mit), Bundhaube, Strohhut oder Kapuze mit Kragen, der Schmied mit Lederschurz und bloßen Unterarmen; Frauen im
  knöchellangen Kleid mit Kopftuch, der Rock hat ein Gelenk am Knie (sitzende Frauen sind möglich: `stelleBeine`).
  Frauen gehen mit kürzeren Schritten. Der Hirte (E8) trägt Kapuze und Bart.
- Kinder (Erweiterung `figuren`): drei Kinder spielen am Tag unter der Linde Fangen, weichen der Figur aus, bleiben
  bei Regen, Schnee und nachts im Haus („einfach“ und „niedrig“: zwei). Nicht ansprechbar, nicht gespeichert.
- Test `tests/x-figuren.mjs` (21 Prüfungen), Werkzeug `werkzeuge/figuren/nah.mjs` (Nahaufnahmen, zählt Netze).

**Externe Dateien**: keine.

**Leistung** (Netze = Zeichenaufrufe je Figur, ohne Schattenlauf; Dreiecke): Knappe 28 → 14 (1 200 → 4 700),
Reisender mit Mantel, Kapuze, Überrock 33 → 18, Ritter mit allem 55 → 25 (bis 6 000), Pferd 57 → 29 (2 500 →
5 100), Bewohner 8 bis 9 → 8 bis 9 (500 → 2 000 bis 2 200), dazu zwei bzw. drei Kinder mit je 8. Die Gestalt ist
auf allen Stufen dieselbe: „einfach“ spart die Kacheln, zeichnet in Summe weniger Aufrufe als zuvor, aber mehr
Dreiecke (im Dorf rund 25 000). Ob das auf dem iPad messbar ist, kann nur dort geprüft werden.

**Abweichungen von der `CLAUDE.md`**: Kinder im Dorf (Stufe 4a kennt acht Bewohner). Der Rock der Männer teilt sich
im Schritt (Spielbarkeit vor Schnitt der Kotte).

**Historisches**: Kopftuch bzw. Schleier der Frauen: verbreitet angegeben, ungeprüft. Gebende weggelassen (höfisch,
Datierung in den gefundenen Quellen uneinheitlich). Bundhaube: für etwa 1230 bildlich genannt (Villard de
Honnecourt, Angabe aus zweiter Hand), für das 12. Jahrhundert ungeprüft. Strohhut der Bauern: ungeprüft. Sattel mit
hohen Zwieseln, Trense: ungeprüft im Einzelnen. Barhäuptige Mädchen: ungeprüft.

**Grenzen, Ungetestetes**: Röcke und Mantel sind starre Formen: Im Lauf und im Sattel treten die Beine durch den
Rock (wie zuvor), der Mantel schwingt als Ganzes. Die Kapuze bewegt sich nicht. Die Gesichter sind schlicht (keine
Mimik). Kinder haben keine Stimmen und lassen sich nicht ansprechen. Auf dem iPad ungemessen. Der vollständige
Testlauf liegt bei der Hauptsitzung; hier liefen x-figuren, stufe1, 1b, 1c, 3, 3b, 4a und x-auftraege.
