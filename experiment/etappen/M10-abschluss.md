# M10 Abschluss

**Gebaut** (Version 0.14.0)
- **Kodex**: neu „Die Axt“ (Alltag; freigeschaltet beim ersten Hacken im Dickicht). Jetzt 81 Einträge: 19 erfunden,
  9 Rekonstruktion, 2 umstritten, 1 gesichert („Der Schanktisch“ aus dem Nebenzweig `gasthaus`, Fundstelle dort im
  Volltext gelesen), 50 ungeprüft. Zu allem Neuen der Etappen M1 bis M9 gibt es einen Eintrag: Pfennig, Ruf, Räuber und
  Wegzoll, Wache, Gasthaus (neun Einträge), Kirche, Glocke, Brunnen, Flur (Ackerbau), Tagesablauf, Weißstorch,
  Bogenschießen, Kinderspiele, Dickicht und Niederwald, Reh, Axt. Abweichungen vom Realismus stehen jeweils im Eintrag.
- **Fundstellen erneut geöffnet?** Zwei Versuche am 18.12.2026 mit 20 Adressen auf 18 Rechnern (darunter LWL,
  Universitätsbibliothek Heidelberg, Historisches Lexikon der Schweiz, Bundesbank, NABU, Wikipedia): Keine Seite ließ
  sich öffnen, die Namensauflösung scheitert, weil die Rechner außerhalb der Netzfreigabe der Sitzung liegen. Deshalb
  tragen alle Einträge, die sich nur auf Suchauszüge stützen, den Status „ungeprüft“; in M9 habe ich dafür sieben
  Einträge zurückgestuft (Pfennig, Weißstorch, Reh, Dickicht von „gesichert“; Tagesablauf, Bogenschießen,
  Kinderspiele von „Rekonstruktion“). Die Rechner zur Freigabe stehen unten.
- **Nachweise**: `node werkzeuge/nachweise.mjs --pruefe` besteht (86 Einträge für 155 Dateien unter
  `public/medien/`). Seit dem Abschluss Z sind keine externen Dateien hinzugekommen (die Dickichte benutzen das
  vorhandene Strauchbild mit). `CREDITS.md` wird aus `quellen/nachweise/` erzeugt, die Seite „Über das Spiel“ liest
  dieselben Angaben aus `public/medien/nachweise.json`; beide stimmen damit mit den Dateien überein.
- **CC BY-SA 3.0**: 38 Tondateien unter `public/medien/ton/`, alle von Wildfire Games aus dem Spiel 0 A.D.
  (https://www.wildfiregames.com/), alle bearbeitet (geschnitten, Lautheit angeglichen, in MP3 umgewandelt; Donner auf
  Mono gemischt, Regen gefiltert): `donner_fern`, `donner_nah`, `huf_hart_2` bis `_4`, `huf_weich_1` bis `_6`,
  `huhn_1` bis `_3`, `regen_leicht`, `regen_stark`, `rind_1` bis `_3`, `schaf_1`, `schnauben_1` bis `_3`,
  `schritt_kies_1` bis `_4`, `schritt_laub_1` bis `_4`, `schritt_sand_1` bis `_4`, `schwein_1`, `wiehern_1`, `wind`.
  Namensnennung: „Wildfire Games, 0 A.D., CC BY-SA 3.0“. Weitergabe unter gleichen Bedingungen: Die bearbeiteten
  Fassungen stehen ebenfalls unter CC BY-SA 3.0 und dürfen nur unter dieser Lizenz weitergegeben werden. Alle übrigen
  Dateien stehen unter CC0 1.0, CC BY 4.0 (mit Namensnennung), CC BY 3.0 (Farn im Pflanzenbild), der SIL Open Font
  License 1.1 (Schriften) oder sind eigenes Werk bzw. gemeinfrei; Einzelheiten in `CREDITS.md`.
- **Dickicht**: Die Bildkarten der Sträucher werfen keine Schatten mehr (der Schattendurchgang kannte ihre Felder im
  Pflanzenbild nicht, wie beim Unterwuchs; das spart auf „mittel“ und „hoch“ Rechenzeit).
- **Unterlagen auf dem Endstand**: `experiment/PLAN.md`, `EXPERIMENT.md` (Abschnitt „Stand nach den Etappen M0 bis
  M10“ mit den offenen Mängeln), die Notizen M7 und M8 (Quellenstatus) und der Schlussbericht
  `experiment/SCHLUSSBERICHT-M.md`.

