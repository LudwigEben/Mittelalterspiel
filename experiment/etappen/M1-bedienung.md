# M1 Bedienung und Steuerung

**Gebaut** (Version 0.5.0)
- **Tasche** (`erweiterungen/tasche.js`, Knopf in der Leiste oben rechts, Taste T): Fenster mit allem, was die Figur
  mitführt (Kacheln mit Symbol und Anzahl), Pfennige, getragene Ausrüstung. Ein Gegenstand lässt sich wählen und in die
  rechte Hand nehmen, benutzen („Feuer anlegen“), essen oder ablegen; die Fackel lässt sich dort anzünden und löschen.
  „Ausrüstung wählen (Testhilfe)“ führt zur bisherigen Seite. Das Spiel ruht, solange die Tasche offen ist.
- **Hand** (`figur/handgegenstaende.js`): Krug, Becher, Brot, Apfel, Holzscheit, Messer, Seil, Beutel, Angel, Fisch und
  die Axt der Ausrüstung lassen sich in der rechten Hand tragen (eigene Form, Tragehaltung des Arms, der Gegenstand steht
  aufrecht). Die Fackel steckt jetzt in der linken Hand, damit beides zugleich geht. Neu in der Grundausstattung: der
  **Becher** (bleibt am Gürtel; ältere Spielstände bekommen ihn beim Laden).
- **Aktionen mit dem Gegenstand in der Hand**: „Brot essen“ (drei Bissen), „Feuer anlegen“ (Holzscheit), „Wasser
  trinken“ am Ufer von Bach und Teich (knien, mit dem Becher schöpfen, trinken; Ausdauer +35). Was die Figur in der Hand
  hält, reicht sie einem Dorfbewohner zuerst.
- **Aktionsknopf und Auswahlleiste**: Das Bedienelement der Interaktion trägt je nach Lage ein Symbol (36 Symbole, unter
  anderem Sprechblase, Handschlag, Umarmung, Streicheln, Geben, Becher, Feuer, Holz, Angel, Glocke, Tür, Truhe, Laden,
  Schemel, Mondsichel, Leiter, Eimer, Mühlebrett, Strick). Sind mehrere Aktionen möglich (mehrere Ziele in Reichweite
  oder mehrere Aktionen an einem Ziel), stehen bis zu drei weitere als Leiste darüber; antippen löst aus, auf der
  Tastatur die Ziffern 1 bis 3 (nicht während eines Gesprächs).
- **Aktionsregister** (`K.interaktion.registriereAktion`, `K.erweiterungen.aktionen.registriere`): Aktionen, die an
  Zielen einer Art zusätzlich angeboten werden. Eingetragen sind nur friedliche: **Hand schütteln** und **Umarmen**
  (Bewohner und Hirte; Kinder folgen mit M3), beide als kurze Bewegung beider Figuren (die Hände treffen sich; beim
  Umarmen liegen die Arme um den Rücken des anderen). Der Schmied legt dabei den Hammer weg.
- **Zoom**: zwei Finger auseinander bzw. zusammen (stört Stick, Knöpfe und Wischen nicht; Stick und Zoom gehen
  zugleich), am Computer das Mausrad. Weg bis etwa 5,6 m Abstand; heran bis 1,8 m, darüber ein **Fernblick** aus
  Augenhöhe mit engem Bildwinkel (bis etwa 26°): Die Figur verdeckt dann nichts (Kopf ausgeblendet wie in der Ego-Sicht).
  Gezoomt dreht die Kamera entsprechend feiner. Die Kamerakollision bleibt. Beim Reiten weiter weg nur bis Faktor 0,7.
- **Figurbezogene Steuerung** (Einstellungen, Standard aus): Stick hoch vorwärts in Blickrichtung der Figur, runter
  rückwärts (langsam, 1,7 m/s, Blickrichtung bleibt), links und rechts dreht die Figur sich auf der Stelle. Zu Pferd:
  zur Seite lenkt es im Bogen, runter tritt es langsam zurück (0,7 m/s).
- **„Kamera folgt der Blickrichtung“** geprüft und nachgebessert: Bei schräg gehaltenem Stick lief die Figur bisher im
  Kreis (Rückkopplung: Die Kamera schwenkte nach, damit drehte sich die Richtung des Sticks mit). Jetzt bleibt die
  Bezugsrichtung fest, solange die Kamera nachschwenkt; zu Fuß und zu Pferd geprüft.
