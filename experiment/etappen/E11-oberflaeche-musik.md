# E11 Oberfläche und Musik (in Arbeit)

Stand der Bearbeitung (wird laufend nachgeführt):

- fertig: Schriftdateien im Projekt (`public/medien/schrift/`: Vollkorn 400/600/kursiv als Textschrift, Uncial Antiqua
  als Auszeichnungsschrift; beide SIL OFL 1.1 aus den npm-Paketen `@fontsource/vollkorn` und
  `@fontsource/uncial-antiqua` 5.3.1, unverändert, lateinischer Zeichenvorrat mit Umlauten und ß geprüft), Nachweise
  in `quellen/nachweise/schrift.json`, `@font-face` mit `font-display: swap` in `src/oberflaeche/stil.css`.
- als Nächstes: (1) Pergament-Gestaltung aller Menüs und Seiten, (2) Symbole der Bedienelemente und ruhigere
  Anzeigen mit Option zum Ausblenden, (3) Musik, soweit eine nachprüfbare Quelle der Tonfolge erreichbar ist;
  Test `tests/x-oberflaeche.mjs`.
