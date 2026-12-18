# F Figur: Gestalt, Kleidung, Bewegung

**Gebaut** (Version 0.15.0). Auftrag: `experiment/auftraege/F-auftrag.md`; Recherche und Gegenprobe (Phase A):
`experiment/notizen/figur-recherche.md`; Kontaktbögen: `experiment/notizen/figur-bilder/` (acht Bögen).

## Neu

- **F1 Körperbau** (`src/figur/figur.js`): Schultern 0,118 → 0,128 H (+8 %), Brust +6 % bei gleicher Taille; Oberarm
  1,34-mal so stark wie der Unterarm, Oberschenkel 1,41-mal so stark wie die Wade; Ellbogenspitze (10,3 mm),
  Kniescheibe (12,1 mm), Kniekehle (5,7 mm) und Knochen an Handgelenk (8,2 mm) und Knöchel (12,1 mm) als Wölbungen der
  Oberfläche. Längen, Hüfthöhe und Haltepunkte unverändert.
- **F2 Gesicht und Haare** (`src/figur/gesicht.js`): Kopf als Gitter mit dichter Gesichtspartie (Brauenbögen,
  Augenhöhlen, Wangenknochen, Kiefer, Kinn); Augen mit Augapfel, Iris, Pupille, Ober- und Unterlid; Brauen, Nase mit
  Flügeln und Nasenlöchern, Lippen, Ohrmuscheln; Haar aus spitzen Büscheln über der Kappe (hoch 120, mittel 80,
  niedrig 40, einfach 12, ein Netz). Sechs Feinregler im Baukasten (Augenabstand, Augengröße, Nasenlänge,
  Nasenbreite, Mundbreite, Kinnbreite, je −1 bis +1) mit Nahsicht des Kopfes; Spielstand Version 6, Codes der
  Version 5 laden mit Reglern auf 0.
- **F3 Hände** (`src/figur/hand.js`): Handfläche mit Daumenballen und Knöcheln, Daumen mit zwei, Finger mit drei
  Gliedern, Kuppen und Nägel; Haltungen offen, Faust, hohl und neu Zügelgriff, gelöst aus dem Griffmaß in `HALTEN`
  (die Finger schließen Gelenk für Gelenk, bis die Kuppe den Griff berührt); Wechsel weich in 0,15 s; die Hand bleibt
  im Netz des Unterarms. Zügelgriff beim Reiten (`main.js`).
- **F4 Standardausstattung** (`src/daten/gegenstaende.js` `AUSSTATTUNG_STANDARD`, `src/inventar/inventar.js`): Ein
  neues Spiel (auch über den Baukasten) beginnt in Kotte (waidblau), Beinlingen, Schuhen, Gürtel, Kettenhemd, weißem
  Waffenrock mit schwarzem Kreuz vorn und hinten, weißem Mantel mit kleinem schwarzem Kreuz auf der linken Brust,
  Schwert und Becher (Schwert statt Übungsschwert: Entscheidung nach Abschluss der Etappe, Version 0.15.1). Laden und
  Code behalten die gespeicherte Ausstattung, alte Stände ohne Angabe die des Knappen. Weiß nur in der Farbtabelle des
  Mantels. Ringgeflecht als Kachel mit Normalenkarte (Ring etwa 1 cm, auf
  „einfach“ die schlichte Kachel); Kettenhemd mit zurückgeschlagener Kapuze (Kragen und Rolle im Nacken). Die Kreuze
  sind Aufnäher auf den Facetten des Stoffs im Netz des Waffenrocks bzw. Mantels. Waffen am Gürtel sitzen außen am
  Rock. Kodex: Kettenhemd, Waffenrock, Mantel.