**Tests**: `tests/x-dickicht.mjs` prüft zusätzlich, dass „Die Axt“ beim Hacken freigeschaltet wird.
Vollständiger Testlauf (`npm test`) auf dem Endstand: alle 30 Läufe bestanden (Nachweisprüfung, Bau und 28
Testdateien), 1069 von 1069 Prüfungen. Neue Funktionen sind durch Tests gedeckt (`x-ruf`, `x-alltag`, `x-dickicht` und
die Erweiterungen der älteren Tests).

**Fable-Bedarf**: keiner. Kein Auslöser aus Abschnitt 5 des Auftrags wurde erreicht: Kein Fehler blieb nach drei
grundverschiedenen Versuchen offen, keiner kehrte zweimal zurück, die Änderungen an Kernsystemen (Physik und
Figurbewegung in M9) ließen keine Tests dauerhaft brechen, die Bildkontrollen zeigten jeweils Fortschritt (das Dickicht
sah zuerst aus wie Felsbrocken, nach dem Umbau wie Gestrüpp), die Bildrate ist auf dem iPad nicht gemessen.
`FABLE-BEDARF.md` gibt es deshalb nicht.

**Offene Mängel** (Stand 18.12.2026; ausführlich in `EXPERIMENT.md`)
- Auf dem iPad ist nichts geprüft: Bildrate (Dorf mit acht gehenden Bewohnern, Gastraum, Räuberlager, Dickichte mit
  Bildkarten), Mehrfachberührung, Wiederherstellen der Grafik nach App-Wechsel, Ton nach Unterbrechung, Startzeit.
- Leistung (aus Z, offen): Gelände als ein Netz, Pferd mit 29 Zeichenaufrufen in jeder Entfernung, kein
  Leistungsvergleich an den Dorf-Standorten, Puffer und Programme bleiben nach dem Abstufen angelegt.
- Bild: Schaf, Schwein und Hund sind einfache Formen (Grafikrunde, ausdrücklich später); der Mantel weht nicht und
  legt sich beim Sitzen nicht; die Hand hat drei feste Formen; das Pferd bewegt beim Zurücktreten die Beine wie
  vorwärts; Feuerlichter werfen keine Schatten; im Brunnenschacht ist kein Wasser; Rinder liegen im Stall nicht;
  die Sträucher der Dickichte wirken von oben dünn; Rehe tragen kein Geweih.
- Spiel: Tiere und Räuber finden um große Hindernisse keinen Weg; Bewohner klettern keine Leitern (ins Bett im
  Obergeschoss werden sie versetzt) und ihr Zustand wird nicht gespeichert; Kinder haben keinen Tagesplan; Hunde folgen
  nicht ins Haus; Feiern bekommen keine zusätzlichen Gäste; der Zaun der Flur sperrt in groben Stücken; kein
  Würfelspiel; keine Jagd, keine Verhaftung, keine Strafen, kein Aufgebot (ausdrücklich später).
- Quellen: 50 Kodex-Einträge sind ungeprüft, weil sich keine Fundstelle öffnen ließ.

**Rechner zur Freigabe** (damit sich die Fundstellen des Kodex öffnen und die Einträge prüfen lassen; in
`experiment/notizen/kodex-quellen.md` stehen die Adressen):
`journals.ub.uni-heidelberg.de`, `books.ub.uni-heidelberg.de`, `archiv.ub.uni-heidelberg.de`, `hls-dhs-dss.ch`,
`www.lwl.org`, `westfalen.museum-digital.de`, `st.museum-digital.de`, `www.babs.admin.ch`, `emono.unibas.ch`,
`bundesbank.de`, `www.historisches-museum-frankfurt.de`, `publikationen.ub.uni-frankfurt.de`, `uni-regensburg.de`,
`static.uni-graz.at`, `www.nabu.de`, `natureg.hessen.de`, `www.sdw.de`, `www.spektrum.de`, `de.wikipedia.org`,
`en.wikipedia.org`, `dewiki.de`, `khm.at`, `www.metmuseum.org`, `www.tu-chemnitz.de`, `kulturerbe.niedersachsen.de`,
`www.zobodat.at`, `sourcebooks.web.fordham.edu`, `avalon.law.yale.edu`, `phaidra.vetmeduni.ac.at`,
`edoc.ub.uni-muenchen.de`, `journals.wlb-stuttgart.de`, `publikationen.badw.de`, `warwick.ac.uk`.
