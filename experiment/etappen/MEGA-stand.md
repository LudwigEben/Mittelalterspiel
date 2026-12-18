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

## Offen (Reihenfolge nach 0.4)

R3 Gebäude und Kollisionen · R4 Kopf und Bewohnerbewegung ·
R5 Brunnen und Ablegen · R6 Pferd führen, lenken, rückwärts · R7 Gelände, Wasser, Wege, Linie · R8 Bewohner aus dem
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
