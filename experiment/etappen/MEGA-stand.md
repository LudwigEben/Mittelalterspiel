# Mega-Auftrag: laufender Stand

Auftrag (wörtlich): `experiment/auftraege/MEGA-auftrag.md` (Fassung 5). Diese Datei wird nach jedem Teilschritt
fortgeschrieben, damit der Lauf nach einem Sitzungsende ohne Verlust weitergehen kann.

## Rückfallpunkt

- Marke `vor-mega-auftrag` auf Commit `cd9be9a` (Stand vor dem ersten Eingriff). Die Marke liegt nur lokal: Das
  Pushen von Marken lehnt die Sitzung ab (HTTP 403 über Git und über die GitHub-Schnittstelle; nur der Zweig
  `experiment` ist beschreibbar). Rückfall bei Bedarf über diesen Commit.

## Erledigt

- R1 Kamera und Steuerung: beide Einstellungen standardmäßig an (Übernahme älterer Einstellungen siehe
  Entscheidungen), Kurzhinweise und Hilfeseite ergänzt; neue Rückschwenk-Regel (2.4); Regler „Kamera-Dämpfung“
  (Standard 1,5); Zoom schneller (rate 18), weiter hinaus (0,3, zu Pferd 0,45), Zwei-Finger-Zoom halbe Bildbreite ≈
  Faktor 2, Kameraabstand folgt dem Zoom in 0,22 s. Test `tests/x-rueckmeldung.mjs` (R1): 21 von 21. Bilder:
  `experiment/notizen/mega-bilder/r1-kamera-zoom.jpg`.
  Angepasste ältere Prüfungen (Anforderung ausdrücklich geändert): `tests/stufe3b.mjs` „Standard aus“ (2.2 a), „Im
  Stand schwenkt die Kamera …“, „Wischen … danach schwenkt sie zurück“ und „Zu Pferd … im Stand schwenkt sie hinter das
  Pferd“ (alle 2.4: im Stand bleibt die Kamera); `tests/x-bedienung.mjs` zwei Prüfungen zum Zwei-Finger-Zoom (2.3, neue
  Umrechnung). `tests/hilfe.mjs` stellt für die älteren Tests die bisherigen Einstellungen ein (Option `steuerung`).

- R2 Durchdringungen und Kleidung: Messung `tests/schichten.mjs` am gezeichneten Netz (Verformung des Shaders
  nachgerechnet): Abstand jeder Ecke von Mantel, Waffenrock und Schulterkappen zu allem darunter. Ergebnis
  (`tests/x-rueckmeldung.mjs`, R2): „mittel“ alle 16 Lagen, „hoch“ und „niedrig“ je 6 Lagen (Gehen, Sprint, Schleichen,
  Sprung, Aufsitzen, Galopp): 0 Ecken unter 1 cm; „einfach“ (6 Lagen): ohne Durchdringung. Waffenrock aus zwei Bahnen
  (Schlitz vorn und hinten bis zur Hüfte, Bahnen überlappen 0,1 rad) unter einem Oberteil mit beiden Kreuzen;
  Schulterkappen als Teil der Oberarmnetze (kein Zeichenaufruf mehr); Mantel im Sattel bei Stand, Schritt und Trab mit
  nachgiebiger Längsbiegung (fällt über die Kruppe; Saum seitlich 0,16 bis 0,18 m über den Rumpf hinaus, die Beine des
  Reiters 0,21 m), im Galopp wie bisher steifer (hebt sich mit dem Tempo, 24,5 Grad); Gürtelwaffen schwingen aus, wenn
  Bein, Gewand oder Bahn drücken (im Sattel nach hinten gehängt); Löffel in der Faust (Kuppen 0 bis 2,6 mm am Stiel),
  Schale am Ende des Hebens höchstens 0,3 mm vom Punkt 5 mm vor dem Mund; Kodex „waffenrock“ (Schlitz ungeprüft).
  62 von 62 Prüfungen. Bilder: `experiment/notizen/mega-bilder/r2-kleidung.jpg`, `r2-loeffel.jpg`.
  Feinheit der Stoffnetze je Stufe (Budget der Dreiecke aus Etappe F: niedrig 8 974 von 9 000, einfach 6 980 von
  7 000); wechselt die Klasse, baut das Spiel die Figur neu (zu Fuß sofort, sonst sobald es geht).
  Rechenzeit der Stoffkorrektur je Bild im Testbrowser: hoch etwa 4 ms, mittel 3 ms, niedrig 1,6 ms, einfach 1,2 ms
  (vorher 0,2 ms); die Messung nach 0.8 folgt am Ende von R.
  Angepasste ältere Prüfungen: `tests/x-fehler.mjs` Kennung des Stoff-Shaders (`stoff-bein-2`, beginnt weiter mit
  `stoff-bein`); `tests/x-figur-f.mjs` Rechenzeit des Stoffs höchstens 5 ms statt 0,3 ms (3.2 verlangt die
  Nachkorrektur jeder gezeichneten Ecke) und Gitterprüfung F6 nur für Mantel und Rocksaum, gemessen als Eindringen in
  Pferd, Beine und Rumpf ohne die zusätzlichen Abstände der Rechnung (die Bahnen prüft 3.2 am gezeichneten Netz).
  Gekürzt: Kodex „waffenrock“ (höchstens 60 Wörter nach `tests/x-kodex.mjs`).
  Nicht bestanden nach drei Versuchen (siehe Offene Fragen): `tests/x-figur-f.mjs` „Stehen ohne Wind … unter 2 mm/s“
  (2,05 mm/s) und „Kein Gitterpunkt im Pferd …“ (Mantelgitter im Trab bis 21 mm, im Galopp bis 10 mm im Rumpf des
  Pferdes; das gezeichnete Netz hält dort 1 cm).
  Gesamtlauf `node tests/alle.mjs`: alle übrigen Läufe bestanden (Nachweise, stufe1 bis stufe4a, alle x-Tests außer
  `x-figur-f.mjs` mit den zwei genannten Prüfungen).

- R3 Gebäude und Kollisionen: Messung `tests/kopffreiheit.mjs`: Raster 0,25 m, nur Stellen, die die Figur erreicht (von
  der Tür aus Schritt für Schritt bis zur Stufenhöhe, über Treppen und von der oberen Haltestelle der Leiter; Radius
  0,27 m), freie Höhe vom Boden bis zum ersten sichtbaren Teil über 1 m (fünf Strahlen für den Kopf; Türen offen).
  Kleinste freie Höhe je Gebäude in m (in Klammern: Stellen unter 2,15 m); vorher = Stand R2 (e79e0ee), gleiche Messung:

  | Gebäude | vorher | nachher |
  |---|---|---|
  | Wohnhaus 1 | 1,72 (65) | 2,16 (0) |
  | Steinhaus | 1,90 (5) | 2,17 (0) |
  | Holzhaus (Leiter) | 1,04 (150) | 2,16 (0) |
  | Wohnhaus 2 | 1,10 (73) | 2,16 (0) |
  | Wohnhaus 3 | 1,85 (27) | 2,16 (0) |
  | Wohnhaus 4 | 1,62 (46) | 2,16 (0) |
  | Kirche | 2,31 (0) | 2,31 (0) |
  | Schmiede | 2,43 (0) | 2,43 (0) |
  | Scheune | 2,36 (0) | 2,36 (0) |
  | Stall | 1,02 (66) | 2,16 (0) |
  | Gasthaus | 2,00 (347) | 2,20 (0) |

  Behoben durch: Wandhöhe 2,5 m (Wohnhaus 1 und 2 vorher 2,4, Wohnhaus 3 und 4 und Stall 2,3); Holzhaus Wand 5,05
  statt 4,7 m, Decke des Obergeschosses 2,55 statt 2,4 m; Türen 2,2 m (Dorf 2,05, Gasthaus 2,1, Stalltor 2,0); Kesselbalken über dem Herd zwischen den
  Deckenbalken und kürzer (1,2 statt 1,7 m); Kräuterbündel über Tisch oder Bett statt über der Gehfläche (Länge der
  Schnur in den Daten); Sperrfläche unter der schrägen Leiter und um ihr oberes Ende; Gasthaus: Dachbalken auf dem
  Rähm statt darunter (Obergeschoss 2,3 m frei), Luke über der Treppe eine Stufe länger, Räucherstange nur 20 cm über
  die Brüstung hinaus; Kollision für Kienspanhalter, Wandbrett (in Brett-Höhe), Hühnerstange; Wiege höher als eine
  Stufe. Ego-Kamera: Augen der größten Figur 0,3 m unter dem Kopf, also ebenfalls frei.
  4.2 Pferd: weiches Hinausschieben auf die Summe der Radien (0,76 m; vorher 8 cm darunter), nicht beim Führen;
  Aufsitzen und Absteigen unberührt (Seitenabstand 0,85 m). 4.3 Tiere: Reihe von Kreisen längs des Rumpfs statt eines
  Kreises um die Mitte, ohne Überlappung; auch schlafende Tiere. 4.4 Personen: kleinster Mittelpunktabstand 0,6 m
  (`bewohner.personenAbstand`, auch Kinder), Umarmen auf 0,6 m (vorher 0,46) mit Armen um Schultern und Flanken.
  Ergebnis `tests/x-rueckmeldung.mjs` (R3): 18 von 18 (Pferd 0,760 m bei Summe 0,760 m in 5 Anläufen; Rind 0,56,
  Schaf 0,45, Schwein 0,45, Hund 0,46 m Abstand zur Rumpflinie je 3 Anläufe; Personen 0,600 m, „Ansprechen“ danach in
  3 von 3 Anläufen). Bilder: `experiment/notizen/mega-bilder/r3-innen.jpg`, `r3-personen.jpg` (größte Figur 1,95 m).
  Angepasste ältere Prüfungen: `tests/stufe4a.mjs` Leiter, Höhe des Obergeschosses aus den Daten statt fest 2,4 m;
  `tests/x-fehler.mjs` „Wer gegen ein Rind läuft, bleibt davor“: Abstand zum nächsten Kreis längs des Rumpfs statt
  zur Mitte (4.3; vorher ein Kreis von 0,6 m um die Mitte, jetzt 0,36 m-Kreise längs des Körpers).

- R4 Kopf der Figur und Bewohnerbewegung: 5.1 Kopf (Soll und Ist in `experiment/notizen/figur-recherche.md`,
  Abschnitt 7): Nicken und Wippen im Schritttakt (Laufen 1,74° und 1,01 cm, Sprint 3,44° und 2,00 cm; vorher 0),
  Vorausdrehen in Kurven (Kopf 22,5° vor dem Körper und früher in der neuen Richtung; vorher hinter dem Rumpf), im
  Sattel gedämpfte Feder vom Auf und Ab des Sattels (Galopp 2,26°, weich begrenzt auf das halbe Nicken des Pferdekopfs).
  5.2 Bewohner: Ist-Bilder `experiment/notizen/mega-bilder/r4-bewohner-vorher.jpg`, Recherche der Arbeitsgänge mit
  Quellenstatus (Abschnitt 7.2 der Notiz). Gehen und Tragen mit dem Gang der Spielfigur (`src/figur/gang.js`, auch
  von `beine.js` genutzt): Beinwinkel nach der Recherche, Armschwung, Becken und Schultern gegenläufig, Nicken; je
  Person Gangart aus Alter, Statur und Kleid (`src/daten/bewegungen.js`); Eimer links mit Ausgleich des Rumpfs.
  Arbeiten (Hacke, Beil, Flegel, Webstuhl, Rühren, Schmieden, Schöpfen, Ausgießen) nach Schlüsselhaltungen als Daten,
  weich überblendet; die zweite Hand greift den Stiel. Dazu Hüftgelenk und Ellbogen wie bei den Leuten im Gasthaus
  (`src/figur/gelenke.js`, vom Gasthaus mitgenutzt) und alle Körperteile eines Bewohners als ein Netz mit Knochen:
  Zeichenaufrufe der acht Bewohner 64 → 8 (dazu Werkzeug), Dreiecke 16 716 → 18 252. Zahl und Sichtweite unverändert.
  Ergebnis `tests/x-rueckmeldung.mjs` (R4): 15 von 15 (Gang Knecht: Arm ±19,8°, Ellbogen 8,5°, Hüfte 37,8°, Knie bis
  62,3°, Kopf ±1,4°; Alte kürzer, weniger Schwung, 9,5° vorgeneigt; Eimer: Rumpf 5,4° zur Gegenseite; Hacke, Beil,
  Flegel: Schulter 103–119°, Rumpf 22–29°, zweite Hand höchstens 7 mm daneben; Schmied beim Klang in der
  Schlaghaltung; Übergänge höchstens 0,15 rad bzw. 9 cm je Bild). Bilder: `r4-bewohner-vorher.jpg`,
  `r4-bewohner-nachher.jpg`. Kodex: neuer Eintrag „Arbeit auf Feld und Tenne“ (ungeprüft, bei der Scheune).
  Ältere Tests nach R4: x-figur-f (die zwei aus R2 bekannten), x-bedienung, x-alltag, x-auftraege, x-figuren,
  x-taetigkeiten, x-kodex, stufe1b, stufe4a, x-fehler grün.

