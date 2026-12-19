# Teil S: Die Stadt Wendelsfurt (erfunden)

Notiz nach ST1.3 und ST4.2 des Mega-Auftrags. Recherche: `experiment/notizen/stadt-recherche.md` (18.12.2026) und
`experiment/notizen/stadtkirche-recherche.md` (19.12.2026); fast alle Angaben dort sind nur als Trefferauszug bekannt
und darum „ungeprüft“. Grundriss als Bild: `experiment/notizen/mega-bilder/s1-grundriss.jpg`.

## S1 Recherche und Entwurf (19.12.2026)

### Lage in der Spielwelt

Die Stadt liegt auf der Kuppe östlich des Bachs im Nordosten (Mitte x 218, z −162), rund 300 m vom Weiler, ganz im
begehbaren Bereich. Begründung: eine Anhöhe am Wasser (der Bach im Westen als natürliche Grenze; Mühle, Gerber,
Badestube und Waschplatz am Ufer folgen in S4), eine Straße (Ostweg mit Furt) im Süden, Wald im Norden; die Kirche
auf der Kuppe prägt das Bild von weitem. Weiler, Flur und die Teststrecken bleiben unberührt.

Zugänge: Südzufahrt vom Ostweg zum Südtor (4 m), Bachweg vom Westtor diagonal hinunter und am Ostufer entlang zum
Ostweg (3 m), Nordstraße vom Nordtor in den Wald (3,5 m). Vom Weiler sind es zu Fuß etwa 330 m über Ostweg und Furt.

Änderungen an bestehenden Dateien (nur das Nötige, ST1.1):
- `src/daten/welt.js`: Nordosthügel flacher und breiter (Mitte 190/−170 → 205/−165, Höhe 17 → 7 m, Radius 90 →
  125; an der Westflanke war er bis 45 % steil); Fläche „stadt“ als glatte Kuppe (Radius 82 m, 4 m Fall von der Mitte
  zum Rand, Übergang 45 m), ohne Wald und Bewuchs; Gassen und Zufahrten als Wege; am Bach eine Engstelle (Talrand 11
  statt 45 m), damit sein Tal nicht über die Westmauer reicht.
- `src/welt/gelaende.js`: Ebenen können eine Kuppe haben (`kuppe`); Bäche können Engstellen haben (`engstellen`);
  Gassen der Stadt (`stadt: true`) liegen ohne Querausgleich auf der Kuppe (sonst Knicke an Kreuzungen).
- `src/daten/dickicht.js`: „ostdickicht“ von 212/−181 (heute Stadt) in den dichten Wald am Westrand (−272/−122) verlegt;
  die Kennung bleibt wegen alter Spielstände.
- `src/daten/kodex.js`: Einträge der Stadt aus `src/daten/stadt-kodex.js` eingehängt.
Neu und als Block abschaltbar (`CONFIG.stadt.an`): `src/daten/stadt.js`, `src/daten/stadt-kodex.js`, `src/stadt/plan.js`,
`src/stadt/bau.js`, `src/config/stadt.js`, `src/erweiterungen/stadt.js`. Ohne Stadt bleiben die freie Fläche und die
Wege.

### Grundriss

- Mauerring als unregelmäßiges Oval, 132 × 144 m, Umfang 457 m, Fläche 1,6 ha; Bruchstein, 1,6 m stark, Krone 5,9 m
  über dem Grund, Brüstung und Zinnen bis 7,6 m. Wehrgang auf der Krone, innen auf Streben verbreitert (zusammen
  etwa 1,9 m), mit Geländer und Pultdach. Treppen an vier Stellen (S2). Fünf Mauertürme (5,4 × 4,6 m, 10,5 m, zur
  Stadt offen), drei Tortürme (Süden 8,5 × 8 × 14 m, Norden und Westen 7,6 × 7,4 × 13 bzw. 12,5 m) mit Durchfahrt 3,6
  bis 4,0 m breit und 4,6 bis 4,9 m hoch, zweiflügeliges Holztor, Zeltdach. Kein Fallgatter, kein Zwinger.
