# E11 Oberfläche und Musik

Ziel: Menüs und Anzeigen passen zur Zeit und bleiben auf dem iPad bestens bedienbar; Musik der Zeit erklingt
sparsam und abschaltbar.

## Umfang

1. **Gestaltung:** Menüs, Startbildschirm, Ladeanzeige, Kodex und Journal in Pergament-Anmutung (prozedural mit
   CSS/SVG: Papierton, feine Körnung, Tintenfarbe, rote Auszeichnung wie Rubrizierung, schlichte Rahmen und
   Initialen nach romanischen Vorbildern; keine Fantasy-Ornamentik). Schrift mit freier Lizenz über npm
   (`@fontsource/…`, Lizenz prüfen, Dateien ins Projekt einbinden und nachweisen): eine gut lesbare Textschrift und
   eine Auszeichnungsschrift, die an Buchschriften um 1200 erinnert; Fraktur und Textura sind zu spät. Umlaute und ß
   prüfen. Systemschrift als Rückfall.
2. **Bedienelemente im Spielbild:** Symbole statt nur Text (als SVG gezeichnet: Fackel, Auge, Sattel, Hand,
   Sprung, Schleichen, Sprint), dezente halbtransparente Flächen, deutliche Rückmeldung bei Berührung; die Anzeigen
   (Zeit, Wetter, Ausdauer) kleiner und ruhiger; Option „Anzeigen ausblenden, wenn nichts zu tun ist“.
   Lage und Größe von Stick und Tasten bleiben (Vorgaben der `CLAUDE.md`), alle Kennungen der Elemente ebenso
   (die Tests greifen darauf zu).
3. **Musik** (Erweiterung `musik`): wenige belegte Melodien aus der Zeit, vom Spiel selbst mit synthetischen Klängen
   gespielt (gezupfte Saite für Harfe/Psalterium, Flöte, gestrichene Fidel als einfache Klangerzeugung im
   Web-Audio). Nur Melodien, deren Tonfolge du aus einer nachprüfbaren Quelle übernehmen kannst (z. B. Walthers
   Palästinalied; Quelle und Überlieferung in der Notiz, Quellenstatus im Kodex, falls vorhanden); nichts aus dem
   Gedächtnis ergänzen. Einsatz sparsam: auf dem Startbildschirm, beim Betreten des Dorfs am Abend durch einen
   Spielmann am Feuer (als Figur sichtbar, die Musik kommt räumlich von ihm), sonst Stille. Eigener Regler und
   Ausschalter „Musik“.

## Vorgaben

- Lesbarkeit vor Schmuck: Schriftgröße, Kontrast und Zeilenlänge auf dem iPad prüfen (Aufnahmen 1024×768 und 820×1180).
- Kein Nachladen von fremden Servern; Schriften als Dateien im Projekt.

## Abnahme

`tests/x-oberflaeche.mjs`: alle Menüseiten lassen sich öffnen, Elemente behalten ihre Kennungen, Symbole vorhanden,
Musikregler wirkt, Melodie startet und endet, keine Konsolenfehler; die Tests der Stufen 1 bis 4a bestehen.
Aufnahmen aller Menüseiten und des Spielbilds auf Tablet-Größe.