- R5 Brunnen und Ablegen: 6.1 neuer Ablauf (Abschnitte in `CONFIG.dorf.brunnen.dauer`): ablegen (zur Seite wenden
  und die Fackel in den Boden stecken, zum Brunnen wenden und den eigenen Eimer auf den Rand stellen bzw. was die
  rechte Hand hält in den Gürtel stecken, zurückwenden), ab und auf (beide Hände an der Kurbel, der Körper schwingt mit
  dem Griff vor und zurück), greifen (die rechte Hand hält die Kurbel, die linke greift den Henkel und stellt den Eimer
  auf den Rand, dann Wendung zum Brunnen), giessen (nur mit leerem Auftragseimer), schoepfen (Becher vom Gürtel, ohne
  Becher die Kelle vom Haken am Pfosten; die linke Hand am Henkel, vorgebeugt 0,30 bis 0,36 rad), heben, trinken,
  zurueck (Gefäß zurück, zur Kurbel wenden, Eimer über den Schacht, hinablassen), aufnehmen. „Abbrechen“ (Knopf oder
  Stick) führt sauber zurück: beim Kurbeln über „einholen“, sonst über „zurueck“. Dauer ohne Mitgebrachtes 15,1 s, mit
  Eimer und Fackel 23,6 s (vorher etwa 16 s). Ursache des Fehlbilds: Die Hand erreichte die Kurbel nicht (Schulter bis
  Griff bis 1,0 m bei 0,6 m Armlänge; gemessen 0,40 m Abstand) und die Armführung zielte mit dem Handgelenk statt mit der
  Faust (2,5 cm). Jetzt: Standplatz an der Kurbel, genaue Armführung auf die Faustmitte (`beine.greife` mit Spitze, nur
  wenn die Haltung `genau` verlangt), der Körper folgt den Händen (Becken, Neigung, Knie in Grenzen, Neigung ohne
  Nachlauf), Seil nahe der Kurbel, Ruhelage der Kurbel so, dass der Griff bei oben hängendem Eimer vorn unten liegt;
  Becher, Kelle und Fackel stehen in der Hand aufrecht, der Eimer hängt senkrecht; der Lastausgleich wird im
  Simulationsschritt gesetzt. Messung (`tests/x-rueckmeldung.mjs`, R5): Faust an Kurbel und Henkel 0,18 mm, am Gefäß
  0 mm; Schale im Eimer 0,20 m (Wasserlinie 0,22 m), Lippe am Mund 2,2 mm (Becher) und 2,7 mm (Kelle); voller Eimer:
  Rumpf 5,1° zur Gegenseite (ohne 0,1°), Arm abgespreizt; 18 Abbruchfälle (Knopf und hart in jeder Phase) enden mit
  Eimer in Ruhe, allem wieder in der Hand und freier Figur. 6.2: Knöpfe „Einstecken“ und „Ablegen“ links neben dem
  Aktionsknopf (lösen bei Berührung aus, auch bei gehaltenem Stick; während eines Ablaufs verborgen); Eimer ablegbar
  (voll bleibt voll), abgelegte Dinge im Spielstand, Obergrenze 24 bleibt (Auftragseimer werden nicht verdrängt).
  17 von 17 Prüfungen. Bild: `experiment/notizen/mega-bilder/r5-brunnen.jpg`. Kodex „Der Brunnen“ ergänzt.
  Angepasste ältere Prüfungen (Ablauf nach 6.1 ausdrücklich ersetzt): `tests/stufe4a.mjs` „Brunnen“ (Abschnitte ab, auf
  statt kurbeln, ziehen); `tests/x-sinn.mjs` drei Brunnenprüfungen (Abschnittsnamen, zum Mund führen als eigener
  Abschnitt; „ohne Becher“ schöpft jetzt mit der Kelle, statt den Eimer zum Mund zu heben, nach 6.1 (4)).
  Nachgezogen aus dem Gesamtlauf nach R4 (3 von 32 Läufen gescheitert): R2-Schichten im Sprint (alle Stufen): Das
  Wippen des Kopfes aus R4 (2 cm) drückte die Haarkappe in den Mantelkragen; Wippen im Sprint jetzt 1,15 cm (Grenze nach
  Messung zwischen 1,2 und 1,3 cm; Laufen unverändert 1,0 cm, der Sprint bleibt kräftiger). `tests/x-wald.mjs`
  „einfach: keine Texturen“: Seit R4 hält three.js die Knochen jedes Bewohners in einer kleinen Datentextur; die
  Prüfung zählt diese nicht mehr als Bildtexturen (Messung angepasst: 1 Textur, dazu 8 Knochentexturen). x-figur-f:
  die zwei aus R2 bekannten Prüfungen.

- R6 Pferd führen, lenken, rückwärts: 7.1 Die Figur geht links neben dem Kopf des Pferdes (Platz des Kopfs 0,7 m
  rechts neben ihr, auf Höhe der Schulter; `CONFIG.fuehren`); das Pferd verfolgt diesen Platz (Tempo der Figur plus
  Rückstand, Zielpunkt voraus auf der Bahn), im Schritt, bei laufender Figur (Sprint-Knopf, 4,2 m/s ohne Ausdauer) im
  Trab, es hält mit ihr (Auslauf am Zügel halb so lang, die Figur hält am Zügel weicher an) und beschreibt in Kurven
  einen Bogen; nach dem Nehmen der Zügel steht es 0,6 s und wendet nur den Kopf. Wo es nicht hinkann (Tür, Hindernis,
  Hang, Wasser), bleibt es ruhig stehen. „Am Zügel nehmen“ stellt die Figur gleich auf diesen Platz. Der Zügel ist ein
  eigenes Band fester Länge (0,75 m), das im Bogen hängt (Durchhang so berechnet, dass die gezeichnete Länge stimmt); die
  rechte Hand liegt vor der Brust (genaue Armführung im Rahmen des Schultergürtels), gibt zum Kopf hin nach, wenn er
  weiter weg ist, nie nach hinten. Gemessen: geradeaus Kopf 0,11 bis 0,20 m vor der Figur und 0,70 m seitlich, Winkel 0°;
  weite Kurve ebenso; enge Kurve (Halbmesser etwa 2 m) Winkel 12 bis 13°; Trab 4,6 m/s neben 4,5 m/s; nach dem Halt aus
  dem Trab Kopf 0,21 m vor der Figur (vorher 0,67 m); Zügel 0,750 bis 0,816 m (höchstens 9 % Schwankung); an der Haustür
  bleibt es draußen stehen. 7.2 Kopf und Hals folgen zu 60 % der Lenkabsicht (vor dem Körper) und wenden doppelt so weit
  (Anteile 1,1 und 1,2 statt 0,55 und 0,6), begrenzt auf 35 Grad: gemessen 15,3° → 34,6° Kopf gegen Rumpf, Kopf nach
  0,033 s, Körper nach 0,133 s; der Reiter nimmt den Zügel der Lenkseite an (Hand 12,5 cm zurück). 7.3 Ursache des
  Hakens (gemessen): Die Schwelle „Stick nach hinten“ (y < −0,3) hatte keine Hysterese; an der Schwelle wechselte das
  Pferd bis zu 55-mal in 4 s zwischen Zurücktreten und Stehen (0,24 m Weg), schräg nach hinten zwischen Zurücktreten und
  Antreten. Bei gleichmäßig gehaltenem Stick trat es dagegen ohne Stillstand zurück; dort hakte die Beinfolge, die wie im
  Vorwärtsschritt lief (Hufe griffen nach vorn). Jetzt: Zurücktreten ab y < −0,3 innerhalb eines Kegels von etwa 55°,
  weiter bis y > −0,15 oder mehr als 70° zur Seite; weich anfahren (1,5 m/s²) und anhalten (1,8 m/s², vorher 6,5);
  eigene Fußfolge `CONFIG.pferd.gang.rueck` (diagonale Paare im Zweitakt ohne Schwebe, kurze Tritte, Hufe gehoben, Rumpf
  ruhig, Hals etwas gehoben, Nase etwas herangenommen, kein Nicken). Quellenstatus der Fußfolge: gesichert (Reitlehre:
  Rückwärtsrichten als diagonale Bewegung im Zweitakt ohne Schwebe; britishdressage.co.uk „Halt & rein back“,
  en.wikipedia.org „Rein-back“). Gemessen: kein Stillstand (0 s) gleichmäßig, an der Schwelle und schräg; Paare zugleich
  (0 s), um einen halben Takt versetzt (0,50); Gleiten 0 mm; Rumpf 0,8 cm; Hals 0 rad Nicken. Am Zügel nie rückwärts.
  Ergebnis `tests/x-rueckmeldung.mjs` (R6): 14 von 14. Bild: `experiment/notizen/mega-bilder/r6-pferd.jpg`. Kodex: neuer
  Eintrag „Am Zügel führen“ (ungeprüft), „Schritt, Trab, Galopp“ um das Rückwärtsrichten ergänzt.
  Angepasste ältere Prüfung: `tests/x-fehler.mjs` „Die Zügel laufen in die rechte Hand“ misst beim Führen das Ende des
  neuen Zügelbands (`reiten.fuehrEnden`), weil 7.1 einen Zügel fester Länge im Bogen verlangt.
- R7 Gelände, Wasser, Übergänge, Linie (Mega-Auftrag 8.1 bis 8.4).
  8.4 Gepunktete Linie: Ursache am Bild eingegrenzt. Die Linie steht in allen drei Fotos senkrecht im Raum (sie läuft auf
  den Fluchtpunkt der Senkrechten zu, im Gegenlicht- wie im Aufsichtbild) und endet unten am Waldrand. Nachgestellt im
  Testbrowser liegt sie in allen drei Fotos auf der Senkrechten durch den Weltursprung (Foto 1237: berechnet 0,85 bis
  0,88 der halben Bildbreite rechts, gemessen 0,88; 1243 rechts vom Turm; 1249 voraus hinter dem Wald). Dort parkten
  4070 ausgeblendete Instanzen mit der Größe 0 (Krautschicht 597, Baumstümpfe der Dickichte 152; dazu Grasbüschel 3321 an
  ihren eigenen Stellen), dazu ungesetzte Herdflammen, Rauch und Funken des Gasthauses. Größe 0 ergab im Wind-Shader der
  Krautschicht 0/0 = NaN als Lage der Ecken; iPad-Grafikchips zeichnen solche Dreiecke unvorhersehbar (der Testbrowser
  verwirft sie, deshalb war die Linie dort nie zu sehen). Behoben: keine Instanz mit Größe 0 mehr (leere Plätze der
  Krautschicht liegen an ihrer Stelle unter dem Boden und werden im Shader zu einem Punkt; verborgene Teile der Dickichte,
  Sammelstellen der Aufträge und leere Grasplätze sind winzig, 1 mm, und liegen 2 m unter ihrem Ort); alle Teilungen
  durch Längen in Vertex-Shadern sind nach unten begrenzt (Krautschicht, Uferpflanzen, Bildtafeln); Rauch, Flammen und
  Funken des Gasthauses bleiben verborgen, bis sie gesetzt sind. Gemessen: 0 gezeichnete Instanzen mit Größe 0 (vorher
  4070), 0 am Weltursprung, 0 Linien- und 0 Punktobjekte, 0 ungeschützte Teilungen. Ob die Linie auf dem iPad
  verschwunden ist: ungeprüft. Bild `r7-linie.jpg` (nachgestellte Fotostellen, rot gestrichelt die Senkrechte am
  Ursprung).
  8.1 Gewässerbett: Bach und Furten haben ein Kiesbett aus runden Kieseln in drei Größen (Halbmesser etwa 3 bis 5 cm,
  8 bis 15 cm, vereinzelt 18 bis 33 cm; jeder Kiesel eine gedrehte Ellipse, zur Mitte gewölbt, mit Kontaktschatten; der
  höhere deckt), dazwischen grauer Sand und Feinkies; vorher Voronoi-Platten dicht an dicht. Der Teich hat durchgehend
  Schlamm (dieselbe Erde wie der nasse Uferstreifen) und wird zur Tiefe trüber und bräunlicher. 22 Steine ragen aus dem
  Bach (10 an den Furten, 12 größere am Rand des Laufs), ein Netz mit Instanzen (ein Zeichenaufruf), Hindernis für Figur
  und Pferd, mindestens 1,96 m vom Wegrand: Die Furten bleiben frei (zu Fuß 20 m über jede Furt ohne Halt). Das Wasser
  zeichnet an den acht nächsten Steinen einen Schaumkranz (vor dem Stein gestaut), stromab Kielwasser in Streifen, die
  mit der Strömung ziehen, und kleine stehende Wellen; Stärke an Furten voll, im Lauf 0,6. Gemessen: Schaumkranz
  Helligkeit 137 gegen 76 ohne Schaum; Teichgrund Rot/Blau 5,0 und Streuung 12,6 (Bachbett 21,4); Teich mit Wasser
  in 0,3 / 1,0 / 2,0 m Tiefe Helligkeit 83 / 80 / 53, Blau/Rot 0,63 / 0,87 / 1,83. Bild `r7-gewaesser.jpg`.
  8.2 Wiese und Blumen: Gras, Kräuter und Büsche werden auf allen Grafikstufen über mindestens 20 m lichter (Beginn je
  Stufe in der Konfiguration; mittel: Gras ab 25 m über 25,5 m, Kräuter ab 22 m über 20,7 m, Büsche ab 45 m über 27,8 m;
  vorher Gras ab 21 m, Kräuter ab 18 m; die Dichte des Grases fällt auf niedrig bis hoch über 20 bis 21 m von 90 auf 10 %) und lösen sich dabei über 8 bis 12 m auf (Bildpunktmuster, kaum Sinken), statt
  in 3 bis 4 m aus dem Boden zu wachsen: im Galopp 0,76 bis 1,14 s je Pflanze (vorher 0,29 bis 0,38 s). Wo sie lichter
  werden, übernimmt der Boden ihren mittleren Farbton (gemessen bei flachem Blick: +7 bis +13 % Rot und Grün), eine mit
  dem Abstand mitwachsende feine Fleckung und auf Blumenwiesen helle Flecken: am Ende der Felder keine glatte Fläche mehr.
  Sprünge (`tests/spruenge.mjs`: feste Kamera, nur die Mitte der Felder wandert, Mittel über drei Wiesen; Flecken ab 6
  Bildpunkten je Bild): Gras, Kräuter und Büsche zu Fuß 0,022, im Galopp 0,150 (dieselbe Messung vor R7: 0,039 und
  0,144); Baumkronen im Übergang zur Tafel 26 und 47 Bildpunkte je Bild (vorher 27 und 49). Die Zahl sichtbarer
  Sprünge war schon vorher klein; sichtbar war vor allem das schnelle Wachsen, das jetzt entfällt.
  Fernbäume: Die Bildtafeln waren je nach Blick zur Sonne bis 2,45-mal dunkler als dieselben nahen Bäume (Nadelbäume im
  Gegenlicht fast schwarz), weil ihre Beleuchtung der Blickrichtung folgte. Jetzt sind sie wie eine Krone von allen
  Seiten beleuchtet und je Laub- und Nadelbaum im Ton angeglichen (`CONFIG.wald.tafelTon`): Helligkeit nah/Tafel an
  vier Stellen 0,81 bis 1,17, im Mittel 1,01 / 0,96 / 1,02 (Rot, Grün, Blau); Deckung der Umrisse 0,75 bis 0,82.
  Bilder `r7-wiese.jpg` (zu Fuß und im Galopp), `r7-fernbaeume.jpg`.
  8.3 Wege im Dorf: Die Dorfstraße führt über 16 Stützpunkte durch das Dorf, schwingt um Feuerstelle, Brunnen und Linde
  und weitet sich am Brunnen (1,5-fach) und vor der Kirche (1,6-fach); die Gasse läuft von der Tür des Holzhauses schräg
  über die Straße nördlich am Brunnen vorbei zur Tür des Steinhauses; der Gasthausweg läuft nördlich an der Linde und
  südlich um Fässer und Anbindebalken des Gasthauses bis vor das Vordach (er bleibt bis zum Umzug); sieben kurze Zuwege
  münden schräg in die Straße und weiten sich vor den Türen. Im Gelände werden die Stützpunkte zu weichen Kurven
  geglättet (zentripetale Catmull-Rom-Kurve); die Breite schwankt dazu um ±25 % der Grundbreite (`CONFIG.dorf.wegBreite`,
  `wegSchwankung`). Gemessen: größter gerader Abschnitt Dorfstraße 8,7 m (vorher 58 m), Gasse 2,8 m (21 m),
  Gasthausweg 2,6 m (21 m), Zuwege 2,3 bis 6,7 m; Einmündungen 21 bis 67°; Dorfstraße 1,81 bis 3,76 m breit; vor jeder
  Tür mindestens 1,9 m; kleinster Abstand des Wegrands zu Gebäuden, Zäunen und anderen Hindernissen 0,29 m, keine
  Wegmitte in einem Hindernis; von der Ankunft durchgehend zu allen zehn Türen (mit Gasthaus). Bild `r7-dorfwege.jpg`.
  Gemeldet, nicht umgebaut (8.3 e): Auffallend rechte Winkel stehen am Flechtzaun um die Flur (Rechteck mit vier Toren,
  Streifen achsparallel), am Krautgarten und seinen Beeten (Raster), an der Koppel (Rechteck), und alle Gebäude des Dorfs
  stehen achsparallel (Drehung 0, 90 oder 180 Grad).
  Kodex: „Die Furt“ (Steine und Schaum), „Der Teich“ (Schlammgrund), „Der Weiler“ (ausgetretene Wege) ergänzt.
  Angepasste ältere Prüfung: `tests/x-uebergaenge.mjs` liest den Beginn des Lichterwerdens je Grafikstufe (8.2 verlangt
  mindestens 20 m Überblenden auf jeder Stufe); ihre Bedingung (Dichte über mindestens 20 m von 90 auf 10 %) gilt weiter.
  Ältere Tests nach R7 grün: stufe1 161/161, stufe1b 84/84, stufe1c 38/38, stufe2 44/44, stufe3b 32/32, stufe4a 44/44,
  x-auftraege 42/42, x-dorf-optik 31/31, x-uebergaenge 16/16, x-wald 20/20.
  Ergebnis `tests/x-rueckmeldung.mjs` (R7): 17 von 17.