- **F5 Körperbewegung** (`src/figur/beine.js`, `src/figur/stoff.js`, Erweiterung `figuren`): Becken und Schultergürtel
  drehen im Gang gegenläufig um die Hochachse, der Kopf gleicht aus, Rock und Gewand drehen im Shader mit; Ellbogen
  nach Tempo stärker gebeugt; Sprint beim Antritt stärker vorgeneigt, bei vollem Tempo aufrechter; Atmen im Stand,
  Blinzeln alle 3 bis 6 s (auf „einfach“ ohne). Fußsetzen, Schrittlängen und Gangphysik unverändert.
- **F6 Stoffbewegung** (`src/figur/tuch.js`, Werte `src/config/figurdetail.js` `tuch`): Mantel und Saum des äußeren
  Rocks als Gitter aus Massepunkten mit Federn (Verlet) im Weltraum, oben an Schultern bzw. Hüfte befestigt;
  Schwerkraft, Luftwiderstand gegen den Wind mit Böen (drinnen ohne), Kollision mit Kapseln für Beine, Arme und Rumpf,
  mit dem Rumpfprofil des Pferdes samt Sattel und mit dem Boden. Sichtbar bleiben die vorhandenen Netze; ihre Ecken
  folgen dem Gitter, dazu dynamische Falten aus der örtlichen Stauchung. Am Pferd ist der Rocksaum vorn und hinten
  geschlitzt, jede Hälfte fällt an ihrer Seite herab. Nach einem Sprung der Figur beginnt das Tuch in Ruhe neu.
- **Tests und Werkzeuge**: `tests/x-figur-f.mjs` (46 Prüfungen mit Zahlen), `werkzeuge/figuren/nah.mjs` um Bildfolgen,
  Wind, Reiten, Aufsitzen, Bank und Ego-Bild ergänzt, `werkzeuge/figuren/netze.mjs` (Netze und Dreiecke je Teil),
  `werkzeuge/figuren/winkel.mjs` (Gelenkwinkel).

## Entscheidungen

- **Verfahren des Stoffs**: Verlet-Gitter auf der CPU (Mantel 10 × 6, Rocksaum 8 × 3 Punkte auf „hoch“ und „mittel“
  bei 60 Teilschritten je Sekunde; „niedrig“ 7 × 4 und 6 × 3 bei 30; „einfach“ ohne Simulation mit der bisherigen
  Schwingung des Mantels). Nur so entstehen Trägheit je Stelle und Kollision mit dem Pferd; ein reiner Vertex-Shader
  kann beides nicht, eine Rechnung auf der Grafikkarte lohnt für 84 Punkte nicht. Die befestigten Punkte rücken über
  die Teilschritte eines Bildes gleichmäßig vor; sonst schlug der Mantel bei 30 Bildern je Sekunde im Galopp nach
  vorn (gemessen: vorderster Punkt −0,03 m statt −0,27 m hinter dem Körper). Die Querbiegung des Mantels wehrt nur
  Dehnung ab (sonst spannte sich der Mantel auf der Kruppe wie ein Schirm); die Längsbiegung bleibt beidseitig. Neu
  berechnet werden nur die Normalen der bewegten Ecken.
- **Technik der Hand**: starre Glieder, deren Lage die CPU nur während eines Wechsels der Haltung in den Puffer des
  Unterarms schreibt (Skelettprinzip ohne `SkinnedMesh`); ohne Wechsel kostet die Hand nichts, im Wechsel 0,016 ms je
  Bild. Gemessen gegen Morph-Ziele: Eine Mischung der Formen wiche im Wechsel bis 23,1 mm, bei Zwischengrößen des
  Griffs bis 11,7 mm von der gelenkweise gebeugten Lage ab (die 3-mm-Grenze für die Kuppen wäre nicht zu halten).
- **Lage des Kreuzes**: Waffenrock vorn und hinten mittig, 27 × 18 cm; Mantel auf der linken Brust nahe der Schulter,
  7 × 4,5 cm, nur auf weißem Mantel. Die Seite links ist eine Spielentscheidung (Auftrag), nicht belegt.
