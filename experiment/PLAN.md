# Etappenplan des Experiments (Hauptlinie des Spiels)

Der Branch `experiment` ist seit dem 17.12.2026 die Hauptlinie des Spiels; der Weiterbau läuft seitdem mit Opus 5.5
nach dem Auftrag `experiment/auftraege/M-auftrag.md` (Etappen M0 bis M10, Reihenfolge nach Nutzen).

Ziel: das Spiel so schön, glaubwürdig und spielbar wie möglich machen, iPad zuerst. Jede Etappe endet lauffähig,
getestet, committet und gepusht; ihre Notiz steht unter `experiment/etappen/`. Reihenfolge nach sichtbarem Gewinn je
Aufwand. Das Nutzungskontingent kann die Arbeit jederzeit unterbrechen: Deshalb sind die Etappen klein, und dieser Plan
nennt den Stand.

Leitplanken: Unterhaltung statt Belehrung; nichts Anachronistisches, keine Magie, kein Fantasy-Stil; kein Kampf und
kein Töten in diesem Experiment; jede Verschönerung ist auf einer Grafikstufe abgeschaltet oder vereinfacht („einfach“
kommt ohne Texturen, Schatten und Nachbearbeitung aus); jede externe Datei liegt unter `public/medien/` und hat einen
Nachweis; Fundstellen stehen in `experiment/notizen/quellen.md`.