- **Testhilfe „Zeit, Wetter und Ruf“** (Hauptmenü, `erweiterungen/testhilfen.js`): Jahreszeit (springt in deren Mitte,
  Winter mit Schnee und Eis), Tageszeit (Morgen, Mittag, Abend, Nacht) und Wetter getrennt; Schnee nur im Winter, Regen
  und Gewitter nicht im Winter. Die Uhrzeit bleibt beim Wechsel der Jahreszeit stehen und umgekehrt (verschobener
  Jahreslauf, im Spielstand). „Zur nächsten Jahreszeit“ ohne Zeitraffer, ohne die Uhrzeit zu verstellen. Dazu der
  **Ruf** als Regler über die ganze Skala und „Zum Dorf“. Diese Testhilfen stehen nicht mehr in den Einstellungen.
- **Kodex**: Beim ersten Öffnen eine kurze Erklärung (freiwilliges Nachschlagewerk, Einträge durch Entdecken und
  Erleben, nichts wird abgefragt), danach nicht mehr.
- **Bedienungsbefunde der Gegenprüfung behoben**:
  - Keine Knöpfe mehr mit „click“: Knöpfe im Spielbild lösen bei der Berührung aus (Menü, Abbrechen im Zeitraffer,
    Hinweis, Auswahlleiste, Tasche); Knöpfe in Menüseiten, auf dem Startbildschirm und in der Diagnose beim Antippen
    (Loslassen ohne Wischen, `oberflaeche/tippen.js`). Beides funktioniert, während ein anderer Finger den Stick hält.
  - Meldungen liegen auf einer eigenen obersten Ebene: über Tafeln, Tasche, Spielbrett und Startbildschirm.
  - „Über das Spiel“ und Tasche: Kopfzeile mit „Zurück“ bzw. „Schließen“ bleibt beim Rollen stehen.
  - Mühle: Das Menü liegt über dem Brett, das Brett reagiert in der Pause nicht, Sprechblase und Meldungen liegen
    darüber.
  - Startbildschirm: Fehler beim Einlesen eines Codes sind sichtbar; die Code-Seite deckt ihn ganz ab.
  - Fotomodus: M (wie Esc) beendet ihn, statt ein unsichtbares Menü zu öffnen.
  - Bedienelemente mindestens 44 Bildpunkte (Diagnose, Fotomodus, Auswahlfelder, Regler); im Test für Spielbild und
    neun Menüseiten geprüft.
  - Anbindebalken: „Aufsitzen“, „Pferd anbinden“ und „Pferd losbinden“ erscheinen nur, wo die Figur den Standpunkt
    erreicht (nicht mehr jenseits des Balkens). Kommt die Figur links nicht an das Pferd, sitzt sie von rechts auf.
  - Truhe, Bett und alles andere in einem Haus lassen sich nur von drinnen anwählen (Türen ausgenommen); ebenso
    Bewohner (für M8, wenn sie in den Häusern sind).

**Zweck im Spiel**
- Tasche: Man sieht, was man hat, und bekommt es schnell in die Hand, ohne Umweg über das Menü.
- Hand: Was die Figur hält, bestimmt, was sie tun kann (essen, trinken, Feuer machen, jemandem etwas geben).
- Aktionsknopf mit Symbolen und Leiste: Man sieht auf einen Blick, was hier möglich ist, und wählt ohne Untermenü.
- Hand schütteln: Wer jemandem zum ersten Mal die Hand gibt, lernt ihn kennen (ein wenig Ruf, Meldung).
- Umarmen: Vertraute nehmen sie an (Mechthild gibt danach einen Apfel mit), andere lehnen ab und sagen es.
- Zoom: Tiere und Umgebung aus der Nähe ansehen, ohne hinzulaufen.
- Figurbezogene Steuerung: für alle, die lieber „wie ein Fahrzeug“ steuern; beim Reiten einfacher.
- Testhilfe: alle Jahreszeiten, Tageszeiten, Wetterlagen und Rufstufen ausprobieren, ohne sie zu erspielen.

**Wie figurbezogene Steuerung und „Kamera folgt“ zusammenwirken**
- Kamerabezogen (Standard): Der Stick zeigt die Richtung im Bild. Ist „Kamera folgt der Blickrichtung“ an, schwenkt die
  Kamera gedämpft hinter Figur bzw. Pferd, aber nur bei Stick nach vorn (bis 60° zur Seite, je schräger, desto
  schwächer) oder im Stand; Stick zur Seite oder nach hinten dreht sie nicht. Solange sie dabei nachschwenkt, gilt für
  den Stick die Richtung von dem Augenblick an, in dem das Nachschwenken begann; lässt man den Stick los oder wischt,
  gilt wieder die Blickrichtung der Kamera. So kann das Nachschwenken die Laufrichtung nicht verdrehen.
