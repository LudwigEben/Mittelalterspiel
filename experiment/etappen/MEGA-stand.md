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

## Offen (Reihenfolge nach 0.4)

R7 Gelände, Wasser, Wege, Linie · R8 Bewohner aus dem
Figurbau · N1 Herbstlaub · N2 Regen, Pfützen, Matsch, Ton · N3 Dorfkirche und Pfarrer · N4 Getreide mit Schneise ·
N5 Choräle · S1 Recherche und Entwurf · S2 Bau · S3 Bewohner, Gasthaus, Stadtkirche · S4 Einbau und Abschluss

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

## Offene Fragen

- S1 (aus der Recherche, `experiment/notizen/stadt-recherche.md`): Wäscheleinen zwischen den Häusern (ST2.1) sind für
  1200 nicht belegt (nur Bach, Wiese, Hecke, Stangen). Annahme bis zur Antwort: Stangen und Hecken, Leinen nur als im
  Kodex vermerkte Abweichung, falls das Bild sie braucht.
- S1: Flächiges Pflaster (0.10 b, N2) ist für eine mittlere Stadt um 1200 nicht belegt. Annahme: Gassen aus Lehm, Kies
  und Bohlen; Pflaster nur auf Torstraße und Markt als im Kodex vermerkte Abweichung (dort gilt das helle Klatschen
  bei Regen).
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

## Messwerte nach 0.8 (Testbrowser, kein Nachweis für das iPad)

Werkzeug: `node werkzeuge/leistung.mjs` (Bildrate der Hauptschleife über 3 × 3 s nach 2 s Vorlauf, Zeichenaufrufe und
Dreiecke aus renderer.info; Standardausstattung, 1180 × 820 Bildpunkte, SwiftShader ohne Grafikkarte).

Ausgangsstand vor Teil R (Commit cd9be9a; Bilder je Sekunde / Zeichenaufrufe / Dreiecke):

| Ort | niedrig | mittel | hoch |
| --- | --- | --- | --- |
| Dorfmitte (−25, 86) | 3,08 / 165 / 410 141 | 2,75 / 191 / 526 697 | 2,13 / 300 / 850 236 |
| Wald (−40, −88) | 2,63 / 48 / 332 292 | 2,28 / 101 / 486 736 | 1,77 / 111 / 744 145 |
| Fluss (108, 20) | 2,95 / 88 / 336 134 | 2,32 / 94 / 449 112 | 1,81 / 162 / 723 532 |
