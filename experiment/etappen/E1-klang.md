# E1 Klang

**Neu**
- Echte Aufnahmen statt reiner Synthese (`src/ton/klang.js` Wiedergabe, `src/erweiterungen/klang.js` Anbindung,
  Inhalte in `src/daten/klang.js`, Stellschrauben in `src/config/klang.js`):
  - Umgebung als Schleifen mit weicher Überblendung: Vögel am Tag (nach Jahreszeit, Wetter und Landschaft: im Wald
    Waldvögel und Tauben, über dem Feld Lerche und Schwalbe, im Winter vor allem Krähen), Grillen in Sommernächten,
    Wind (im Wald Laub, im Winter kahle Äste), Regen in zwei Stärken, Donner nach Nähe, Bach und Teichufer als
    räumliche Quellen, Feuer am nächsten Feuer (leise auch die Fackel).
  - Einzelklänge mit mehreren Varianten: Schritte je Untergrund (Gras, Erde, Kies, Holz, Schnee, Sand, Matsch),
    Hufschlag hart und weich, Schnauben, Wiehern, Tür, Truhe, Laden, Brunnen, Hammer auf dem Amboss.
  - Hoftiere an Stall und Scheune (Huhn, Schaf, Rind, Schwein; nur am Tag und in Hörweite), der Hahn bei
    Tagesanbruch, der Waldkauz in der Nacht, die Glocke der Kapelle um 6 und 18 Uhr (prozedural erzeugt).
  - Räumlicher Klang (Pegel nach Entfernung, Links/Rechts nach Richtung zur Kamera), im Haus gedämpfte
    Außengeräusche (Tiefpass), begrenzte Zahl gleichzeitiger Stimmen (8/12/18/24 je Grafikstufe).
  - Regler „Umgebung“ in den Einstellungen. Solange eine Datei nicht geladen ist oder fehlt, klingen die bisherigen
    prozeduralen Klänge; deren Zähler behalten ihre Bedeutung.
- Werkzeug `werkzeuge/klang/baue.py` mit `rezept.json`: schneidet, gleicht die Lautheit an und wandelt die
  Quelldateien nach MP3 (nachvollziehbar, wiederholbar).

**Externe Dateien**: 108 Tondateien unter `public/medien/ton/`, zusammen 5,0 MB (MP3), geladen nach dem Start im
Hintergrund. Quellen: Oculus Audio Pack 01 (CC BY 4.0), 0 A.D. von Wildfire Games (CC BY-SA 3.0), Aufnahmen von
freesound unter CC0 (über frei lizenzierte Sammlungen auf GitHub), Kenney RPG Audio (CC0), eine gemeinfreie Aufnahme.
Einzelnachweise: `quellen/nachweise/klang.json`, `CREDITS.md`, Seite „Über das Spiel“.

**Abweichungen von der CLAUDE.md**: Ton nicht mehr nur prozedural (Auftrag des Experiments).

**Quellenstatus Glocke**: Läuten am Morgen und am Abend ist eine Annahme (Rekonstruktion, ungeprüft): Für ein Dorf
um 1200 sind feste Läutezeiten nicht gesichert; das abendliche Ave-Läuten ist erst später belegt.

**Leistung**: keine zusätzlichen Zeichenaufrufe. Speicher für entschlüsselte Tondaten einige zehn Megabyte;
höchstens 8 bis 24 gleichzeitige Stimmen je Grafikstufe.

**Ungetestet**: der Höreindruck (im Testbrowser lässt sich nichts anhören; geprüft wurden Pegel, Spektrogramme und
die Einstellungen der Tonknoten), das Abspielen in Safari auf dem iPad, die Ladezeit über Mobilfunk.

**Fertigstellung**: Die Etappe wurde durch das Nutzungskontingent unterbrochen und danach abgeschlossen. Dabei
wurden drei Prüfungen berichtigt, die am „zuletzt gespielten Klang“ hingen (ein anderer Klang konnte dazwischenkommen),
und die Messungen am Tonausgang gelten als nicht messbar, wenn der langsame Testrechner kein Signal erfasst.