- Figurbezogen: Der Stick bezieht sich auf die Figur bzw. das Pferd, nicht auf die Kamera. Die Kamera folgt deshalb immer
  gedämpft (2,6/s) hinter die Figur; nach dem Wischen ruht das Nachführen 1,2 s. Die Einstellung „Kamera folgt“ spielt
  dann keine Rolle. In der Ego-Sicht dreht Stick links und rechts den Blick und mit ihm die Figur.

**Entscheidungen** (änderbar)
- 4.1 umgesetzt: figurbezogene Steuerung als Umschalter, Standard bleibt kamerabezogen; Drehen zu Fuß 2,4 rad/s,
  rückwärts 1,7 m/s ohne Sprint; das Pferd tritt mit 0,7 m/s zurück und lenkt zur Seite im Bogen (kein Drehen auf der
  Stelle, wie in der `CLAUDE.md`).
- 4.2 umgesetzt: Jeder Gegenstand mit Form lässt sich jederzeit in die Hand nehmen; die Axt nur, wenn die Figur sie trägt.
- Der Aktionsknopf erscheint nur, wenn etwas zu tun ist (wie bisher), an fester Stelle über „Aufsitzen“; ein leerer
  Knopf ohne Wirkung schien mir verwirrender. Lage und Größe stehen in `src/config/bedienung.js`.
- Die Tasche sitzt in der Leiste oben rechts (ganz links); unten rechts ist der Platz durch Stick, Sprung, Sprint,
  Schleichen, Aufsitzen und Aktion belegt, und die Tasche braucht man seltener als diese.
- Fackel in der linken Hand (vorher rechts), damit Fackel und Gegenstand zugleich gehen.
- Knöpfe in Menüseiten lösen beim Loslassen aus, nicht beim ersten Berühren: Sonst löste jedes Rollen einer langen Seite
  einen Knopf aus. Sie reagieren trotzdem, während ein anderer Finger den Stick hält.
- Umarmen: nur, wen man schon kennt (Händedruck) oder wenn man im Dorf mindestens „bekannt“ ist; Wernher, Berthold,
  Mechthild, Dietrich und Ulrich nehmen an, Gertrud, Irmgard, Konrad und Adelheid lehnen ab (frei erfunden, heiter).
- Der erste Händedruck mit jemandem gibt +1 Ruf (einmal je Person, keine Schleife).
- Zeit-Testhilfe springt in die Mitte der Jahreszeit (dort zeigt sie sich am deutlichsten); im Winter mit Schneedecke 0,85
  und tragendem Eis, sonst ohne Schnee und Eis.
- „Wasser trinken“ steht an jedem Ufer zur Verfügung, weil der Becher immer dabei ist; mit dem Krug in der Hand trinkt
  die Figur aus dem Krug.

**Historisches**: Händedruck als Gruß und Umarmung unter Vertrauten: für Ort und Zeit ungeprüft (im Kodex noch kein
Eintrag; folgt mit M10). Alle Reden frei erfunden. Ein hölzerner Trinkbecher gehört zur einfachen Ausstattung: ungeprüft.

**Tests**: neue Datei `tests/x-bedienung.mjs` (55 Prüfungen, Tastatur und Touch, auch mit gehaltenem Stick über
Mehrfachberührung). Vollständiger Testlauf (`npm test`, 22 Läufe, 45 Minuten): alle bestanden; `x-tiere` lief nach der
letzten Änderung der Beschriftungen („Hund streicheln“) noch einmal einzeln (28 von 28). Angepasst, weil sich das Verhalten bewusst geändert hat: `stufe2` (nächste Jahreszeit sofort statt
im Zeitraffer, über das neue Menü), `stufe3` und `x-oberflaeche` (Wetterwahl nicht mehr in den Einstellungen, neue
Einstellung), `stufe4a` („Zum Dorf“ im neuen Menü; der Becher zählt zu den mitgeführten Dingen), `x-figuren` (Fackel in
der linken Hand). Die Hilfen `T.jahr` der Tests setzen den neuen Versatz des Jahreslaufs zurück.

**Ungeprüft**: alles auf dem iPad selbst (Mehrfachberührung in Safari, Zoom mit zwei Fingern auf dem Gerät, ob Safari
beim Antippen in Menüseiten zuverlässig auslöst), Ton der neuen Abläufe (keine eigenen Geräusche), Leistung.

**Grenzen**: Beim Zurücktreten bewegt das Pferd die Beine wie im Vorwärtsschritt. Die Gegenstände haben noch keine
eigenen Griffhaltungen der Hand (das Greifsystem folgt in M3), das Trinken am Ufer ist ein einfacher Ablauf (M5 baut ihn
aus). Kinder lassen sich noch nicht ansprechen (M3). Während eines Ablaufs bleibt der Gegenstand in der Hand, auch wenn
die Hand dabei etwas anderes tut.
