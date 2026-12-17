# E11 Oberfläche und Musik (in Arbeit)

Stand der Bearbeitung (wird laufend nachgeführt):

- fertig: Schriftdateien im Projekt (`public/medien/schrift/`: Vollkorn 400/600/kursiv als Textschrift, Uncial Antiqua
  als Auszeichnungsschrift; beide SIL OFL 1.1 aus den npm-Paketen `@fontsource/vollkorn` und
  `@fontsource/uncial-antiqua` 5.3.1, unverändert, lateinischer Zeichenvorrat mit Umlauten und ß geprüft), Nachweise
  in `quellen/nachweise/schrift.json`, `@font-face` mit `font-display: swap` in `src/oberflaeche/stil.css`.
- fertig (zweiter Anlauf, geprüft mit `tests/x-oberflaeche.mjs`, 16 Prüfungen, und Aufnahmen 1024×768): Pergament-Gestaltung
  aller Menüseiten, des Startbildschirms mit Ladebalken, des Baukastens, von Zeitraffer und Mühlebrett
  (`src/oberflaeche/stil.css` und die CSS-Dateien der Erweiterungen); Symbole der Bedienelemente als SVG-Masken
  (`src/oberflaeche/symbole.js`), Rückmeldung bei Berührung (Klasse `gedrueckt`), kleinere Anzeigen, Erweiterung
  `anzeigen` mit der Option „Anzeigen ausblenden, wenn nichts zu tun ist“ (`src/config/anzeigen.js`).
- als Nächstes: Aufnahmen 820×1180 ansehen und nachbessern; (3) Musik, soweit die Tonfolge belegbar ist
  (Vorarbeit unter `quellen/musik/`, noch nicht im Branch).