- **Teststart**: Die Standardausstattung (Kreuzritter mit Schwert) gilt nur, solange es keine Geschichte gibt, damit
  das Spiel ausprobiert werden kann. Mit dem Prolog beginnt die Figur wieder als Knappe in einfacher Kleidung mit
  Übungswaffe und erhält das Schwert bei der Schwertleite (`CLAUDE.md`). Der Mantel mit Kreuz ist die Tracht des
  Deutschen Ordens; er passt weder zu einem Ritter im Dienst eines weltlichen Herrn noch zu einem Weg in die Acht.
- **Rocksaum am Pferd geschlitzt**: Der geschlossene Ring drückte sich über dem Widerrist als weiße Fläche vor die
  Brust. Der Schlitz ist nur am Pferd offen (Aufsitzen, Reiten, Absteigen); zu Fuß bleibt der Ring geschlossen.
- **Prüfweg**: Ältere Browsertests beginnen weiter mit der Ausstattung des Knappen (Schalter in `tests/hilfe.mjs`),
  damit sie Schwimmen, Reiten und Kleidung wie bisher prüfen; `x-figur-f` prüft die Standardausstattung.

## Messwerte

**Leistung je Stufe** (Spielfigur in Standardausstattung mit Schwert, ohne Schattenlauf; `x-figur-f`, `nah.mjs`; mit dem
Übungsschwert waren es je Stufe 80 Dreiecke weniger):

| Stufe | Zeichenaufrufe (Budget) | Dreiecke (Budget) | Stoff |
| --- | --- | --- | --- |
| hoch | 19 (32) | 12 150 (14 000) | 84 Punkte, 60/s, 0,18–0,21 ms je Bild |
| mittel | 19 (32) | 10 470 (12 000) | wie hoch |
| niedrig | 19 (26) | 8 672 (9 000) | 46 Punkte, 30/s, 0,07–0,11 ms |
| einfach | 19 (22) | 6 922 (7 000) | keine Simulation |

Vor der Etappe: Ritter mit allem 25 Zeichenaufrufe, bis 6 000 Dreiecke. Die Rechenzeit stammt aus dem Testbrowser
(Software-Grafik); sie ist kein Leistungsnachweis für das iPad. `entsorge()`: Nach elf Neubauten der Figur bleiben
155 Geometrien und 27 Texturen. Texturen der Figur: Kacheln und Normalenkarte je 64 × 64 Bildpunkte (Budget 256 × 256).

**Schwimmen mit Standardausstattung** (16,8 kg, davon Kettenhemd 11 kg und Schwert 1,2 kg): im Teich 13,8 m in 18,1 s,
dann setzt das Spiel die Figur ans Ufer zurück (mit dem Übungsschwert, 16,5 kg: 14,4 m in 18,7 s). Der Bach ist an der
Stelle z = −90 auf 5,8 m Breite schwimmtief und wurde in der Messung überquert. Die Schwimmregel ist unverändert.

**Stoff**: Nach dem Anhalten 1 401 mm/s, nach 3 s 1,9 mm/s gegen die Schultern; Wind Stärke 1 von der Seite: Saum bis
18,6 cm ausgelenkt, Böen 6,9 cm; Galopp (12,8 m/s): 24,6° gegen die Ruhelage (Grenze 40°); Eindringen in Pferd, Beine
und Rumpf höchstens 0,1 mm (Trab, Galopp, Absteigen, Aufsitzen, Abspringen, Lauf); Saum im Galopp bei 60, 30 und 20
Bildern je Sekunde 64, 64 und 67 cm hinter dem Körper.

**Bewegung: Soll gegen Ist** (Grad; Ist mit `winkel.mjs`, Stufe „mittel“, je Lage kleinster bis größter Wert):