- Straßen (Breite): Hauptstraße vom Süd- zum Nordtor 7 m, in der Mitte als Straßenmarkt bis 14 m geweitet;
  Weststraße 5,5 m; Kirchgasse 4,6 m; Ostgasse 4 m; Weber- und Bäckergasse (Längsgassen) 3,2 m; Quergassen 3,0 bis
  3,2 m; Mauergasse 2,8 bis 3,2 m; kleine Gassen 2,6 bis 2,8 m. Pferd und Kamera: alle Straßen ab 3,2 m; jedes Tor ist
  über Pferdestraßen mit der Hauptstraße verbunden. Zwischen den Häusern Traufgassen von 0,5 bis 1,1 m (nicht
  begehbar).
- Plätze: Straßenmarkt (Marktkreuz, sechs Bänke für Brot, Fleisch und Tuch), Kirchplatz an der Südseite der Kirche.
- Gelände: glatte Kuppe; Pferdestraßen innerhalb der Mauer höchstens 10,2 % steil, Zufahrten vor den Toren höchstens
  19,4 % (gemessen).

### Gebäude (S1: 82, davon 70 gewöhnliche Häuser)

| Typ | Zahl | Funktion | Spielnutzen | Status |
|---|---|---|---|---|
| Stadtkirche (Pfarrkirche) | 1 | dreischiffige Basilika mit Westturm, Chor und Apsis | Messe mit Chor (N5), Turm, Glocken, Aufträge (S3) | Rekonstruktion |
| Gasthaus (Taverne) | 1 | 13 × 20 m, drei Geschosse (Erdgeschoss Stein, darüber Fachwerk) | Bestellen, Schlafen, Gäste, Geschichten (S3) | Rekonstruktion, Theke als Abweichung |
| Haus des Schultheißen | 1 | Steinhaus am Markt | Gericht und Markt des Stadtherrn; Aufträge, später Recht | Rekonstruktion |
| Kaufmannshaus | 1 | Steinhaus am Markt mit Lager | Handel | Rekonstruktion |
| Wohnturm | 1 | Turm einer reichen Familie am Markt | Ausblick (S2) | ungeprüft (regional belegt) |
| Stadthof eines Klosters | 1 | ummauerter Hof mit Steinhaus und Scheune | Auftrag, Lager | ungeprüft |
| Spital | 1 | kleines Haus für Arme, Kranke, Pilger | Gespräche, später Heilung | ungeprüft (früh) |
| Schmiede | 1 | nahe dem Südtor | Kauf, später Hufbeschlag | ungeprüft (Lage) |
| Tortürme mit Wache | 3 | Tor, Zoll, Torschluss | Wachen und Wachwechsel (S3) | Rekonstruktion |
| Vorderhäuser | 65 | Wohnen und Werkstatt, giebelständig; 21 zweigeschossig | Kulisse, einzelne begehbar (S2), Gewerbe (S2, S3) | Rekonstruktion |
| Hinterhäuser | 5 | Werkstatt, Scheune (später auch Steinwerke) | Kulisse | Rekonstruktion |
| Ziehbrunnen | 4 | Markt, Kirchplatz, West- und Ostviertel | Brunnen-Ablauf des Spiels (S2) | Rekonstruktion |
| vor der Mauer (S4) | – | Mühle, Gerberei, Färberei, Badestube, Waschplatz, Bleiche am Bach | Arbeit, Kulisse | Rekonstruktion |

Häuser: Front 4,2 bis 8,1 m, Tiefe 6,1 bis 11,7 m; Wände 42 aus Lehmflechtwerk mit Balken, 28 aus Bohlen; Dächer
45 Stroh, 25 Schindeln; Ziegel nur auf Kirche, Steinhäusern und Türmen. Gewerbe (S2 und S3): Bäcker und Fleischer
an den Bänken des Markts, Krämer und Tuchhändler am Markt, Weber, Schuster, Schneider, Böttcher, Seiler, Wagner,
Sattler, Töpfer und Schreiner in den Gassen.

Bewohner: Die Recherche schlägt für eine kleine Stadt um 1200 etwa 1500 bis 2500 Einwohner vor (Abschnitt 1, Ableitung);
das Spiel nennt im Kodex keine Zahl. Sichtbar sind je Stufe höchstens 10, 16, 24 bzw. 32 Figuren (S3), alle aus dem
Figurbau von R8; dahinter läuft nur der Tagesplan der Stadt.

### Leistung (Plan nach ST5)

- S1 gemessen: die ganze Stadt 15 Netze (Abschnitte von 45 m), 43 300 Dreiecke, Bau beim Start 0,3 s (Testbrowser).
  Am Markt je Stufe (ganzes Bild): einfach 52 Aufrufe / 427 000 Dreiecke, niedrig 44 / 401 000, mittel 91 / 605 000,
  hoch 90 / 800 000. Zum Vergleich die Dorfmitte nach Teil N: niedrig 137 / 466 000, mittel 151 / 612 000, hoch 251 /
  976 000.