- R8 Bewohner aus dem Figurbau (Mega-Auftrag 9.1 bis 9.5), in drei Teilen gebaut: R8a Figurbau aus Daten und
  Übertragung der Haltung, R8b Stufen nach Entfernung und Grenzen, R8c Mimik und Gesten.
  9.1/9.2 Alle 30 Personen (acht Dorfbewohner, drei Kinder, sechs Leute im Gasthaus, Hirte und die Räuber) entstehen mit
  dem Figurbau der Spielfigur (`erzeugeFigur` mit `optionen.person`, Übersetzung der Daten in `src/figur/person.js`):
  Körper mit Gelenken, Hände mit vier Fingern zu drei Gliedern und Daumen, Gesicht mit Brauen, Lidern und Lidschlag,
  Haarbüschel, Kleidung mit Falten, Stoff im Shader und Stoffsimulation des Saums. Aus den Daten: Geschlecht, Alter und
  Statur (auch aus `PERSONEN`), Größe (Frauen 1,53 bis 1,63 m, Männer 1,64 bis 1,76 m, ein Maßstab in den Daten gilt
  weiter: Kinder 0,95 bis 1,12 m, Wirt 1,79 m), Hautton, Gesicht und Regler (fest aus der Kennung), Haar und Bart,
  Kopfbedeckung, Gewand je Rolle (Lederschurz des Schmieds, kurze Ärmel). Frauen tragen das Kleid bis zum Knöchel
  (0,435 H unter der Hüfte, Männer 0,16 H) und das Haar unter Kopftuch oder Rise (Tuch auch um Kinn und Hals), Mädchen
  Zöpfe, Kinder einen größeren Kopf (1,16-fach); dazu stehen Schleier, Gebende, Haube, Bundhaube, Strohhut und
  aufgesetzte Kapuze mit Kragen bereit. Das Gerüst, das die Personen bewegt (`src/dorf/bewohner.js`, alle Abläufe
  bleiben), bekommt die Maße der Figur: Hüfthöhe (Maßstab), Schultern, Armlängen und Lage der Faust; Werkzeuge,
  Eimer und Becher sitzen damit in der Faust der Figur (`werkzeugLage`). Die Personen sind dadurch 5 bis 8 % kleiner als
  die bisherigen Gestalten (Maßstab 1,02 bzw. 0,95). Frauen halten die Arme 0,05 rad weiter vom Körper (sonst streifen
  die Oberarme das Kleid).
  9.3 Mimik und Gesten (`src/daten/mimik.js`, Shader des Kopfes): Der Mund öffnet und schließt sich je Silbe der
  Sprechblase (Satz mit 10 Silben: 10 Öffnungen, größter Ausschlag 0,95, danach geschlossen), bei Fragen heben sich die
  Brauen, bei Dank und Lob lächeln die Personen (auch 1,5 s nach dem Satz), der Kopf neigt sich zum Zuhörer (5,7°),
  beim Zuhören nicken sie gelegentlich (7,4°). Gesten nach Satz und Rolle: zeigen (neue Handform mit gestrecktem
  Zeigefinger), abwehren, einladen, Achselzucken; mit Werkzeug in der Hand gestikuliert die andere Hand.
  9.4 Stufen: bis 12 m die volle Figur (bis sechs Netze: Kopf, zwei Unterarme mit Fingern, Rumpf mit Gewand, Haar, ein
  Netz mit Knochen für Beine, Oberarme und Kopfbedeckung), 12 bis 40 m dieselbe Figur auf der Stufe „einfach“ in einem
  Netz (Hände in fester Form, Haar als Kappe, Gewand nur im Shader), darüber die bisherige Gestalt (jetzt auch bei
  Kindern, Räubern, Hirte und Gasthaus ein Netz). Übergang 0,45 s als Bildpunktmuster, das beide Stufen zusammen genau
  einmal deckt, 2 m Spielraum an den Grenzen; höchstens vier volle Figuren und vier Stoffsimulationen (einfach: zwei,
  niedrig: drei), höchstens 8 bis 14 mittlere. Zahl der Bewohner und Sichtweiten unverändert.
  Grenzen je Person (Netze = Zeichenaufrufe ohne Schatten; Schatten nur bis 15 m): nah höchstens 6 Netze und auf
  hoch / mittel / niedrig / einfach höchstens 11 834 / 9 878 / 7 804 / 6 114 Dreiecke (Grenze der Spielfigur 14 000 /
  12 000 / 9 000 / 7 000), mittel 1 Netz und 6 114, fern 1 Netz und 2 468 Dreiecke. Gesamtsicht im Dorf (zwischen Kindern,
  Alter und Bäuerin, vier volle und sieben mittlere Figuren): mittel 108 → 103 Zeichenaufrufe, 578 000 → 584 000 Dreiecke;
  hoch 124 → 129, 834 000 → 881 000. Bildrate im Wechsel mit und ohne die neuen Figuren an derselben Stelle (je 3 × 5 s):
  niedrig −1,5 %, mittel −4,9 %, hoch −0,6 % (Grenze 15 %). Bau einer Figur im Testbrowser 5 bis 12 ms (nah) bzw. 10
  bis 25 ms (mittel), höchstens eine je Bild; ob das auf dem iPad als Ruck spürbar ist: ungeprüft.
  9.5 Durchdringung je Haltung (Ecken des Gewands mit der Verformung des Shaders gegen Ober- und Unterschenkel und Arme,
  Kapseln mit 85 % des Halbmessers, ohne die Gelenkkugeln an Hüfte und Schulter): Gehen in Kotte und im Kleid,
  Arbeiten (Schmied), Sitzen, Stehen je 0 Ecken tiefer als 5 mm (je 14 Bilder). Für das Sitzen biegt sich das Gewand
  der Personen jetzt mit Ober- und Unterschenkel (vorn über den Schoß, die Rückseite hängt am Sitz) und drückt sich aus
  den Oberschenkeln heraus (Shader `stoffSitzen`; vorher lagen die Oberschenkel bloß auf dem Rock); die Simulation des
  Saums ruht im Sitzen. Bei der Spielfigur bleibt dieser Anteil 0. Entsorgen: sechs Wechsel nah/fern, 49 Figuren
  gebaut und entsorgt, Geometrien gleichbleibend 211, Texturen 46. Konsole auf allen Stufen ohne Fehler.
  Spielfigur unverändert: Prüfsummen aller Netze (Ecken, Farben, UV, Materialien) vor und nach R8 gleich, 19 bzw. 17
  Netze in Standard- und Knappenausstattung auf hoch, mittel und einfach; Bildvergleich in der Ruhehaltung innerhalb
  der Abweichung zweier Läufe des alten Stands (Wind, Stoffsimulation). Bild `r8-spielfigur.jpg` (je vorher, nachher).
  Bilder `r8-nah.jpg` (neun Personen nah), `r8-stufen.jpg` (eine Person in 6, 20, 32 und 60 m), `r8-mimik.jpg`
  (neutral, Mund, Brauen, Lächeln).
  Kodex: „Tuch, Rise und Zöpfe“ (ungeprüft); „Tracht im Weiler“ bleibt.
  Ergebnis `tests/x-rueckmeldung.mjs` (R8): 18 von 18.
  Gesamtlauf nach R8 (`tests/alle.mjs`: Nachweise und 31 Testdateien, 4 von 32 Läufen rot): rot waren (1) `x-kodex`: der neue Eintrag hatte 73 statt
  höchstens 60 Wörter (gekürzt auf 51, danach 43 von 43); (2) `x-rueckmeldung` R4 „Zweite Hand am Stiel“: 20,7 mm statt
  höchstens 20 mm, weil die Faust der neuen Figuren seitlich am Unterarm sitzt; das Greifen der Bewohner verschiebt das
  Ziel jetzt um diesen Versatz und rechnet den Arm zweimal nach (danach 0,0 mm; über 400 zufällige Ziele im Median
  0,0 mm, 99 % unter 1,4 mm); (3) `x-rueckmeldung` R7 „Sprünge bei Gras, Kräutern und Büschen“ im Galopp 0,172 statt
  höchstens 0,158: Die Messung schwankt zwischen Läufen; der Stand vor R8 (9a31c54) ergab in Wiederholungen 0,144 und
  0,161, der Stand nach R8 0,172, 0,172, 0,156 und allein gemessen 0,144. Die gezählten Flecken liegen am Ort (20, 55)
  am Schattenrand eines Baums im Übergang zur Bildtafel und hängen von der Windstärke des Laufs ab; R8 ändert weder
  Pflanzen noch Bäume noch Licht. Der Test bleibt unverändert (zeitabhängig wie die Kehrtwende in `stufe3b`, siehe
  Etappe F). Die Gestalten der Bewohner liegen jetzt in der Gruppe `bewohner-personen`, damit Messungen ohne Menschen
  im Bild sie wie die Bewohner ausblenden; (4) `x-tiere` „Schafe streicheln“: ein Rind stand näher (bei Wiederholung
  28 von 28; trat schon vor dem Mega-Auftrag gelegentlich auf); (5) die zwei bekannten Prüfungen aus R2 (siehe Offene
  Fragen, Werte unverändert). Alle übrigen Dateien bestanden. Angepasster Test: `tests/x-figuren.mjs` „ein gemeinsames
  Material“ heißt jetzt „ein gemeinsames Shaderprogramm“ (9.4 verlangt je Person eine eigene Überblendung und damit ein
  eigenes Material; geprüft wird, dass alle Körpernetze ein Programm teilen).

- N1 Herbstlaub (Mega-Auftrag N1.1 bis N1.4). Befund nachgestellt: Die fallenden Blätter entstanden unabhängig von der
  Krone (ab einem Herbstanteil von 0,15 je Sekunde 8 nahe der Kamera, im Wind mehr, bis zum Winter), 0,26 bis 0,4 m groß,
  in festen Herbstfarben auch bei noch grüner Krone, bis 48 zugleich; am Boden gab es nur eine Tönung des Waldbodens nach
  der Jahreszeit, unter einzelnen Bäumen nichts, und sie verschwand im Winter.
  Gemeinsames Modell `src/umwelt/laub.js` (Stellschrauben `CONFIG.laub`): Laubmenge je Baum 0 bis 1 aus dem Jahreslauf mit
  eigenem Zufallswert des Baums, der jetzt als Attribut an die Grafikkarte geht (Krone, Fernstufe, fallende Blätter und
  Laubschicht rechnen gleich; vorher ein Zufallswert aus dem Standort im Shader). Krone: färbt sich im ersten Teil des
  Herbsts je Art (Apfel gelbgrün bis gelb und rötlich, Eiche gelbbraun, Buche orange bis kupfern; Nadelbäume
  unverändert) und wird danach Karte für Karte licht; am Herbstende ist jeder Laubbaum kahl. Fallende Blätter: je Baum
  so viele, wie sein Laubverlust gerade wächst (90 über den ganzen Laubfall, im Wind bis 1,4-fach, je Baum mit eigener
  Phase), in der Farbe, die seine Krone gerade trägt, 0,17 bis 0,27 m, höchstens 10/18/26 zugleich, nur an Bäumen bis
  30 m um die Kamera; der Laubverlust kommt aus dem Jahreslauf, nicht aus den Grafikwerten. Laubschicht: Was die Krone
  verliert, liegt am Boden (Krone + Boden = 1); unter den nächsten 12 („niedrig“) bzw. 24 Laubbäumen tönt der
  Bodenshader eine Fläche nach dem Kronenhalbmesser (1,15-fach), dicht nach dem Laubverlust, obenauf auch auf Hof,
  Sand und Wegsaum; dazu der Waldboden als Ganzes. Bis 40 m um die Figur liegen einzelne Blätter (0,08 bis 0,14 m, ein Netz
  mit Instanzen, die nächsten Bäume zuerst; höchstens 600/1800/3500/6000 je Stufe; „einfach“ ohne Bodentönung). Winter:
  Der Schnee deckt die Schicht. Frühling: Knospen am kahlen Gezweig, die Schicht taut dunkel und nass heraus und vergeht
  bis zum Sommer, der Baum treibt mit jungem Grün aus. Rascheln beim Gehen durch Laub (Lautstärke nach Tempo, zu Pferd
  dumpfer, bei Regen und nassem Boden leiser; prozedural im Kurzton-Modul).
  Ergebnis `tests/x-umwelt.mjs` (N1, neu): 14 von 14. Krone + Boden = 1 über 205 Werte (Abweichung 0); Laub an der Krone
  über den Herbst in Fünfteln 1,00 → 1,00 → 0,89 → 0,39 → 0,03 → 0,00; Halbmesser der Schicht zu dem der Krone über 400
  Bäume Korrelation 1,0000; Farbe der fallenden Blätter gegen die Krone je Art (Apfel 22, Eiche 592, Buche 489 Blätter in
  drei Abschnitten des Herbsts) Abweichung unter 10⁻⁷; Größe 0,17 bis 0,27 m; am Herbstende 3500 Blätter, alle im Kreis
  einer Krone, Dichte unter dem Baum 1,0, auf freier Wiese 0; Winter mit Schnee 0 Blätter sichtbar bei Menge 1;
  Frühling Knospen 0,74 bei kahler Krone, Nässe 0,45, beim Austrieb Krone 0,94 und junges Grün 0,47, im Sommer 0;
  Neu legen der Schicht im Wald auf „hoch“ 5,1 ms (alle 1,5 s oder nach 6 m Weg); Rascheln Gehen 0,29, Sprint 0,36, bei
  Regen 0,16, Pferd dumpf 0,6; Kodex „Laubfall“ (ungeprüft). Bildreihe `experiment/notizen/mega-bilder/n1-laub.jpg`
  (Sommer, Herbstanfang, Herbstmitte, Herbstende, Winter, Frühling am Apfelbaum im Dorf; Wald in der Herbstmitte).
  Kosten beim Zeichnen (`werkzeuge/zeichenzeit.mjs`, in einer Sitzung im Wechsel je Bild): Sommer im Wald +1 %; Herbstmitte
  im Wald Schleife der nahen Bäume +1 % („niedrig“) bzw. +5 % („mittel“), liegende Blätter etwa 1 %, Dorfmitte zusammen
  +4 bis +9 %. Die Waldstreu im Herbst gab es schon vorher; neu liegt sie im Winter (ohne Schnee) und im Frühling.
  Angepasste ältere Prüfung: `tests/x-gelaende.mjs` „die Laubtextur wird erst jetzt geladen“: Seit N1.2 e liegt Laub vom
  Herbst bis ins Frühjahr, das Spiel beginnt Anfang Mai mit Resten vom Vorjahr, die Textur ist darum schon vor dem
  Herbst geladen; geprüft wird, dass sie im Herbst geladen ist. Nach den Änderungen bestanden: `stufe2` 44/44, `x-wald`
  20/20, `x-kodex` 43/43, `x-himmel` 23/23 (fallendes Laub 13 Blätter in 6 s), `x-dickicht` 15/15, `x-klang` 44/44,
  `x-fehler` 34/34, `x-dorf-optik` 31/31, `x-gelaende` 18/18, `x-tiere` 28/28.