| Nr. | Etappe | Inhalt | Stand |
| --- | --- | --- | --- |
| G0 | Getrennte Fassung | Basispfad, eigener Speicher, Veröffentlichung | fertig |
| G1 | Grundlage | Erweiterungs-Schnittstelle, Ereignisbus, Konfigurationsfragmente, Testläufer, Medien-Verwaltung, Nachweise, Seite „Über das Spiel“, Grafikstufe „einfach“ | fertig |
| E1 | Klang | echte Aufnahmen für Umgebung (Wald, Nacht, Regen, Wind, Bach), Schritte, Pferd, Dorf und Tiere; räumliche Quellen; Regler | fertig |
| E2 | Gelände und Licht | Fototexturen mit Mischung nach Untergrund und Hang, Nässe und Schnee, weiche Schatten, Tonwertabstimmung | fertig |
| E3 | Wald und Wiese | Baumarten mit Rinde und Laub, Büsche, Farn, Gras- und Blumenbüschel, Jahreszeiten, Fernstufe | fertig |
| E4 | Wasser | Tiefe, laufende Wellen, Himmelsspiegelung, Uferschaum, Schilf | fertig |
| E5 | Dorf-Optik | Lehmputz, Strohdach, Holz, Stein, Flechtzaun, Schnee auf Dächern, Gärten, Äcker | fertig |
| E6 | Tiere | Hoftiere und Wild mit Verhalten und Fährten, Vogelschwärme | fertig |
| E7 | Kodex | Einträge durch Entdecken, mit Quellenstatus | fertig |
| E8 | Aufträge und Ruf | kleine Aufträge im Dorf, Journal, Belohnung, Eigentum | fertig |
| E9 | Tätigkeiten | Lagerfeuer anlegen, Pferd rufen und anbinden, Angeln und Braten, Mühle (Brettspiel), Glocke läuten | fertig |
| E10 | Figuren | glattere Figur, Stoffstruktur, Pferd mit Sattel, Bewohner in Tracht der Zeit | fertig |
| E11 | Oberfläche und Musik | Pergament-Optik, Schrift, Symbole der Bedienelemente, Gesang aus der Kapelle | fertig |
| E12 | Himmel und Wetter | Höhennebel, Regenbogen, Glühwürmchen, fallendes Laub | fertig |
| Z | Abschluss | Gegenprüfung, Leistungsvergleich, EXPERIMENT.md, CREDITS.md, Bericht | fertig, gekürzt |
| M0 | Vorbereitung | Ausgangsstand prüfen, Auftrag ablegen, Modellwechsel in EXPERIMENT.md, Plan ergänzen | fertig |
| M1 | Bedienung und Steuerung | Tasche und Aktionsknopf, Aktionsregister, Zoom, figurbezogene Steuerung, Menü „Zeit und Wetter“, Kodex-Erklärung, offene Bedienungsbefunde | fertig (0.5.0) |
| M2 | Robustheit auf dem iPad | Grafikkontext, Ton nach Unterbrechung, Home-Bildschirm, Automatik, Startzeit, Speicherabfall | fertig (0.6.0) |
| M3 | Fehler an Figur, Pferd, Tieren und Kindern | Mantel, Greifsystem, Ausstieg aus dem Wasser, Doppeltreppe, Aufsitzen, Zügel, Kinder, Tiere, Aufträge, Laub | fertig (0.7.0) |
| M4 | Licht, Wasser und weiche Übergänge | Feuerlicht, Bachbett, Überblendung der Detailstufen, Ufer- und Ackerrand | fertig (0.8.0) |
| M5 | Tätigkeiten mit Sinn | Lagerfeuer, Trinken, Pferd trinkt, Brunnen, Hunde | fertig (0.9.0) |
| M6 | Häuser, Dorf und Gasthof | alle Gebäude begehbar, Gasthof, Dorfkirche, Äcker | fertig (0.10.0) |
| M7 | Geld und Ruf | Münzen, Preise, Ruf −10 bis +10, Räubersiedlungen, Wachposten | fertig (0.11.0) |
| M8 | Alltag, Minispiele, Überraschungen | Tagesabläufe, Hirte, Kinder, Glocke, Bogenschießen, Einfälle (kein Würfelspiel) | fertig (0.12.0) |
| M9 | Dichter Wald | Dickicht, Axt, Verstecke des Wilds, Rehe | fertig (0.13.0) |
| M10 | Abschluss | Testlauf, Nachweise, Kodex, Unterlagen, Schlussbericht | fertig (0.14.0) |
| F | Figur: Gestalt, Kleidung, Bewegung | Körperbau, Gesicht und Haare, Hände mit Fingern, Standardausstattung (Kreuzritter), Körper- und Stoffbewegung (Auftrag F) | fertig (0.15.0) |
| R | Korrekturen aus dem Spieltest (Mega-Auftrag) | Kamera und Steuerung, Durchdringungen, Kopffreiheit, Kopf und Bewohnerbewegung, Brunnen, Pferd führen und lenken, Gelände und Wege, Bewohner aus dem Figurbau | fertig (0.16.0) |
| N | Umwelt, Kirchen, Getreide, Choräle (Mega-Auftrag) | Herbstlaub, Regen und Matsch, Dorfkirche und Pfarrer, Getreide mit Schneise, Choräle | fertig (0.17.0) |
| S | Stadt (Mega-Auftrag) | Recherche und Entwurf, Mauer, Gassen und Gebäude, Bewohner, Gasthaus und Stadtkirche, Einbau | offen |

## Stand nach dem Weiterbau (Etappen M0 bis M10)

Alle Etappen M0 bis M10 sind umgesetzt, getestet und hochgeladen (Version 0.14.0). Nicht gebaut: das zweite Minispiel
(Würfeln). Offene Mängel und die Rechner zur Freigabe der Kodex-Fundstellen: `experiment/etappen/M10-abschluss.md`,
Zusammenfassung: `experiment/SCHLUSSBERICHT-M.md`. Weitere Etappen gibt es erst nach einem neuen Auftrag.

## Stand vor dem Weiterbau (Etappen G0 bis Z)

Die Etappen G0 bis E12 sind abgeschlossen. E11 und E12 gelten als abgeschlossen, wie sie sind; über den einen Gesang
aus der Kapelle hinaus gibt es keine Musik.
Der Abschluss (Z) ist gekürzt: Von der Gegenprüfung in vier Durchgängen sind die Befunde zu Inhalt und Leistung
nachgebessert, die Befunde zu Bedienung und Safari auf dem iPad nur festgehalten
(`experiment/etappen/Z-abschluss.md`). Letzter vollständiger Testlauf: alle 21 Läufe bestanden (Commit `3052d52`);
danach wurden nur noch Unterlagen geändert.