- S2: Innenräume je begehbarem Gebäude in eigenem Netz (bis 30 m sichtbar, wie im Dorf); Wiederkehrendes (Läden,
  Türen, Zinnen, Wäsche) als Instanzen; Fernansicht als Umriss unter 3000 Dreiecken ab 250 m; Detailstufen mit
  Überblendung. Budgets je Stufe am Markt (Ziel): einfach 70 Aufrufe / 450 000 Dreiecke, niedrig 90 / 500 000,
  mittel 150 / 700 000, hoch 220 / 1 000 000; die Stadt verlangsamt das Spiel außerhalb ihrer Sicht nicht.
- Wäscheleinen: sechs bis zehn Leinen in drei Gassen, Mindesthöhe 4,5 m über der Gasse (Reiter mit Kamera etwa 3,2 m),
  nur bis 40 m berechnet.

### Entscheidungen

- Name „Wendelsfurt“ (erfunden; nach der Furt am Bach). Websuche: kein Ort dieses Namens gefunden, ähnlich ist der
  Ortsteil Wendefurth im Harz.
- Kleiner und dichter als eine reale Stadt um 1200 (Spielbarkeit, Leistung; Kodex vermerkt es).
- Kuppe statt Hügel: Das ursprüngliche Relief war für Gassen zu steil; Städte auf sanften Anhöhen sind typisch.
- Häuser entstehen aus dem Plan an den Straßen (gleiche Saat, gleiche Stadt), feste Bauten aus den Daten.
- Wäscheleinen zwischen Häusern (ST2.1) sind für 1200 nicht belegt: Abweichung zugunsten des Bilds, im Kodex vermerkt.
- Kein flächiges Pflaster; Gassen aus Lehm, Kies und Bohlen, die Torstraße mit Steinschüttung (S2).
- Gasthaus mit Schanktheke nach ST6.1, obwohl die Recherche den Ausschank vom Fass an den Tisch nennt (Kodex).
- Fachwerk als einfacher Ständerbau mit Lehmflechtwerk, ohne Zierformen und ohne Vorkragung; die ältesten erhaltenen
  Fachwerkhäuser sind jünger (1260er), darum Rekonstruktion.
- Kirche als Basilika mit Westturm (Grundform nach der Recherche, Turmstellung frei gewählt).

### Offen für S2 bis S4 (aus den ersten Bildern)

Gassenboden aus Lehm, Kies, Bohlen und Rinnen statt Grasflecken; Graben und Brücken; Vorstadt am Bach; Wehrgang und
Türme begehbar mit Treppen; Innenräume; Läden und Werkstätten; Wäscheleinen; Licht und Fackeln bei Nacht; Geräusche;
Raster der Kopffreiheit; Fernansicht.

## S2 Bau (19.12.2026)

Umgesetzt (neue Dateien in `src/stadt/`, Stellschrauben in `src/config/stadt.js`):

- Mauer mit Wehrgang (`mauer.js`): Stücke folgen dem Gelände (Stufe im Gang höchstens 0,22 m), Gang aus Stein und
  Bohlen auf Streben, Brüstung mit Zinnen außen, Geländer innen, Pultdach; alles mit Kollision (das Dach als Decke).
  Vier Treppen (29 bis 30 Stufen zu 0,2 m) innen an der Mauer. Die fünf Mauertürme ragen nach außen vor, sind zur Stadt
  offen und haben einen Boden auf Ganghöhe; man erreicht ihn durch eine Lücke in der Brüstung.
- Begehbare Häuser (`innen.js`, `innenbau.js`): sechs Häuser des Plans (Bäckerei, Weberei, Böttcherei, Schreinerei, zwei
  Wohnhäuser) baut der Bau des Dorfs als eigene Instanz mit Tür, Läden, Herd, Truhe, Bett und Hausrat nach Gewerbe;
  Boden auf dem höchsten Eckpunkt, darunter ein Steinsockel, am Hang eine Stufe vor der Tür; Wandhöhe 3,1 m.
- Brunnen: vier Ziehbrunnen mit dem Ablauf des Dorfbrunnens (R5), über die neue Schnittstelle des Dorfbaus
  (`baueBrunnen`, `waehleBrunnen`); ihre Ziele meldet die Stadt beim Interaktionssystem an, nicht im Dorf.