- N2 Regen, Pfützen, Matsch und Ton (Mega-Auftrag N2.1 bis N2.6). Befund nachgestellt: Stufe 2 führt Bodennässe und Matsch
  als je einen Wert für die ganze Welt (CONFIG.wetter: Zunahme mit dem Regen, Trocknen nach Zeit, Sonne und Wind). Der
  Bodenshader dunkelte damit alles gleich ab, Matsch und Pfützen gab es nur auf Hof und Wegsaum nach festen Schwellen, der
  Weg wurde grau statt braun: Mittelfarbe eines Wegstücks an derselben Kamerastelle (bedeckt) bei Nässe 0 / 0,5 / 1
  vorher 86,7/68,5/26,1 → 60,9/47,1/23,6 → 38,4/29,1/22,8 (Rot zu Blau 3,32 → 1,68). Die Bewegung kannte nur „Matsch ja oder
  nein“ für alle weichen Böden ab Matsch 0,45, die Spurtiefe nur die Nässe des Wetters.
  Aufgebaut auf Stufe 2 (nichts doppelt): Örtliche Verteilung in `src/umwelt/naesse.js` (dieselben Formeln im Spiel und in
  den Shadern, Stellschrauben `CONFIG.naesse`): Nässe und Matsch an einer Stelle = Wert des Wetters × Faktor des
  Untergrunds (Weg 1,35, Hof 1,3, Wiese 0,95, Waldboden 0,8, Sand 0,6) × (1 + 0,5 · Mulde); die Mulde (−1 Kuppe … 1 Mulde)
  und ein Pfützenfeld (Mulde, ebener fester Boden, Flecken) stehen je Eckpunkt im Gelände und im Wegenetz. Pfützen stehen,
  wo das Pfützenfeld über einer Schwelle liegt, die mit der Nässe sinkt (wachsen mit der Regendauer, schrumpfen beim
  Trocknen), bei Starkregen auf Wegen tiefer (Abschnitte stehen flach unter Wasser); vor Türen und an Traufen steigt das
  Pfützenfeld (Dorf, N2.3). Shader: Matsch bis 92 % auf Weg, Wegsaum und Hof, auf der Wiese nur an kahlen Stellen, mit
  eigener Farbwelt (warmes Braun auf der Matschtextur, Glanz als Licht der Sonne, Rillen, Wasserlinsen); nasse Erde dunkler
  (nassDunkel 0,15/0,42 statt 0,12/0,34) und brauner (nassBraun); Regenringe in Pfützen (klein, nur aus der Nähe); die
  Spiegelung der Pfützen bleibt; Pfützen und Feinheiten nur im Umkreis der Kamera (niedrig 30 m, mittel 50 m, hoch 80 m).
  Bewegung: Matsch stuft die vorhandenen Werte ein (`CONFIG.untergrund.arten.matsch` anteilig zwischen Matsch 0,2 und 1),
  tiefe Pfützen wirken wie Flachwasser ihrer Tiefe, flache nicht; der stärkere Widerstand gilt; Haftung nach der Nässe der
  Oberfläche (auch auf Kuppen nass). Hof zählt jetzt zu den Böden, die matschig werden. Spuren tiefer nach örtlicher Nässe.
  Ton (Erweiterung `nassboden`, prozedural): Schmatzen im Matsch (Dichte und Tonlage nach Matsch, Lautstärke nach Tempo),
  Platschen mit Spritzern (0/3/6/10 je Tritt) und Ring in Pfützen, helles Klatschen auf nassem Fels und Pflaster bei Regen,
  das Pferd dumpfer; der trockene Grundklang tritt auf nassem Boden zurück. „einfach“: Abdunklung wie bisher, dazu höchstens
  sechs große Pfützenflächen an den nassesten Stellen um die Figur.
  Ergebnis `tests/x-umwelt.mjs` (N2): 13 von 13. Nässe bei Dauerregen nach 0,2/0,4/0,6 h: Bodennässe 0,34/0,67/1,00, Weg
  0,41/0,82/1,00, Wiese 0,33/0,65/0,97, Mulde 0,48/0,96/1,00, Kuppe 0,19/0,38/0,56; nach 0,6 h Sonne 0,73, nach 4,8 h 0.
  Wegfarbe nachher bei Nässe 0 / 0,5 / 1: 86,7/68,5/26,1 → 62,4/43,4/10,9 → 50,9/32,8/6,4 (Helligkeit −49 %, Rot zu Blau
  3,32 → 7,99), Matschanteil 0 → 0,85 → 0,93. Pfützenfläche über dem Dorf bei Nässe 0,3/0,5/0,7/0,9/Gewitter 1, danach
  0,75 und 0,5: 0/0/0,2/0,8/11,0 %, 9,7 %, 0 %. Tempo auf dem Weg trocken / halb nass / Matsch 4,74 / 3,62 / 3,36 m/s;
  Spurtiefe beim Gehen trocken 0, halb nass 77 mm, Matsch 81 mm (Kettenhemd). Ton: 6 Schritte im Matsch alle mit
  Schmatzen oder Platschen, Klatschen nur im Regen (4/0), Pferd dumpf. Im Haus bei Starkregen keine Nässe, kein Klang,
  keine Spuren. Vor der Tür erste Pfütze bei Bodennässe 0,78, 6 m weiter keine bis 1,0. Kodex „Wege im Regen“ (ungeprüft).
  Bildreihe `experiment/notizen/mega-bilder/n2-regen.jpg` (trocken, leichter Regen, starker Regen, danach; schräg und nah).
  Kosten beim Zeichnen (`werkzeuge/zeichenzeit.mjs`): trocken gegenüber dem Stand nach N1 0 bis 4 %; bei Starkregen mit
  vollem Matsch gegenüber trocken in derselben Sitzung Dorfmitte „niedrig“ +10 bis +15 %, „mittel“ +29 % (Wald +3 bis
  +10 %), davon Pfützen nach der Begrenzung auf den Umkreis kaum noch; das meiste kostet die Nässe selbst.
  Nach den Änderungen bestanden: `stufe2` 44/44 (nach der Haftung nach der Oberfläche ohne Teständerung), `stufe1b` 84/84,
  `x-gelaende` 18/18, `x-himmel` 23/23, `x-klang` 44/44, `x-wasser` 22/22, `x-uebergaenge` 16/16, `x-tiere` 28/28.

- N3 Dorfkirche und Pfarrer (Mega-Auftrag N3.1 bis N3.4). Befund: Die Kirche (Kennung `kapelle`, Name „Kirche“,
  Chorturmkirche der Etappe M6) hatte Kalkputz, gemalten Vorhangsockel, ein Ockerband, Weihekreuze, Wandbank, Taufstein,
  Triumphkreuz und Blockaltar mit Tuch, Kreuz und zwei Leuchtern; einen Pfarrer gab es nicht.
  Recherche mit Websuche: `experiment/notizen/kirche-recherche.md` (Fundstelle, Aussage, Verwendung, Status je Stück).
  Innenraum (`src/dorf/kirche.js`, Malerei `src/dorf/kirchenmalerei.js`, aufgerufen aus `baueKirche`): Bildatlas
  1024 × 1024 und Bandatlas 256 × 64, prozedural gemalt in der Palette romanischer Wandmalerei (Ocker, Rotocker, Grüne
  Erde, Kalkweiß, Schwarz, wenig Blau): je Langhauswand vier Bildfelder zwischen den Weihekreuzen (Figuren mit Nimbus,
  Gesten, Bauwerk, Rahmen), über dem Triumphbogen Kreuz im Medaillon mit zwei Engeln, über dem Portal eine thronende
  Gestalt in der Mandorla zwischen zwei Reihen, im Chor Apostel unter Bögen, in der Apsis Apostelreihe und Mandorla in der
  Halbkuppel; Mäanderfries unter der Decke, Zickzackbänder um Triumphbogen, Apsisbogen und Fenster. Chorschranke aus Holz
  mit geschnitzten und bemalten Bögen (Durchgang 2 m), geschnitzter Vorsatz am Altar (fünf Bögen mit Gestalten),
  Messbuch auf Kissen, zwei eiserne Standleuchter, Öllampe an der Kette (Unterkante 2,62 m), Weihwasserbecken an der Tür,
  Sakramentsnische mit Holztür und Eisenbändern, Reliquienkasten in Hausform auf einer Konsole, Wachsgaben an einer
  Stange, Truhe der Messgewänder. Kerzen und Öllampe flackern (ein Netz), Licht aus dem Vorrat der Feuerlichter (neu:
  `dorf.lichtquellen`, ohne Wärme und Rauch; nur für wen in der Kirche ist). Weihrauch: Wölkchen je Stufe 6/10/16/22,
  steigen bis unter die Decke, ziehen bei offener Tür mit 12 % des Winds.
  Pfarrer (`src/daten/kirche.js`, Bewohner `pfarrer` in `src/daten/dorf.js`, erfunden: Folkmar, 54, Bauernsohn, bei
  Mönchen gelernt, vom Grundherrn eingesetzt): aus dem Figurbau R8 mit Tonsur (Haarkappe und Büschel am Wirbel offen),
  knöchellanger Kotte (`gewand: 'lang'`) und Mantel als Überkleid in gedeckten Farben; zur Messe Albe (Leinen),
  Zingulum, Amikt mit Parura, Stola (Enden mit Borte und Fransen auf der Albe), Manipel (hängt lotrecht am linken
  Unterarm) und Glockenkasel mit Stab vorn, Gabelkreuz hinten, Hals- und Saumborte als Textur (`src/figur/paramente.js`).
  Die Kasel ist für die Stoffsimulation ein geschlossener, an den Seiten geraffter Mantel (`tuch.js`: Ring, Höhe je
  Winkel). Farbe nach dem Kirchenjahr (Weiß, Rot, Schwarz, Grün). Gewandwechsel als weiche Überblendung der Gestalt
  (`figurbau`: `m.personVersion`), Vorrang für volle Figur und Stoffbewegung. Neues Pfarrhaus südlich der Kirche (begehbar).
  Tagesplan (`alltag`): Gebet kniend vor dem Altar (5, 15, 17.8 Uhr), Gang durchs Dorf, Läuten 8.4, Ankleiden, Messe
  8.7 bis 9.65, Auskleiden, daheim, Bett. Messe (`src/erweiterungen/dorfkirche.js`): Verneigung, Weihrauch mit Rauchfass,
  Gebet mit erhobenen Händen, Wandlung mit Hostie, Segen zur Gemeinde gewandt, dann wieder Gebet; Abbruch bei Sprung der
  Uhr, Zeitraffer oder Laden. Am Sonntag (jeder siebte Spieltag ab Tag 1) und an Festen ruft das Läuten die Gemeinde
  bis zum Ende der Messe. Gespräch: drei bis vier Sätze, dazu „Segen“ und „Rat“ (Daten `GESPRAECHE`); zwei Aufträge
  („Wachs für die Altarkerzen“: Mechthild bitten oder Wachs kaufen, Ende mit Lohn oder als Gabe; „Wasser für den
  Taufstein“: Brunnen oder Gertrud). Kodex „Dorfkirche“ (Rekonstruktion), „Der Pfarrer“ (erfunden), „Messgewänder“
  (Rekonstruktion).
  Ergebnis `tests/x-umwelt.mjs` (N3): 25 von 25, zweimal hintereinander. Kopffreiheit Kirche kleinste 2,31 m (997 Punkte),
  Pfarrhaus 2,16 m (156 Punkte); von der Tür bis vor den Altar begehbar. Gewandwechsel in beide Richtungen über 13 Bilder
  (größter Schritt 0,074 der Überblendung, gleiche Lage beider Gestalten, Muster ergänzen sich). Durchdringung (Maß wie
  R 3.2 an den gezeichneten Ecken, dazu Gewand gegen Bein und Arm wie R 9.5): Alltag Stehen, Gehen, Knien; Messe Stehen,
  Gehen, Gebet, Wandlung, Weihrauch je 0 Ecken unter 1 cm (kleinster Abstand 1,0 bis 1,9 cm). Messe am Sonntag: Läuten,
  Gemeinde kommt, alle Abschnitte, 16 Weihrauchwölkchen, Rauchfass, Hostie, Drehung zum Segen 180°, Kerzen und Licht;
  Abbruch sauber, reguläres Ende ohne Abbruch. Gespräch mit Auftrag, Segen und Rat. Kontaktbogen
  `experiment/notizen/mega-bilder/n3-kirche.jpg`.
  Nachbesserungen aus den älteren Tests: Rauchfass in einem Netz (der Pfarrer zählte drei Netze zu viel); Zuweg
  `zuweg-pfarrhaus` vom Platz vor der Kirche an ihrer Südwand entlang zur Pfarrhaustür (8.3: Weg zu jeder Tür, Aufweitung
  1,91 m); Grund unter Wasser wieder mit der Abdunklung von vor N2.6 (`CONFIG.boden.bettDunkel`, ohne Braun): N2 hatte
  das Bachbett mit abgedunkelt, Streuung Bach 21,4 → 18,9 (8.1 knapp rot), danach Teich 12,6 / Bach 21,4 wie nach R7.
  Angepasste ältere Prüfungen (Anforderung durch N3 geändert): `x-rueckmeldung` 9.2 (der Pfarrer trägt nach N3.3 die
  knöchellange Kotte des Klerikers; geprüft: Männer knielang, Pfarrer ab 0,4 der Größe) und 9.4 (Mantel bzw. Kasel sind
  Stoffsimulationen, das Manipel hängt frei; diese Teile des Pfarrers zählen gesondert, höchstens zwei; die übrigen
  Netze wie bisher höchstens 6); Zahlen der Häuser, Türen, Betten, Sitze, Truhen, Läden, Innenräume, Bewohner, Rollen
  und Aufträge um das Pfarrhaus und den Pfarrer erhöht in `stufe4a`, `x-alltag`, `x-dorf-optik` (dazu die Zeichenaufrufe
  „einfach“ am Messort am Kirchplatz um die Innenräume von Kirche und Pfarrhaus: ZUWACHS + 5), `x-figuren` (neun
  Bewohner, sieben Rollen, Kopf „ohne“, langer Rock mit Kniegelenk), `x-haeuser` (11 Gebäude), `x-auftraege` (6 bis 10
  Aufträge). Nach den Änderungen bestanden: `stufe4a` 44/44, `x-alltag` 24/24, `x-dorf-optik` 31/31, `x-figuren` 21/21,
  `x-haeuser` 27/27, `x-auftraege` 42/42, `x-kodex` 43/43, `x-taetigkeiten` 47/47; `x-rueckmeldung` 161 von 162 (Teile
  R4, R7, R8 nach den Nachbesserungen 49 von 50): rot bleibt 8.2 „Sprünge bei Gras im Galopp“ mit 0,172 (Grenze 0,158),
  die bekannte Schwankung dieser Messung (schon bei R8 0,144 bis 0,172 im selben Stand; N3 ändert keine Pflanzen).
  Im Endlauf schwankte „Durchdringung Messe: Stehen“ (9 mm, dann 0 mm statt mindestens 10 mm). Nachgestellt: Wechselt der
  Pfarrer gleich nach dem Knien ins Messgewand, entsteht die Kasel, während er noch aufsteht, und bleibt vorn in Kniehöhe
  bis 2 cm im Gewand hängen. Behoben: Ein Stoff, der beim Knien oder Aufstehen entsteht, legt sich nach dem Aufstehen
  einmal neu um die Figur (`figurbau`); Abstand der Kasel über Albe und Stola jetzt `CONFIG.figurdetail.tuch.stolaAbstand`
  11 mm (vorher 8). Nachgestellte Folge danach dreimal ohne Befund (kleinster Abstand 18,1 mm); `x-umwelt` N3 danach
  zweimal 25 von 25.

