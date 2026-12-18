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

## Offen (Reihenfolge nach 0.4)

R1 Kamera und Steuerung · R2 Durchdringungen und Kleidung · R3 Gebäude und Kollisionen · R4 Kopf und Bewohnerbewegung ·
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

## Offene Fragen

- S1 (aus der Recherche, `experiment/notizen/stadt-recherche.md`): Wäscheleinen zwischen den Häusern (ST2.1) sind für
  1200 nicht belegt (nur Bach, Wiese, Hecke, Stangen). Annahme bis zur Antwort: Stangen und Hecken, Leinen nur als im
  Kodex vermerkte Abweichung, falls das Bild sie braucht.
- S1: Flächiges Pflaster (0.10 b, N2) ist für eine mittlere Stadt um 1200 nicht belegt. Annahme: Gassen aus Lehm, Kies
  und Bohlen; Pflaster nur auf Torstraße und Markt als im Kodex vermerkte Abweichung (dort gilt das helle Klatschen
  bei Regen).
- R1: Soll die Kamera bei figurbezogener Steuerung beim Drehen auf der Stelle stehen bleiben statt mitzudrehen? (Gewählt:
  sie dreht gedämpft mit, siehe Entscheidungen.)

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