- Gassenboden: eigenes Band (Gelände, `gassen`) aus festgetretenem Lehm und Kies, auf Gassen ab 3 m eine Rinne in der
  Mitte (dunkler, feuchter, mit Schlamm; Nässe und Pfützen aus N2 wirken), kein Gras; abseits der Gassen Höfe und Gärten
  mit Gras und Kraut. Bohlenwege auf Webergasse und Mauergasse West (89 Stücke, 143 m) mit niedrigem Kollisionskörper.
- Wäscheleinen (`waesche.js`): zwischen gegenüberliegenden Giebeln, sechs Leinen in fünf Gassen, Bewegung im Shader mit
  dem Wind, sichtbar bis 45 m. Mindesthöhen: Leine 4,8 m (gemessen tiefster Punkt 4,88 m), Wäsche 4,2 m (gemessen
  4,26 m) über der Gasse; ein Reiter reicht etwa 2,6 m hoch, die Schulterkamera zu Pferd etwa 3,3 m.
- Licht bei Nacht (`licht.js`): zwölf Fackeln an den drei Toren, als fremde Feuer des Dorfs mit Flackern, Feuerschein und
  Punktlicht aus dem Vorrat des Dorfs (keine zusätzlichen Lichter); Schein aus Fenstern (60 % der Häuser) und
  Türritzen (40 %) mit dem Material des Dorfs.
- Geräusche (`ton.js`): Stimmengewirr am Markt bei Tag (Gemurmel des Gasthauses), Hämmern an Schmiede und Werkstätten,
  Hühner und Schweine in den Höfen, Tauben, Türen, Brunnenwinde, Hund; nach Tageszeit; nur in Hörweite der Stadt.
- Fernansicht: ab 295 m (Rückweg 265 m) lösen sich Abschnitte und Umriss (1618 Dreiecke) in 0,8 s nach einem festen
  Muster ineinander auf; danach steht eine Ansicht ohne Raster.
- Kodex: Gassen, Brunnen der Stadt, Wäsche (umstritten, Abweichung), Licht bei Nacht.

Entscheidungen in S2:

- Wiederkehrende Teile (Läden, Türen, Zinnen, Bohlen) sind nicht als Instanzen gezeichnet, sondern je Abschnitt in einem
  Netz mit dem Flächenatlas des Dorfs zusammengefasst (ein Zeichenaufruf je Abschnitt); das ist billiger als Instanzen je
  Teil und erfüllt ST5.1 („Instanzen oder Atlanten“).
- Überblenden zeitlich statt nach Abstand: Ein Übergang über eine Abstandszone ließe die Stadt dort dauerhaft gerastert
  stehen (der Startpunkt liegt 285 m von der Mitte).
- Kein Graben und keine Vorstadt in S2: Die Kuppe fällt zum Bach hin ab, ein Graben bräuchte Brücken an drei Toren und
  änderte die Zufahrten. Offen für später.
- Wäscheleinen trotz fehlender Belege (Kodex vermerkt die Abweichung); die Höhe ist so gewählt, dass Reiter und Kamera
  nie hängen bleiben.
- Gassenboden ohne Pflaster, auch an Torstraße und Markt (dieselbe Kiesschüttung; keine Abweichung nötig).

Messwerte S2 (Testbrowser, `tests/x-stadt.mjs`):

- Kopffreiheit (Raster 0,25 bis 0,5 m, nur Stellen, an denen die Figur stehen kann): Wehrgang 2,37 m (1574 Stellen),
  Treppen 8,24 m (215), Turmböden offen (25), Tordurchfahrten 3,76 m (141), Häuser 2,16 bis 2,59 m (Türsturz 2,2 m über
  dem Boden).
- Budget (Zeichenaufrufe / Dreiecke, ganzes Bild): einfach Markt 60 / 425 000, Gasse 53 / 390 000, vor dem Tor 61 /
  415 000; niedrig 43 / 390 000, 40 / 376 000, 47 / 400 000; mittel 99 / 590 000, 51 / 499 000, 59 / 525 000; hoch 106 /
  833 000, 100 / 800 000, 104 / 821 000. Die Stadt allein: 15 Netze, etwa 46 000 Dreiecke, 958 Kollisionskörper, Bau beim
  Start 0,3 s.