| Lage | Größe | Soll (Recherche) | Ist vorher | Ist nachher |
| --- | --- | --- | --- | --- |
| Laufen 4,8 m/s | Knie im Schwung | 90 bis 125 | 5–90 | 5–90 |
| Laufen | Hüfte | Beugung etwa 55 | −25 … 47 | −25 … 47 |
| Laufen | Becken / Schultern um die Hochachse | etwa ±5, gegenläufig | 0 / 0 | ±4,0 / ±4,2 |
| Laufen | Ellbogen | etwa 90 (ungeprüft), Ziel 75–85 | 58–68 | 70–82 |
| Sprint 7,7 m/s | Knie im Schwung | 90 bis 125 | 5–119 | 5–119 |
| Sprint | Becken / Schultern | gegenläufig | 0 / 0 | ±5,0 / ±6,2 |
| Sprint | Rumpfneigung | Antritt stärker, Höchsttempo aufrechter | 12–25 (größte bei Höchsttempo) | 28 Antritt, 18 bei Höchsttempo |
| Stehen | Atmen | 1–2 cm Hub | keins | 1,3–1,4 cm |
| Stehen | Blinzeln | alle 3–6 s | keins | 10 Bilder Lidschluss in 9 s |
| Stehen | Knie | fast gestreckt | 19,8 | 19,8 (Maße unverändert, siehe Grenzen) |
| Reiten Schritt | Knie | 80–90 (lange Bügel um 1200 eher gestreckt) | 84–85 | 84–85 |
| Reiten Galopp | Rumpf | – | 3–20 | 3–20 |

**Vollständiger Testlauf** (`npm test`, Endstand): Nachweise in Ordnung, 30 von 31 Läufen bestanden, 1114 von 1115
Prüfungen. Rot ist in `stufe3b` die Prüfung „Stick zur Seite oder nach hinten: Die Kamera dreht nicht weiter“: Sie
hält die Taste 3 s in Echtzeit und erwartet danach die Figur umgedreht. Steht die Automatik der Grafikstufe in diesem
Moment noch auf „mittel“, rechnet der Testbrowser nur etwa 2 Bilder je Sekunde (je Bild höchstens 0,05 s Spielzeit,
in 3 s also etwa 0,3 s), und die Kehrtwende wird nicht fertig; auf „niedrig“ (5 bis 7 Bilder je Sekunde) gelingt sie.
Die Bildrate ist vor und nach der Etappe gleich (gemessen auf „mittel“ und „niedrig“, mit und ohne Tuch); wann die
Automatik abstuft, hängt von den Laufzeiten der vorangehenden Abschnitte ab. Einzelläufe: Endstand einmal grün,
zweimal rot; Stand nach F5 zweimal grün. Die Prüfung ist nicht angepasst (die Anforderung ist unverändert).

## Abweichungen vom Auftrag

- **Hand** (4.3 d): weder Skelett noch Morph-Ziele, sondern starre Glieder mit Schreiben in den Puffer (Begründung
  unter Entscheidungen).
- **Rocksaum** (4.6 e, 4.7 b): Er kollidiert nur mit dem Pferd, nicht mit den Beinen; die Beinfolge bleibt beim
  Shader-Versatz der Etappe M3. Beim Sitzen legt sich der Rock deshalb nicht über die Oberschenkel, und die Falten im
  Schoß entstehen nur, wo das Gitter gestaucht wird (im Sattel). Rumpf des Waffenrocks und Kotte bewegen sich nicht mit.
- **Zurücksetzen** (4.4 b): Einen eigenen Weg dieses Namens gibt es im Spiel nicht (ein Neustart ist ein neues
  Spiel). Geprüft wurden neues Spiel, Baukasten, Laden und Code.
- **Vorbefund** (Abschnitt 2): `tests/x-fehler.mjs` hatte 34 statt 33 Prüfungen; das Rumpfprofil des Pferdes war
  nicht herausgegeben und ist jetzt als `rumpfBei` nur lesend zugänglich (Modell unverändert). Sonst stimmte der Befund.