- N4 Getreide mit Schneise (Mega-Auftrag N4.1 bis N4.7). Befund nachgestellt: Der Bestand bestand aus Karten (700/1300/2000
  je Stufe, 2,2 m breit, Alpha-Test) über dem farbigen Boden; zwischen den Karten lag überall der Boden frei (Lochmuster),
  auf „einfach“ gab es nur den gefärbten Boden. Gehen und Reiten durch das Korn hinterließen nichts; die Abdrücke lagen
  in der Mitte der gewölbten Streifen bis 0,2 m unter der Ackeroberfläche (die Füße folgen dem Gelände, der Streifen
  liegt darüber) und waren dort unsichtbar.
  Bestand (`src/erweiterungen/dorfflur.js`, Stellschrauben `CONFIG.dorfoptik.flur`): Über jedem Getreidestreifen eine
  Deckfläche in 0,86 der Halmhöhe mit Ähren als Muster (je Zelle von 4,5 cm eine Ähre mit eigener Lage und Richtung,
  zwei versetzte Lagen, in der Ferne Mittelwert statt Flimmern; auf „einfach“ eine Lage), an allen Rändern eine Schürze
  bis zum Boden; unter 0,25 m Halmhöhe liegt sie im Boden und steigt danach ungleichmäßig auf. Windwellen als helle
  Bänder; Nässe dunkelt, Schnee legt sich darauf. Um die Kamera Büschel aus drei gekreuzten Karten (Halmbild, auf
  „einfach“ gezeichnete Halme), an der Welt fest verteilt, je Stufe Umkreis/Abstand/Höchstzahl 4 m/0,55 m/160,
  6/0,5/520, 10/0,4/2100, 13/0,36/4100; zum Rand des Umkreises sinken sie in die Deckfläche, an der Kamera ebenso.
  Höhe, Farbe, Jahreslauf (Sommer- und Wintergetreide, Stoppeln, Garbenhocken, kahle Erde) und Wind der Karten bleiben.
  Schneise: Wer durch stehendes Korn (ab 0,35 m) geht, schleicht, sprintet oder reitet, legt Stücke (Anfang, Ende,
  Breite) in einen Ringpuffer (600); Breite aus den Kollisionsgrößen: Figur 2 × 0,28 + 0,04 = 0,6 m, Pferd 2 × 0,48 +
  0,04 = 1,0 m; Bewohner, Kinder und Tiere ebenso. Die Stücke werden in eine Maske über die Flur gerastert (0,2 m,
  Stärke und Laufrichtung; geändert werden nur die betroffenen Zeilen, höchstens alle 0,15 s). Deckfläche und Karten
  sind dort ausgespart (unregelmäßiger, weicher Rand), die Büschel legen sich schräg in Laufrichtung bis 20 % ihrer
  Höhe, zur Mitte hin nach außen und kürzer (dort tritt der Fuß, die Abdrücke bleiben frei), der Boden zeigt liegende,
  heller glänzende Halme in Laufrichtung. Kein Wiederaufrichten (ungeprüft, `aufrichten` entfällt); Ernte und Winter
  leeren die Schneise. Abdrücke: `spuren.setzeBoden` legt sie auf die gewölbte Ackeroberfläche (alle Streifen, auch
  Brache und Winter), sie altern wie alle Abdrücke. Rascheln je Tritt im stehenden Korn (`kurzton.rascheln`), Stärke
  mit dem Tempo, zu Pferd lauter, nass dumpfer, in schon gelegten Halmen leiser. Spielstand: die jüngsten 240 Stücke in
  Kurzform (10 Zeichen je Stück, höchstens etwa 2,4 kB), `SPIELSTAND_VERSION` 7; alte Stände laden ohne Schneise. Kodex
  „Stehendes Korn“ (ungeprüft). Tempo und Ausdauer bleiben unverändert, die Kollision der Streifen bleibt flach.
  Ergebnis `tests/x-umwelt.mjs` (N4): 12 von 12. Sichtbarer Boden bis 15 m im reifen Korn aus Ego- und Schulterkamera
  auf allen vier Stufen 0 % (Bewuchs 61 bis 72 % des Bilds). Schneise Figur 23,6 m (leicht pendelnd, 1,3 m seitlich):
  Breite 0,63 m (0,60 bis 0,68), Halmhöhe im Kern 20 %, folgt dem Weg auf 100 % der Lagen, 1,6 m daneben steht alles;
  Pferd (Trab) 30,7 m: Breite 1,02 m. Im Bild senkrecht von oben (gezeichnete Halme): Kern 2,3 % (Figur) bzw. 3,7 %
  (Pferd) der Umgebung, Breite unter halber Höhe 0,64 m bzw. 1,0 m. Abdrücke: 19 der Figur und 52 des Pferds, alle bzw.
  51 in der Schneise, 5 mm über der Ackeroberfläche. Rascheln (Stärke): Schleichen 0,24, Laufen 0,76, Sprint 1,03,
  Trab 0,84, nass dumpf 0,70, in der eigenen Schneise 0,44. Spielstand: 8 Stücke in 108 Zeichen, nach Export und Import
  gleich (Abweichung der Maske 0); Stand der Version 6 lädt ohne Fehler. Ringpuffer: 750 Stücke, 600 bleiben, die Fläche
  der ältesten steht wieder. Ernte, Winter und Frühling ohne Schneise, im Sommer wieder. Flur je Stufe (Aufrufe/Dreiecke
  samt Schatten): einfach 4/40 342, niedrig 5/43 020, mittel 6/65 350, hoch 6/73 398 (Grenzen `flur.budget`: 6/45 000,
  7/55 000, 8/80 000, 8/90 000). Zeichenzeit im Getreide (Messort neu `flur`, Testbrowser, Median aus 15): Büschel
  einfach +4 %, niedrig etwa +9 bis 27 %, mittel etwa +25 %, hoch etwa +30 %; an Dorfmitte, Wald und Fluss sind keine
  Büschel tätig. Kontaktbogen `experiment/notizen/mega-bilder/n4-getreide.jpg` (Sommer, Herbst, Winter, Ernte, Pferd,
  Schulter, Ego, von hinten, Abdrücke, Luftbild, „einfach“).
  Angepasste ältere Prüfungen (Spielstand jetzt Version 7, verlangt in 0.7): `stufe1` „Automatisches Speichern“ und
  `stufe1b` „Nach dem Neuladen …“ prüfen Version 7 statt 6; `x-figur-f` „Regler stehen im Stand“ prüft „ab Version 6“;
  `x-dorf-optik`: die Flur hat zwei Netze mehr (Deckfläche, Büschel), und auf „einfach“ zählt die Deckfläche am Messort
  als ein Zeichenaufruf mehr (N4.2 verlangt sie auf allen Stufen; ZUWACHS + 1).
  Nach den Änderungen bestanden: `x-dorf-optik` 31/31, `x-haeuser` 27/27, `x-uebergaenge` 16/16, `stufe1` 161/161,
  `stufe1b` 84/84, `stufe2` 44/44, `x-klang` 44/44; `x-figur-f` 44/46 mit den zwei aus R2 bekannten Prüfungen
  (Werte unverändert: 2,05 mm/s; Gitter im Trab 20,8 mm, im Galopp 9,5 mm).

- N5 Choräle und Gesang in den Kirchen (Mega-Auftrag N5.1 bis N5.8). Ausgangslage nachgestellt: eine Melodie (Salve
  Regina) abends 18 bis 18,75 Uhr, ohne Text, eine Stimme, erzeugt in der Spielschleife. Beim Abgleich der Quellen fiel
  ein Lesefehler des Werkzeugs auf: Noten mit Auflösungszeichen (b'!) fielen weg; das Salve Regina hat jetzt 231 statt
  227 Töne wie die Quelle.
  Stücke: 17 neue, zusammen 18 (Datierung, Fundstellen und Status je Stück: `experiment/notizen/choral-recherche.md`).
  Aus `eRgo35/graduale-romanum` (CC0, gabc und LilyPond, unverändert): Asperges me II, Vidi aquam, Kyrie I (Lux et
  origo), Gloria I, Sanctus I, Agnus Dei I, Kyrie IX (Cum jubilo), Gloria IX, Gloria XI, Sanctus XI, Alma Redemptoris
  Mater, Ave Regina caelorum, Regina caeli. Aus dem GregoBase-Abzug `bacor/gregobasecorpus` (CC0): Alleluia Pascha
  nostrum, Terra tremuit (Offertorium), Veni Creator Spiritus, Ave maris stella. Ältester Ansatz laut den Angaben
  9./10. bis 12. Jahrhundert, Regina caeli um 1200; nichts nach 1250. Was nur nach der Angabe des Graduale datiert ist,
  steht im Kodex als ungeprüft. Nicht aufgenommen: Te Deum (gehört zur Matutin), Credo I (für die Dorfmesse zu lang),
  Kyrie und Gloria VIII, Kyrie XI und XVII, Agnus Dei XI, Credo III (alle nach 1250 datiert). Aufnahmen: keine
  (Commons und Internet Archive gesperrt, Lizenz je Aufnahme hier nicht prüfbar); die Stimme bleibt erzeugt.
  Dieselbe Pipeline erweitert: `werkzeuge/musik/ly-zu-daten.mjs` liest LilyPond und gabc (eigener gabc-Leser für die
  vier Stücke ohne LilyPond; auf den 14 Stücken mit beiden Fassungen gleiche Tonfolgen) und schreibt Töne, Silben,
  Text, Kurzübersetzung und Datierung nach `src/daten/musik.js`; 18 Nachweise in `quellen/nachweise/musik.json`,
  `npm run nachweise` grün (103 Einträge, 172 Dateien); Quellen und Lizenzen in `quellen/musik/LIESMICH.md`.
  Text (N5.4): Jede Silbe der Notation wird als Vokal gesungen (Formanten a, e, i, o, u), mit angedeuteten Konsonanten
  am Silbenrand (Nasal, Zischlaut, Reibelaut, Verschluss, l, r, Gleitlaut), tiefpassgefiltert wie bisher. Gemessen:
  i gegen a im Band 2,0 bis 2,4 kHz 8,1-fach, a gegen i bei 0,6 bis 0,8 kHz 4,2-fach; Zischlaut am Silbenanfang
  7,3-fache Änderungsenergie; Nasal 0,36 der Höhen. Ob die Konsonanten überzeugend klingen, lässt sich nur hören
  (ungeprüft); `CONFIG.musik.stimme.konsonanten: false` lässt nur die Vokalfärbung. Lateinischer Text und kurze
  Übersetzung je Stück in den Daten und im Kodex (14 Einträge, je Text einer, siehe unten).
  Anlässe (Daten `src/daten/kirchenmusik.js`): Dorfkirche, Messe des Pfarrers an Sonntagen und Festen 8,4 bis 9,75
  Uhr nach dem Kirchenjahr: Osterzeit Kyrie I, Gloria I, Alleluia, Offertorium; Pfingsten Vidi aquam, Kyrie I, Gloria
  I; Marienfeste (Lichtmess, Mariä Himmelfahrt) Asperges, Kyrie IX, Gloria IX; Advent und Fastenzeit Asperges, Kyrie
  IX, Sanctus XI (ohne Gloria); übrige Sonntage Asperges, Kyrie IX, Gloria XI. Danach bis 10,3 Uhr Regina caeli
  (Osterzeit), Ave Regina (Lichtmess), Alma Redemptoris Mater (Mariä Himmelfahrt); abends Veni Creator (Pfingsten),
  Ave maris stella (Marienfeste); 18 bis 18,75 Uhr Salve Regina wie bisher. Stadtkirche (für ST7 vorbereitet):
  morgens, zur Messe (in der Osterzeit mit Sanctus und Agnus Dei), mittags und abends, je vier bis fünf Stimmen. Ein
  Stück beginnt nur, wenn es bis zum Ende seines Zeitfensters fertig wird; bricht der Pfarrer die Messe ab, endet der
  Gesang. Zähler je Anlass (`musik.zustand.ausgeloest`).
  Chor (N5.5 b): Vorsänger und Sänger im Einklang; die Sänger setzen am Sternchen der Notation ein, je 15 bis 65 ms
  später, bis ±9 Cent, Formanten ±5 %, Pegel 0,7 bis 0,9; die Spitze jedes Bogens ist auf 0,9 begrenzt.
  Raum (N5.6): drinnen voller Pegel, Nachhall nach Raum (Dorfkirche 1,3 s; Stadtkirche 2,8 s, größerer Raum); draußen
  Mauer und Tür (Tür zu Pegel 0,6 und Tiefpass 1500 Hz, offen 0,9 und 3200 Hz); Reichweite, Regler „Musik“, „Musik
  aus“ und Stummschaltung wie bisher. Singt die Dorfkirche, während der Pfarrer in der Kirche steht, öffnet er den
  Mund nach dem Vokal (a weit, i schmal, an Konsonanten fast geschlossen) und hebt den Kopf leicht (0,06 rad).
  Leistung (N5.7): Die Atembögen entstehen in einem Worker (`src/ton/gesangWorker.js`), einer im Voraus; ohne Worker
  wie bisher sofort. Rechenzeit je Stück (Node auf dem Testrechner, eine Stimme): 0,2 bis 1,0 s, je Bogen höchstens
  0,14 s; Chor mit fünf Stimmen etwa das Vierfache (Kyrie IX 1,7 s, Gloria I 3,3 s, je Bogen bis 0,41 s). Im
  Testbrowser je Bogen im Worker 25 bis 263 ms; der Gesang selbst braucht in der Spielschleife je Schritt höchstens
  1,1 ms (Mittel 0,02 ms). Auf dem iPad ungeprüft.
  Kodex: „Choral“, „Die Messe“, „Das Kirchenjahr“ (Rekonstruktion) und je Gesangstext ein Eintrag (Asperges me, Vidi
  aquam, Kyrie eleison, Gloria in excelsis, Sanctus, Agnus Dei, Alleluia Pascha nostrum, Terra tremuit, Salve Regina,
  Alma Redemptoris Mater, Ave Regina caelorum, Regina caeli, Veni Creator Spiritus, Ave maris stella) mit Anlass,
  lateinischem Text (bei langen Stücken der Anfang), kurzer Übersetzung und Status (9 ungeprüft, 2 umstritten, 3
  gesichert für den Text); freigeschaltet, sobald das Stück zum ersten Mal erklingt.
  Ergebnis `tests/x-umwelt.mjs` (N5): 12 von 12. Osterzeit, Sonntag: Kyrie I 8,42 Uhr, Gloria I 8,70, Alleluia 9,22,
  Offertorium 9,48, Regina caeli 9,77; Werktag ohne Messgesang, abends Salve Regina 18,09; Advent Asperges, Kyrie IX,
  Sanctus XI; Mariä Himmelfahrt Asperges, Kyrie IX, Gloria IX. Der Pfarrer singt in rund 600 Bildern, Mund bis 1, Kopf
  0,06 rad. Pegel drinnen 0,63 ohne Filter; draußen bei geschlossener Tür 12 m 0,31, 25 m 0,19, 45 m 0,06, 65 m
  0,002, 90 m 0 (Tiefpass 1500 Hz), 12 m bei offener Tür 0,47 (3200 Hz). Keine Knackser (größter Rand in 2 ms 0,38 %
  der Spitze, Grenze 1 %). Chor: fünf Stimmen, Versatz 22 bis 54 ms, Spitze 0,90. Kodex: Im Lauf erklangen zehn Stücke;
  genau die acht zugehörigen Einträge sind freigeschaltet. Keine Konsolenfehler. Kontaktbogen
  `experiment/notizen/mega-bilder/n5-gesang.jpg` (Pfarrer still, beim a und beim i, Messe am Altar; Spektrogramme: vorher
  ein Vokal, jetzt Silben, nur Vokale, Chor mit fünf Stimmen).
  Absturz des Testbrowsers in früheren Läufen: Daneben liefen noch zwei ältere Testläufe von mir mit je etwa 3 GB
  Speicher. Dazu kommt ein Befund, der schon am Stand nach Teil R genauso besteht: Simuliert ein Test viele Schritte in
  einem Zug, wächst der Speicher des Testbrowsers um rund 160 bis 180 MB je 100 Schritte (Blink-Speicher, nicht
  JavaScript; der Ton ist es nicht, stumm genauso), freigegeben erst in den Pausen. Im normalen Spielbetrieb mit
  Bildaufbau pendelt er sich nach etwa 50 s bei rund 1,4 GB ein (SwiftShader). Der N5-Test und das Bildskript
  simulieren darum in Abschnitten mit kurzen Pausen. Auf dem iPad ungeprüft.
  Angepasste ältere Prüfungen: `x-oberflaeche` (Salve Regina 231 statt 227 Töne nach der Korrektur des Lesers; der
  Musikteil simuliert in einem Zug und erzeugt darum ohne Worker), `x-kodex` (Obergrenze 90 → 160 Einträge, weil 0.10 f
  und N5.4 Einträge für alles Neue verlangen). Die Messe des Pfarrers endet um 9,75 statt 9,65 Uhr, damit die
  Sonntagsmesse der Osterzeit vier Gesänge fasst. Nach den Änderungen bestanden: `x-oberflaeche` 21/21, `x-kodex` 43/43,
  `x-klang` 44/44, `x-figuren` 21/21, `x-alltag` 24/24, `x-auftraege` 42/42, `x-umwelt` N3 25/25, `x-rueckmeldung` R8
  18/18.

- S1 Recherche und Entwurf (Mega-Auftrag ST4). Recherche: `experiment/notizen/stadt-recherche.md` (18.12., Nachtrag
  19.12.: Torschluss, Markt, Wohnturm) und neu `experiment/notizen/stadtkirche-recherche.md` (Bauform, Turm, Fenster,
  Taufstein, Läuten, Mesner); alle Angaben nur als Trefferauszug, darum ungeprüft. Entwurf mit Begründungen:
  `experiment/etappen/S-stadt.md`; Grundriss `experiment/notizen/mega-bilder/s1-grundriss.jpg`.
  Stadt „Wendelsfurt“ (erfunden) auf der Kuppe östlich des Bachs (Mitte x 218, z −162): Mauerring 132 × 144 m (Umfang
  457 m, 1,6 ha) mit Zinnen, gedecktem Wehrgang, fünf Mauertürmen und drei Tortürmen; Hauptstraße 7 m mit Straßenmarkt
  bis 14 m, Pferdestraßen ab 3,2 m, kleine Gassen 2,6 bis 2,8 m; 82 Gebäude (Kirche als Basilika mit Westturm,
  Gasthaus 13 × 20 m mit drei Geschossen, Schultheiß, Kaufmann, Wohnturm, Klosterhof, Spital, Schmiede, drei Tortürme,
  65 Vorder- und 5 Hinterhäuser), vier Ziehbrunnen, sechs Marktstände, Marktkreuz. Die Häuser entstehen aus dem Plan an
  den Straßen (`src/stadt/plan.js`, gleiche Saat, gleiche Stadt), gebaut in 15 Netzen je Abschnitt
  (`src/stadt/bau.js`, Erweiterung `stadt`, Schalter `CONFIG.stadt.an`).
  Gelände und Wege (Änderungen an bestehenden Dateien): Nordosthügel flacher und breiter, Stadtfläche als glatte Kuppe
  (4 m Fall zur Mauer) ohne Wald, Gassen und drei Zufahrten als Wege, Engstelle des Bachs an der Westmauer,
  „ostdickicht“ verlegt (`src/daten/welt.js`, `src/welt/gelaende.js`, `src/daten/dickicht.js`).
  Ergebnis `tests/x-stadt.mjs` (S1, neu): 11 von 11. Plan: kein Gebäude in Straße, Platz, Mauer oder anderem Gebäude;
  jedes Tor über Pferdestraßen mit der Hauptstraße verbunden; Steigung der Pferdestraßen innen höchstens 10,2 %, vor
  den Toren höchstens 19,4 %; zu Fuß durch das Südtor; Hauswand hält (0,28 m Abstand); Kodex „Wendelsfurt“ und
  „Stadtmauer“; Budget am Markt einfach 52 / 427 000, niedrig 44 / 401 000, mittel 91 / 605 000, hoch 90 / 800 000
  (Aufrufe / Dreiecke); die Stadt selbst etwa 43 000 Dreiecke in 15 Netzen, Bau 0,3 s. Kontaktbögen `s1-stadt-tag.jpg` (außen Süd und
  West, Hauptstraße, Markt, Gasse, Übersicht) und `s1-stadt-abend.jpg`.
  Bei den ersten Läufen fielen auf und wurden behoben: zu steile Gassen (bis 30 %: Relief und Bachtal; jetzt Kuppe,
  Engstelle, kein Querausgleich der Stadtgassen), Lücke in der Kollision am Hang (Körper begann an der höchsten Ecke),
  Häuser mit Ecken in der Straße am sich weitenden Markt, Kirche, Stadthof, Spital und Schmiede in Gassen.
  Nach den Änderungen bestanden (Gelände, Wald, Bach, Kodex, Blick): `x-kodex` 43/43 (109 Einträge), `x-dickicht` 15/15
  (das verlegte Dickicht stand zuerst bei 75/−255 in zu lichtem Wald: Waldwert 0,139 statt über 0,15; jetzt −272/−122),
  `x-wasser` 22/22, `x-gelaende` 18/18, `x-wald` 20/20, `x-tiere` 28/28, `x-dorf-optik` 31/31, `x-uebergaenge` 16/16,
  `x-himmel` 23/23, `stufe1` 161/161, `x-klang` 44/44, `x-robustheit` 31/31, `x-grundlage` 20/20; `x-figur-f` 44/46 mit
  den zwei Prüfungen aus R2 (Mantel 2,07 mm/s; Gitter Trab 16,6, Galopp 9,2, Abspringen 14,2 mm).

- S2 Bau der Stadt (Mega-Auftrag ST5, ST8.1). Neu in `src/stadt/`: `mauer.js` (Wehrgang mit Treppen und Türmen),
  `fern.js` (Umriss), `innen.js` und `innenbau.js` (begehbare Häuser über den Bau des Dorfs), `licht.js` (Fackeln,
  Fensterschein), `waesche.js` (Leinen), `ton.js` (Geräusche); Erweiterung `stadt` mit eigenen Materialien (Auflösen nach
  Muster für die Überblendung), Stellschrauben in `src/config/stadt.js`, Kodex „Gassen“, „Brunnen der Stadt“, „Wäsche“,
  „Licht bei Nacht“. Einzelheiten und Begründungen: `experiment/etappen/S-stadt.md`, Abschnitt „S2 Bau“.
  Geänderte bestehende Dateien (ST1.1): `src/dorf/dorf.js` (mehrere Brunnen: `baueBrunnen`, `waehleBrunnen`,
  `brunnenListe`; fern vom Dorf halten fremde Feuer nur Licht und Flackern in Gang, nicht Rauch und Innenräume des
  Dorfs), `src/dorf/interaktion.js` (Tür, Truhe und Laden schalten über `setzeOffen` des Objekts, wo es einen hat; der
  Brunnenablauf wählt seinen Brunnen, auch beim Abbruch), `src/welt/gelaende.js` (Gassen der Stadt als eigenes Band
  `stadtWegNetz`, Gärten abseits der Gassen), `src/welt/boden.js` (Wegmaterial mit `stadt`: Kies und Lehm, Rinne, kein
  Gras), `src/erweiterungen/boden.js` (Material des Gassenbands je Stufe), `src/daten/welt.js` (`gaerten` der
  Stadtfläche), `tests/kopffreiheit.mjs` (Quelle `stadt`), `tests/hilfe.mjs` (`TEST_STATISCH`: einfacher Dateiserver,
  damit Testdateien nebeneinander laufen; Vite erlaubt nur eine Vorschau je Projekt).
  Ergebnis `tests/x-stadt.mjs` S1 und S2: 26 von 26. S2 im Einzelnen: vier Treppen zu Fuß bis auf den Gang (29 bis 30
  Stufen); Gang begehbar, Geländer und Brüstung halten (auch im Sprung); alle fünf Turmböden vom Gang erreichbar;
  Kopffreiheit mindestens 2,15 m an 1574 Stellen des Gangs (kleinste 2,37 m), 215 der Treppen (8,24 m), 25 der Turmböden
  (offen), 141 der Tordurchfahrten (3,76 m) und in allen sechs Häusern (2,16 bis 2,59 m, der Türsturz); Stadtbrunnen mit
  dem Ablauf des Dorfbrunnens (Hände an der Kurbel höchstens 0,18 mm, getrunken, Dorfbrunnen unberührt); sechs Häuser:
  Tür, drinnen, Truhe, Bett; Bohlen tragen die Figur; sechs Wäscheleinen in fünf Gassen (Leine mindestens 4,88 m, Wäsche
  4,26 m über der Gasse); zwölf Fackeln nur nachts, nahe mit Punktlicht aus dem Vorrat des Dorfs (fünf Punktlichter in der
  Szene wie vorher), Schein nachts; Fernansicht über 0,8 s ohne Umspringen; Kamera an 153 Stellen in allen 13 Gassen
  (längs und zu beiden Seiten) ohne Verdecken, Ego-Sicht nie in einer Wand; Geräusche nach Tageszeit; Budget je Stufe im
  Ziel des Entwurfs (Markt, Gasse, vor dem Tor; hoch höchstens 106 Aufrufe / 833 000 Dreiecke).
  Bei den ersten Läufen fielen auf und wurden behoben: Brüstungslücken für die Türme am falschen Ende der Mauerstücke
  (Loch etwa 4 m neben einem Turm, die Figur fiel 6 m; die örtliche x-Achse eines Stücks zeigt zu seinem Anfang) und
  schräg an den Turm stoßende Stücke (Turmboden reicht jetzt als Körper bis zur Innenflucht); in den Stadthäusern 1,7
  bis 1,9 m über Bett, Bank und Gerätebrett (Wandhöhe 3,1 statt 2,6 m, Gerät flach an der Wand) und am Hang in der
  Türöffnung (Boden auf dem höchsten Eckpunkt, Sockel, Stufe); die Häuser der Stadt liefen nur je Bild statt je
  Simulationsschritt (Türen bewegten sich in der Simulation nicht); der Innenhausbau brachte drei weitere Punktlichter
  in jeden Shader (entfernt, Licht aus dem Vorrat des Dorfs); die Stadtbrunnen standen in der Zielliste des Dorfs (jetzt
  eigene Ziele der Interaktion); bei Dauerraster im Überblendband (Startpunkt 285 m) ist die Überblendung nun zeitlich.
  Kontaktbögen `s2-mauer.jpg` (Treppe, Wehrgang, Turm, Südtor nachts außen und innen, Fernansicht), `s2-gassen.jpg`
  (Hauptstraße mit Rinne, Bohlen, Wäsche, Brunnen, Markt, Nacht), `s2-haeuser.jpg` (außen, fünf Innenräume).
  Nach den Änderungen bestanden: `stufe4a` 44/44, `x-gelaende` 18/18, `x-haeuser` 27/27, `x-dorf-optik` 31/31,
  `x-rueckmeldung` R3 und R5 36/36, `x-kodex` 43/43 (113 Einträge), `x-uebergaenge` 16/16, `x-robustheit` 31/31,
  `x-alltag` 24/24, `stufe1` 161/161, `x-wasser` 22/22, `x-taetigkeiten` 47/47, `x-klang` 44/44, `x-umwelt` N1 und N2
  27/27.

## Offen (Reihenfolge nach 0.4)

S3 Bewohner, Gasthaus, Stadtkirche · S4 Einbau und Abschluss

## Entscheidungen

- R1 Standards: „Kamera folgt der Blickrichtung“ und „Steuerung nach Blickrichtung der Figur“ sind bei neuem Spiel und
  bei fehlender Einstellung an. Gespeicherte Einstellungen älterer Stände tragen noch keine Kennung `stand`; bei ihnen
  ist ein gespeichertes „aus“ nicht vom alten Standard zu unterscheiden. Sie erhalten deshalb einmalig die neuen
  Standards, alle übrigen Werte bleiben. Was der Spieler danach wählt, bleibt (Kennung `stand: 2`).
- R1 Rückschwenk (2.4): Nach einem Wisch gilt die Kamera als von Hand gedreht. Sie schwenkt erst zurück, wenn die Figur
  oder das Pferd 2,0 s am Stück in Bewegung ist (Stehen: unter 0,3 m/s für 0,25 s setzt den Zähler zurück), und nur
  mit Stick nach vorn oder losgelassen; Stick zur Seite oder nach hinten dreht sie nie. Im Stand schwenkt sie nie
  (ersetzt die frühere Regel „im Stand schwenkt sie hinter die Figur“). Ein Wisch bricht den Schwenk ab.
- R1 Figurbezogene Steuerung ohne vorherigen Wisch: Die Kamera folgt der Drehung der Figur gedämpft (wie seit M1), auch
  beim Drehen auf der Stelle mit dem Stick zur Seite. Links und rechts drehen hier die Figur, nicht die Bezugsrichtung;
  eine Rückkopplung entsteht nicht. Ohne dieses Nachführen stünde die Figur nach einer halben Drehung mit dem Gesicht
  zur Kamera, und „vorwärts“ führte auf den Spieler zu.
- R1 Dämpfung: Teiler der Folgestärke (1 = bisherige Zeitkonstante, Standard 1,5), Regler 0,5 bis 3.
- R1 Zoom: zoom.min 0,3, reitenMin 0,45, rate 18 (vorher 10); Zwei-Finger-Zoom: Spreizen über die halbe Bildbreite
  verdoppelt den Faktor; ändert der Zoom den Abstand und steht nichts im Weg, folgt der Abstand in 0,22 s.

- R2 Was „darunter“ liegt: Unter dem ärmellosen Waffenrock liegen Kettenhemd, Rumpf und Beine. Arme hängen außen am
  Armloch, Gürtel und Gürtelwaffen (Schwert samt Scheide, Dolch, Axt) hängen über ihm; zwischen Waffenrock und
  Gürtelwaffen gilt „keine Durchdringung“, nicht 1 cm. Unter dem Mantel liegt alles (auch Arme und Waffen): 1 cm.
- R2 Schultern (3.3): Schulterpartie des Obergewands als Stoffkappe über Schulterkuppe und oberstem Oberarm (aus dem
  Stoff des Waffenrocks bzw. Überrocks, ohne Obergewand aus dem des Mantels); das Kettenhemd erscheint darunter am
  Oberarm. Das Mantelband vorn ist schmaler (bis ±0,66 rad), damit die Arme frei schwingen; die Fibel bleibt rechts.
- R2 Stufe „einfach“: keine Stoffsimulation; Mantel und Bahnen stehen in Ruheform, folgen den Beinen wie bisher im
  Shader, und nur die Schlusskorrektur hält die Abstände. Der Mantel schwingt dort nicht mehr als Ganzes (sein Kragen
  traf sonst das Haar). Prüfmaß dort „ohne Durchdringung“ (3.4 lässt auf „einfach“ die alte Form zu).
- R2 Gürtelwaffen: Proben längs Knauf, Griff, Parierstange und flacher Scheide; kleinste Drehung um die Aufhängung (nach
  hinten höchstens ±0,35 rad, nach außen bis 1,1 rad) und Versatz vom Gürtel (bis 0,1 m), gedämpfte Rückkehr. Im
  Sattel ist die Grundlage 0,45 rad nach hinten, 0,3 rad nach außen und 5 cm abgerückt.
- R2 Löffel (3.6): HALTEN.loeffel (Faust, Griffmaß 11 mm, Haltepunkt 3 cm vom Stielende). Der Stiel liegt längs der
  Griffachse durch die Faust, die Schale kommt unten aus der Faust; so liegt die Hand beim Essen unter und vor dem
  Mund. Das Ziel der Hand wird nachgeführt, bis die Schale am Mund liegt (die Drehung der Hand folgt aus dem Arm).
  Die Gäste des Gasthauses halten ihren Löffel weiter wie bisher (Hände ohne Finger; Bewohner aus dem Figurbau: R8).
- R2 Becken: Die Füllung im Schritt unter dem Rock ist flacher und höher; der Shader zog ihren unteren Teil mit dem
  Oberschenkel bis zum Knie, sodass sie beim Schleichen vor das Gewand trat.
- R3 Was „begehbar“ ist: was die Figur zu Fuß erreicht (Stufenhöhe 0,45 m), nicht der Dachboden über der Decke und
  nicht Möbel über Stufenhöhe; gemessen wird ab 1 m über den Füßen (Schwelle, Streu und Herdrand betreffen die Beine).
  Die Leute im Gasthaus und die Flüssigkeit in Bechern zählen nicht als Decke.
- R3 Flache Decken bleiben (sie halten die Kamera im Raum); statt offener Dachräume genügen 10 cm mehr Wandhöhe.
- R3 Tiere: Sie bleiben beim Anstoßen weich (treten weiter wie bisher zur Seite); der Test hält sie dafür kurz an.
- R4 „Nie über den Kopf des Pferdes hinaus“ (5.1) gelesen als: Der Kopf des Reiters nickt nie weiter als der Kopf des
  Pferdes; gewählt: höchstens die Hälfte (Galopp 5,7°, Schritt 2,4°, Trab 1,3°), weich begrenzt.
- R4 Bewohner mit Gelenken bleiben bis R8 die einfachen Figuren; Gang und Haltungen sind so geschrieben, dass R8 sie für
  den Figurbau übernehmen kann (Gelenkwerte statt Netzteile). Das Netz mit Knochen hält die Zeichenaufrufe trotz der
  neuen Gelenke unter dem bisherigen Rahmen. Kinder, Räuber und Hirte bleiben ohne Änderung (eigene Abläufe).
- R4 Werkzeug mit zwei Händen: Es hängt am rechten Unterarm, der dafür zur Körpermitte geführt und nach innen gedreht
  wird; die linke Hand greift per Armrechnung an den Stiel (stetige Ellbogenebene, beim Lösen des Griffs gebremst).

- R5 Hände frei: Die Fackel steckt die Figur seitlich in den Boden (tief gebückt; auf den Rand oder an den Pfosten
  hätte die Flamme Holz oder die Hände am Eimer berührt), den Auftragseimer stellt sie neben dem Pfosten auf den Rand,
  Gehaltenes steckt sie in den Gürtel. Rechte Hand: Becher (am rechten Gürtel) bzw. Kelle; linke Hand: Henkel. Das Seil
  läuft 0,38 m neben der Mitte von der Welle (Spielzugeständnis im Kodex), damit eine Hand die Kurbel hält, während die
  andere den Eimer greift. Ohne Becher schöpft die Figur mit einer Kelle, die am Pfosten hängt (6.1 (4) „Schöpfgefäß“).
- R5 Abbrechen: Der Knopf zeigt während des Ablaufs „Abbrechen“; ein Stickdruck (nachdem der Stick losgelassen war)
  wirkt gleich. Ein Abbruch beendet den laufenden Teil (Eimer, Gefäß, Wendung) und führt über „einholen“ bzw.
  „zurueck“ und „aufnehmen“ in die Ausgangslage; ein harter Abbruch (Laden, Versetzen) stellt alles sofort zurück.

- R6 Führen von links: Der Platz des Pferdekopfs liegt rechts neben der Figur (7.1 „geht links neben dem Kopf“). Mit dem
  Sprint-Knopf läuft die Figur am Zügel 4,2 m/s, ohne Ausdauer zu verbrauchen; das Pferd trabt daneben. Enge Kurven zur
  Pferdeseite hin (Halbmesser unter etwa 2 m) gelingen nur angenähert; dort bleibt das Pferd notfalls stehen.

- R7 Steine nur im Bach (der Teich bleibt ohne), als Hindernis (Quader im Stein); sie halten mindestens 1,8 m plus ihren
  Halbmesser Abstand vom Wegrand, damit die Furten frei begehbar bleiben. Größere Brocken (bis knapp 1 m Halbmesser)
  liegen nur am Rand des tiefen Laufs.
- R7 Überblenden: Damit es auf jeder Stufe mindestens 20 m lang ist, beginnt es je Stufe verschieden (`von` je Stufe);
  auf „mittel“ beginnen die Büsche dadurch schon bei 45 m (vorher 54 m), dafür über 28 m statt 19 m. Statt zu wachsen,
  lösen sich die Pflanzen über ein Bildpunktmuster auf und sinken nur um ein Viertel bis drei Zehntel.
- R7 Dorfwege: Der Teil der Dorfstraße außerhalb des Dorfs behält seine Stützpunkte; die Glättung rundet dort nur die
  Ecken. Die Breite schwankt hinzugezählt (±25 % der Grundbreite), damit die Aufweitungen vor den Türen weit bleiben.
- R8 Gerüst und Figur: Die Personen behalten ihr Bewegungsgerüst (alle Abläufe, Gesten, Tagesplan und Spiele bleiben);
  die Figur übernimmt dessen Gelenkwinkel Bild für Bild. Damit Hände, Werkzeuge und Becher zusammenpassen, hat das
  Gerüst die Maße der Figur (Hüfthöhe, Schultern, Armlängen); die Personen sind dadurch etwas kleiner als vorher.
- R8 Sitzen: Das Biegen des Gewands mit den Beinen gilt nur für Personen; bei der Spielfigur bleibt es aus (9.2: sie
  darf sich nicht verändern), ihr Rock verhält sich im Sitzen wie bisher.
- R8 Leute im Gasthaus: Ihre einfache Gestalt hat das gemeinsame Innenlicht-Material und blendet darum nicht über; sie
  wechselt am Ende des Übergangs (0,45 s), während die Figur sich einblendet. Im Haus ist sie kaum je zu sehen.
- R8 Hände in mittlerer Entfernung behalten die Form, die sie beim Bau hatten (Faust bei Werkzeug, sonst offen);
  Gesten, Mund und Lidschlag zeigen nur die vollen Figuren (bis 12 m).

- N1 Wind auf der Laubschicht (N1.2 d, „nur wenn billig“): entfällt; die Blätter müssten dafür je Bild neu gelegt werden.
- N1 Liegende Blätter einzeln nur aus der Nähe sichtbar (8 bis 14 cm); die Fläche unter dem Baum trägt die Tönung des
  Bodens. Die nächsten Bäume bekommen ihre Blätter zuerst ganz, statt alle gleichmäßig weniger.
- N1 Der Zufallswert je Baum kommt jetzt aus dem Standort (ganzzahlig gerechnet) statt aus dem Shader: Welcher Baum
  zuerst kahl wird, ändert sich dadurch einmalig.

- N2 Die durchweichte Wiese ist für Schritt, Klang und Spuren schwerer Boden (Matschfaktor 0,75), sichtbar schlammig wird
  sie nur an kahlen Stellen; ganz zu Matsch wird sie nicht (Wiese bleibt Wiese).
- N2 Haftung nach der Nässe der Oberfläche ohne Mulde (bei Regen sind auch Kuppen nass); Mulde und Kuppe wirken auf
  Pfützen, Matsch und Abdunklung.
- N2 Wegfarbe nach N2.6 bei bedecktem Himmel und mit der Sonne im Rücken gemessen: Sonst liegt der Spiegelpunkt der Sonne
  auf dem nassen Weg in der Messfläche.

- N3 Pfarrhaus: Der Pfarrer braucht für seinen Tagesablauf ein Haus (Herd, Tisch, Bett). Neu ist ein begehbares Pfarrhaus
  südlich der Kirche (Blockbau, Schindeldach, Tür zur Kirche), erfunden wie der Weiler. Ältere Tests zählen Gebäude,
  Türen, Läden, Sitze, Betten, Feuer und Rauchlöcher ausdrücklich; diese Zahlen sind angepasst (siehe Ergebnis).
- N3 Überkleid: Zuerst der Überrock des Spiels (vorn und hinten geschlitzt) über der langen Kotte. Beim Gehen treten
  die Knie vorn durch das lange Gewand (es folgt den Beinen wie das Kleid der Frauen nur zur Hälfte) und trafen die
  Bahnen (bis 3,7 cm unter 1 cm). Der Pfarrer trägt darum als Überkleid den Mantel (vorn offen, in R2 geprüft), in
  Schwarzbraun. Kodex und Recherche nennen „Kotte und Mantel“.
- N3 Kasel: geschlossene Glocke, vorn und hinten bis über die Waden, an den Seiten fest gerafft (Spielform statt des
  Raffens auf den Armen in Bewegung); über der Albe mit Stola hält sie 8 mm mehr Abstand als ein Mantel. Die Wandlung
  hebt die Hände bis etwa in Kopfhöhe (Oberarme 60° nach vorn): Höher gestreckte Arme stießen durch die feste
  Schulterpartie der Kasel.
- N3 Messe und Kalender (vorläufig, bis der Kirchenkalender entschieden ist): Messe jeden Tag um 8.7 Uhr; am Sonntag
  (jeder siebte Spieltag, Tag 1 ist ein Sonntag) und an Festen (Zeitfenster von ±4 Tagen im gerafften Jahr) läutet der
  Pfarrer länger, und die Gemeinde bleibt bis zum Ende der Messe. Farbe der Gewänder nach dem Anteil des Jahres:
  Weihnachts- und Osterzeit Weiß, Advent und Fastenzeit Schwarz, Pfingsten Rot, sonst Grün (Feste mit eigener Farbe).
  Ostern steht im gerafften Jahr fest auf dem 9. April.
- N3 Kerzen: Die Altarkerzen der Etappe M6 brannten immer; jetzt brennen Altarkerzen und Standleuchter, solange der
  Pfarrer betet, läutet oder die Messe hält, die Öllampe vor dem Altar immer.
- N4 Bestand: Deckfläche statt mehr Karten. Ein dichter Bestand nur aus Karten hätte auf dem iPad zu viel Überzeichnung
  gekostet; die Deckfläche ist billig, schließt jede Lücke und trägt das Muster der Ähren, die Büschel um die Kamera
  geben ihm Tiefe und bilden die Wände der Schneise. Ohne eigene Tiefe zeigt die Deckfläche die Schneise aus der Nähe
  als Graben mit Wänden aus Büscheln; jenseits ihres Umkreises nur als Lücke (aus flachem Blick kaum zu sehen).
- N4 Schneise in der Mitte: Die Halme liegen schräg in Laufrichtung in 20 % der Höhe; zur Mitte hin neigen sie sich
  mehr nach außen und sind kürzer, damit der Boden mit den Abdrücken zu sehen ist (N4.4). Im Bild von oben liegt der
  Kern darum bei 2 bis 4 % der Umgebungshöhe statt 20 %.
- N4 Abdrücke auf der Ackeroberfläche (auch außerhalb der Schneise und auf Brache und Stoppeln): Sie lagen vorher unter
  der Erde der gewölbten Streifen; die Kollision bleibt flach, die Füße sinken wie bisher bis 0,2 m in die Wölbung.
- N5 Ablauf der Messe: Alleluia und Gesang zur Gabenbereitung gibt es nur in der Osterzeit, und zwar die des
  Ostertags für alle Sonntage der Osterzeit. Die Gesänge des Propriums wechseln von Sonntag zu Sonntag, die Messe
  dauert im Spiel gut fünf Echtminuten; an den übrigen Sonntagen singt das Dorf Besprengung, Kyrie und Gloria.
- N5 Marienantiphonen nur nach der Messe an den beiden Marienfesten und in der Osterzeit; abends bleibt es beim Salve
  Regina. Ihre Verteilung auf die Zeiten des Jahres ist erst ab dem 13. Jahrhundert belegt.
- N5 Erzeugung im Worker mit Rückfall: Gibt es keinen Worker, entsteht der Bogen wie bisher sofort; kommt ein Bogen
  nicht binnen 1,5 s, bleibt er stumm, und die Zeit läuft weiter (`CONFIG.musik.worker`, `warteSek`).
- N5 Konsonanten bleiben an (Messwerte siehe oben); abschaltbar mit `CONFIG.musik.stimme.konsonanten`.
- S1 Lage der Stadt: Kuppe östlich des Bachs im Nordosten (Mitte 218/−162), Begründung in `S-stadt.md`; Name
  „Wendelsfurt“ (erfunden, kein Ort dieses Namens gefunden).
- S1 Gelände: glatte Kuppe statt des natürlichen Reliefs (sonst Gassen bis 30 % steil); Engstelle des Bachtals an der
  Westmauer; Gassen ohne Querausgleich (sonst Knicke an Kreuzungen). Das „ostdickicht“ liegt jetzt im dichten Wald am Westrand
  (−272/−122; bei 75/−255 war der Wald für „tief im Wald“ zu licht).
- S1 Häuser aus dem Plan: Grundstücke an den Straßen (zwei Durchgänge, Front an der Straßenkante), Hinterhäuser; feste
  Bauten aus den Daten. Wäscheleinen zwischen Häusern und eine Schanktheke im Gasthaus sind gewünscht, aber für 1200
  nicht belegt: Abweichungen zugunsten des Spiels, im Kodex vermerkt (S2, S3).
- S2 Gassenboden: kein Pflaster, auch nicht an Torstraße und Markt (dieselbe Kiesschüttung); Rinne in Gassen ab 3 m;
  Bohlen auf Webergasse und Mauergasse West. Wäscheleinen über sechs Gassenstellen als im Kodex vermerkte Abweichung
  (ST2.1 und ST5.5 wünschen sie), Mindesthöhe 4,8 m (Wäsche 4,2 m).
- S2 Überblendung zur Fernansicht zeitlich (0,8 s beim Wechsel mit 15 m Spielraum um 280 m) statt über eine
  Abstandszone: Wer dort stehen bleibt, sähe sonst dauerhaft ein Raster.
- S2 Kein Graben, keine Vorstadt am Bach (Zufahrten und Brücken an drei Toren; offen für später).
- S2 Licht der Stadt nur über den Vorrat des Dorfs (höchstens 1 bis 3 Punktlichter je Stufe für alle Feuer): keine
  zusätzlichen Lichter, damit kein Shader der Szene teurer wird.

## Offene Fragen

- S1 (aus der Recherche, `experiment/notizen/stadt-recherche.md`): Wäscheleinen zwischen den Häusern (ST2.1) sind für
  1200 nicht belegt (nur Bach, Wiese, Hecke, Stangen). In S2 umgesetzt: sechs Leinen über Gassen (ST2.1 und ST5.5
  wünschen sie), im Kodex als Abweichung vermerkt. Sollen es stattdessen Stangen aus den Fenstern sein?
- S1: Flächiges Pflaster (0.10 b, N2) ist für eine mittlere Stadt um 1200 nicht belegt. Annahme (in S2 umgesetzt):
  Gassen aus Lehm, Kies und Bohlen, auch Torstraße und Markt ohne Pflaster, also keine Abweichung im Kodex nötig.
- R1: Soll die Kamera bei figurbezogener Steuerung beim Drehen auf der Stelle stehen bleiben statt mitzudrehen? (Gewählt:
  sie dreht gedämpft mit, siehe Entscheidungen.)

- R2 (gemeldet nach drei Versuchen): Zwei Prüfungen der Etappe F6 bleiben rot. (1) Ruhe des Mantels im Stand 2,05
  statt unter 2 mm/s (in einer eigenen Messung 1,6 mm/s; der Wert hängt vom Ablauf davor ab). (2) Im Sattel liegt der
  Mantel nach 3.5 auf der Kruppe; Punkte seines Simulationsgitters geraten im Trab bis 21 mm und im Galopp bis 10 mm in
  die Ellipse des Pferderumpfs, während das gezeichnete Netz die 1 cm zum Pferdenetz einhält. Annahme bis zur
  Antwort: Maßgeblich ist das gezeichnete Netz (3.2). Außerdem zeigt der Mantel im Sattel von hinten noch kleine
  Zacken am unteren Rand (Bild `r2-kleidung.jpg`, Reiten und Trab von hinten).
- R2 Rechenzeit: Die Stoffkorrektur kostet im Testbrowser 1,2 bis 4 ms je Bild statt 0,2 ms (Richtwert der Etappe F:
  0,3 ms). Ob das auf dem iPad trägt, zeigt nur Ihre Messung; „niedrig“ und „einfach“ sind deutlich billiger.

- R-Ende (0.8): An der Dorfmitte liegen „mittel“ (−25 %) und „hoch“ (−21 %) nach der Vereinfachung von „niedrig“ weiter
  unter dem Stand vor R; Wald und Fluss sind im Rahmen. Die Kosten machen dort vor allem die breiteren Dorfwege aus R7
  (doppelte Fläche mitten im Bild). Weiter sparen ließe sich mit geringerer Auflösung auf „mittel“ (auf dem iPad 1,5) oder
  mit schmaleren Wegen (gegen 8.3). Annahme bis zur Antwort: „mittel“ und „hoch“ bleiben, die Automatik stuft bei Bedarf
  auf „niedrig“ ab. Mit N2, das Weg- und Bodenshader ohnehin umbaut, prüfe ich, ob sich der Boden unter dem deckenden
  Kern der Wege einsparen lässt, ohne Fußspuren und Laub auf den Wegen zu verdecken.

## Netzfreigaben (0.11 f)

Gesperrt beim Abruf am 18.12.2026 (Proxy: „host not allowed“, HTTP 403). Nichts davon ist für den Lauf zwingend; ohne
Freigabe geht es mit GitHub-Quellen und prozedural weiter.

- Choräle (N5, Notation und Lizenzseiten): `gregobase.selapa.net`, `www.cpdl.org`, `imslp.org`, `cantusdatabase.org`,
  `cantus.uwaterloo.ca`, `cantusindex.org`, `www.liberusualis.org`, `gregorien.info`, `www.gregorien.info`,
  `gregoriochant.org`, `www.gregoriochant.org`, `www.mutopiaproject.org`, `www.musicasacra.com`, `media.musicasacra.com`,
  `www.ccwatershed.org`, `www.chantblog.org`, `www.chabanelpsalms.org`, `www.sacredmusicproject.com`,
  `gregorio-project.github.io`. Ersatz: GregoBase-Datenbankabzug im GitHub-Repository `bacor/gregobasecorpus` (CC0).
- Aufnahmen und Medien: `commons.wikimedia.org`, `upload.wikimedia.org`, `archive.org`, `ia800000.us.archive.org`,
  `musopen.org`, `opengameart.org`, `freesound.org`.
- Nachschlagen: `en.wikipedia.org`, `de.wikipedia.org`, `dewiki.de`, `gallica.bnf.fr`, `www.e-codices.unifr.ch`,
  `www.dur.ac.uk`.
- Stadt um 1200 (S1, Volltexte zu Mauer und Toren): `www.uni-muenster.de`, `regionalia.blb-karlsruhe.de`.

Am 19.12.2026 (N5) erneut gesperrt: `gregobase.selapa.net`, `commons.wikimedia.org`, `upload.wikimedia.org`,
`archive.org`. Ersatz für die Noten: `bacor/gregobasecorpus` auf GitHub (CC0); Aufnahmen: keine.

## Messwerte nach 0.8 (Testbrowser, kein Nachweis für das iPad)

Werkzeug: `node werkzeuge/leistung.mjs` (Bildrate der Hauptschleife über 3 × 3 s nach 2 s Vorlauf, Zeichenaufrufe und
Dreiecke aus renderer.info; Standardausstattung, 1180 × 820 Bildpunkte, SwiftShader ohne Grafikkarte).

Ausgangsstand vor Teil R (Commit cd9be9a; Bilder je Sekunde / Zeichenaufrufe / Dreiecke):

| Ort | niedrig | mittel | hoch |
| --- | --- | --- | --- |
| Dorfmitte (−25, 86) | 3,08 / 165 / 410 141 | 2,75 / 191 / 526 697 | 2,13 / 300 / 850 236 |
| Wald (−40, −88) | 2,63 / 48 / 332 292 | 2,28 / 101 / 486 736 | 1,77 / 111 / 744 145 |
| Fluss (108, 20) | 2,95 / 88 / 336 134 | 2,32 / 94 / 449 112 | 1,81 / 162 / 723 532 |

Nach Teil R (0.16.0), im Wechsel mit dem Ausgangsstand gemessen (je zwei Läufe beider Stände abwechselnd, Mittelwerte;
der Rechner schwankt über Stunden stark, darum gilt der Vergleich im Wechsel, nicht der mit der Tabelle oben).
Bilder je Sekunde vorher → nachher (Änderung) / Zeichenaufrufe / Dreiecke nachher:

| Ort | niedrig | mittel | hoch |
| --- | --- | --- | --- |
| Dorfmitte | 2,74 → 2,64 (−4 %) / 134 / 448 412 | 2,38 → 1,79 (−25 %) / 243 / 710 638 | 2,04 → 1,60 (−21 %) / 249 / 953 082 |
| Wald | 2,41 → 2,66 (+10 %) / 49 / 338 210 | 2,13 → 2,15 (+1 %) / 56 / 471 966 | 1,61 → 1,51 (−7 %) / 114 / 772 425 |
| Fluss | 2,76 → 3,19 (+16 %) / 88 / 354 122 | 2,02 → 1,91 (−6 %) / 155 / 513 878 | 1,69 → 1,72 (+2 %) / 157 / 766 056 |

Simulationen: Stoff der Spielfigur (Mantel, Waffenrock, Saum) und höchstens 4 Stoffe der Bewohner (einfach 2, niedrig 3);
Bewohner: höchstens 4 volle und 8 bis 14 mittlere Figuren je Stufe (R8).
Eingrenzung an der Dorfmitte (Zwischenstände R4, R6, R7, R8 gebaut und im Wechsel gemessen; Werkzeug neu:
`werkzeuge/zeichenzeit.mjs`, Zeichenzeit je Bild mit Rücklesen eines Bildpunkts, Varianten im Wechsel je Bild): Den
größten Teil kostet R7 (niedrig und mittel je etwa −21 % gegenüber R6), R8 auf „hoch“ weitere etwa −16 %. In R7 sind
es die Dorfwege: Das Wegeband hat im Umkreis von 15 m um die Dorfmitte doppelt so viel Fläche (117 → 220 m², davon
30 m² doppelt gedeckt; Aufweitungen an Brunnen und Kirche, Breite nach 8.3), und das Zeichnen der Wege kostet dort
doppelt so viel (niedrig 44 → 96 ms, mittel 55 → 103 ms je Bild); der Boden darunter wird weiter ganz berechnet.
Ohne Wirkung blieben: die Tönung der fernen Wiese ganz abgeschaltet, frühes Verwerfen des durchsichtigen Wegrands,
zwei statt drei Bodenlagen auf „niedrig“ (−4 % Zeichenzeit; verworfen). Die Rechenzeit je Bild (Spielschleife ohne
Zeichnen) stieg von 2 auf 10 bis 18 ms (R2 Stoff, R4 Gang der Bewohner, R8 Figurbau), bei 400 bis 600 ms Zeichenzeit
im Testbrowser kaum ein Anteil.
Vereinfacht nach 0.8 auf der niedrigeren Stufe: „niedrig“ zeichnet mit 0,9 statt 1,0 der Bildschirmauflösung und auf
Retina-Bildschirmen mit 1,15 statt 1,25 (`CONFIG.qualitaet.stufen.niedrig`); damit liegt „niedrig“ an allen drei Orten
im Rahmen. „mittel“ und „hoch“ bleiben unverändert (siehe Offene Fragen). Angepasste ältere Prüfung:
`tests/x-robustheit.mjs` „niedrig zeichnet bei doppelter Pixeldichte feiner“ prüft jetzt 1,15 statt 1,25.
Nach der Änderung erneut gelaufen (Prüfungen mit Bildern oder der Stufe „niedrig“): `x-robustheit` 31/31, `x-grundlage`
20/20, `x-dorf-optik` 31/31, `x-gelaende` 18/18, `x-uebergaenge` 16/16; der vollständige Lauf folgt am Ende von Teil N.

Nach Teil N (0.17.0), im Wechsel mit dem Stand nach Teil R (f3f4ba7) gemessen (je zwei Läufe beider Stände
abwechselnd, Mittelwerte; Werkzeug wie oben). Bilder je Sekunde vorher → nachher (Änderung) / Zeichenaufrufe /
Dreiecke nachher:

| Ort | niedrig | mittel | hoch |
| --- | --- | --- | --- |
| Dorfmitte | 2,66 → 2,53 (−5 %) / 137 / 465 752 | 1,85 → 1,73 (−7 %) / 151 / 611 614 | 1,58 → 1,59 (+1 %) / 251 / 976 478 |
| Wald | 2,80 → 2,50 (−11 %) / 50 / 341 922 | 1,94 → 1,76 (−10 %) / 57 / 479 078 | 1,58 → 1,38 (−13 %) / 114 / 781 981 |
| Fluss | 3,03 → 3,00 (−1 %) / 88 / 359 114 | 1,96 → 1,85 (−5 %) / 94 / 474 036 | 1,56 → 1,55 (−1 %) / 158 / 771 264 |

Kein Ort sinkt um mehr als 15 %; eine Vereinfachung nach 0.8 ist nicht nötig. Am meisten kostet der Wald (Laub aus
N1: Krone, fallende Blätter, Laubschicht), dort −10 bis −13 %. Die Einzelläufe schwanken um bis zu 15 % (etwa Wald
„niedrig“ vorher 2,65 und 2,96), die Mittel sind darum nur grob. Simulationen: wie nach R, dazu Laub (fallende
Blätter in einem Vorrat je Stufe), Pfützen und Nässe (Felder, kein Simulationsschritt je Bild), Schneise des Getreides
(Maske, Aktualisierung höchstens alle 0,15 s), Gesang im Worker (in der Spielschleife je Schritt höchstens 1,3 ms).
Zeichenzeit im Getreide (Messort `flur`, N4): Büschel einfach +4 %, niedrig +9 bis 27 %, mittel etwa +25 %, hoch etwa
+30 % (dort ist es kein Messort nach 0.8).
Gesamtlauf nach Teil N (`node tests/alle.mjs`: Nachweise und 32 Testdateien, Stand 0.17.0): 30 von 33 Läufen bestanden,
darunter `x-umwelt` 76/76 (N1 bis N5). Rot blieben nur bekannte Fälle: `x-figur-f` 44/46 (die zwei Prüfungen aus R2,
Werte unverändert: Mantel 2,05 mm/s; Gitter im Sattel Trab 20,8, Galopp 9,5, Abspringen 13,0 mm), `x-rueckmeldung`
161/162 (8.2 Galopp 0,172, die bekannte Schwankung), `x-klang` 43/44 (das Rind rief in 150 s nicht; einzeln wiederholt
44/44, Zufall).