- **Angepasste Tests**: `stufe1` und `stufe1b` erwarten Spielstand Version 6 statt 5 (vom Auftrag verlangt);
  `tests/hilfe.mjs` lässt ältere Tests mit der Ausstattung des Knappen beginnen; `x-fehler`: Schwelle der Rumpfneigung
  im Sprint 0,38 → 0,28 rad (der Auftrag verlangt bei vollem Tempo eine aufrechtere Haltung); `x-figuren`: Der
  Mantelschwung wird am Saum gemessen statt an der Drehung des ganzen Netzes (das Netz dreht sich mit der
  Stoffsimulation nicht mehr). Neue Testhilfe: `simuliere` mit wählbarem Zeitschritt (Grundwert 1/60 s unverändert).
  Seit 0.15.1 erwartet `x-figur-f` das Schwert in der Standardausstattung (Anforderung nach der Etappe geändert).
- **Konsole**: `x-figur-f` prüft Fehler und Warnungen auf allen Stufen; ausgenommen ist die Leistungsmeldung des
  Grafiktreibers „GPU stall due to ReadPixels“, die schon das Startbild beim Auslesen gezeichneter Bildkacheln auslöst.
- **Fable-Bedarf**: Der Waffenrock deckt beim Laufen vorn Kotte und Oberschenkel nicht ganz (Auslöser 4, Eintrag in
  `FABLE-BEDARF.md`).

## Historisches

| Angabe | Status |
| --- | --- |
| Kettenhemd (Haubert) mit angearbeiteter Kapuze, lange Ärmel, knielang | ungeprüft (Fachwissen) |
| Geflecht „4 in 1“, Ring etwa 1 cm | ungeprüft (Muster allgemein beschrieben, Ringgröße Vorgabe) |
| Weißer Mantel mit schwarzem Kreuz (Deutscher Orden, Ritterorden seit 1198) | Trefferauszüge, ungeprüft |
| Waffenrock mit Kreuz | umstritten (Kodex, Spielzugeständnis; als Waffenrock erst im 13. Jh. genannt) |
| Lage und Größe des kleinen Kreuzes auf dem Mantel | Spielentscheidung, ungeprüft |
| Waffenrock vorn und hinten geschlitzt zum Reiten | Fachwissen, ungeprüft; im Spiel nur in der Simulation |
| Gelenkwinkel, Gesichtsmaße, Fingerlängen | Trefferauszüge und Fachwissen, ungeprüft (Recherche) |

## Ungeprüft

- Alles auf dem iPad: Bildrate mit der Stoffsimulation, Wirkung der Automatik der Grafikstufe, Aussehen des
  Ringgeflechts und der Finger auf dem Bildschirm, Ego-Sicht im Querformat.
- Das Tuch ist bei Zeitschritten von 1/60, 1/30 und 1/20 s geprüft (die Spielschleife rechnet je Bild höchstens
  0,05 s); längere Schritte kommen im Spiel nicht vor, der Weg dafür (Rest der Bewegung starr) ist ungetestet.
- Ob sich die Figur auf dem Gerät flüssig anfühlt (Atmen, Blinzeln, Gegendrehung) – nur im Testbrowser gemessen.

## Grenzen

- Beim Laufen schauen vorn am Saum des Waffenrocks die Kotte und in manchen Schritten der Oberschenkel durch (schon
  vor F6 in kleinerer Form; Fable-Bedarf).
- Im Sitzen liegt der Rock unter den Oberschenkeln, und am Schoß ist das Kettenhemd zu sehen (wie vor F6).
- Mantel und Rock kollidieren nicht mit Bänken, Betten und Wänden; beim Sitzen hängt der Mantel hinter der Bank herab.
- Im Stand bleiben die Knie 20° gebeugt (die Hüfthöhe gehört zu den unveränderten Maßen); der Reitsitz bleibt beim
  gebeugten Knie (Steigbügel gehören zum Pferdemodell).
- Die Ego-Sicht zeigt die Hände im quadratischen Testbild erst mit weiterem Bildwinkel (die Hände liegen etwa 40°
  seitlich der Blickachse).
- Dorfbewohner und Kinder haben keine Stoffsimulation und keine Fingerhände.
