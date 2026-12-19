# Z: Abschluss

Der Abschluss ist auf Wunsch des Auftraggebers gekürzt: keine weiteren Nachbesserungen, kein weiterer
Leistungsvergleich, keine weiteren Gegenprüfungen. Gelaufen sind vier Prüfdurchgänge (Inhalt, Leistung, Bedienung,
Safari auf dem iPad). Nachgebessert sind die Befunde zu Inhalt und Leistung (17 behoben, 5 offen, siehe unten); die
Befunde zu Bedienung und iPad sind bestätigungslos festgehalten und offen. Eine begonnene Nachbesserung dazu wurde
abgebrochen und verworfen.

**Nachweise:** `node werkzeuge/nachweise.mjs --pruefe` besteht (86 Einträge für 155 Dateien unter `public/medien/`;
die 156. Datei ist die erzeugte Liste `nachweise.json`). Nach Lizenz: 35 Einträge CC0 1.0, 19 CC BY 4.0, 18 CC BY-SA
3.0, 6 SIL Open Font License 1.1, 5 eigenes Werk, je 1 gemeinfrei, CC BY 4.0 mit CC0-Modell (Fuchs) und CC BY 3.0 mit
CC0-Vorlagen (Kräuterbild mit Farn).

**CC BY-SA 3.0** (alle von Wildfire Games aus 0 A.D., 38 Tondateien unter `public/medien/ton/`, alle bearbeitet:
geschnitten, in der Lautheit angeglichen und in MP3 umgewandelt; Donner zusätzlich auf Mono gemischt, Regen
zusätzlich gefiltert; die bearbeiteten Fassungen stehen ebenfalls unter CC BY-SA 3.0): `donner_fern`, `donner_nah`,
`huf_hart_2` bis `_4`, `huf_weich_1` bis `_6`, `huhn_1` bis `_3`, `regen_leicht`, `regen_stark`, `rind_1` bis `_3`,
`schaf_1`, `schnauben_1` bis `_3`, `schritt_kies_1` bis `_4`, `schritt_laub_1` bis `_4`, `schritt_sand_1` bis `_4`,
`schwein_1`, `wiehern_1`, `wind` (jeweils `.mp3`). Bilder, Modelle, Schriften und die Melodie stehen nicht unter
CC BY-SA.

## Offen geblieben

Aus der Gegenprüfung (Sicht Leistung und Inhalt), bestätigt, aber nicht behoben:

- **Gelände als ein Netz (259 200 Dreiecke, unabhängig von der Sichtweite):** Kacheln würden Dreiecke sparen, kosten
  aber je sichtbarer Kachel einen Zeichenaufruf (statt einem für das ganze Gelände); `gelaende.netz` wird außerdem von
  `erweiterungen/boden.js` und zwei Tests als ein Netz benutzt. Ob der Tausch dem iPad nützt, lässt sich nur dort
  messen. Schon vor dem Experiment so.
- **Pferd: 29 Zeichenaufrufe in jeder Entfernung** (je Gelenk und Kleinteil ein Netz). Ein zusammengefasstes Fernnetz
  bräuchte eine zweite, starre Gestalt samt Umschalten in der Bewegung; Sattel und Zügel in der Ferne auszublenden
  spart nur drei bis fünf Aufrufe. Gegenüber dem Ausgangsstand schon halbiert (E10: 57 → 29).
- **Leistungsvergleich an den Dorf-Standorten:** gegen Commit `4bc5873` führen, nicht gegen `vor-experiment` (dort
  fehlt das Dorf; steht jetzt in `EXPERIMENT.md` unter „Ausgangsstand“). Die Messung selbst steht aus.
- **Abstufen der Grafik:** Die Schattenkarte wird jetzt freigegeben. Puffer und Shader-Programme der höheren Stufe
  bleiben weiter angelegt (die Gegenprüfung maß 634 → 1394 Puffer und 22 → 57 bis 82 Programme, ohne Wachstum über
  mehrere Wechsel).
- **Speicherabfall je Schritt und Bild:** behoben sind die genannten Felder, Maps und Elementabfragen in den
  Einhängungen (`interaktion.suche`, `tiere.bild`, `klang.bild`, `auftraege.zeigeZiel`, `gelaende.wasserpegel`).
  Offen: `Math.hypot` in den heißen Schleifen und der Uniform-Zwischenspeicher von three.js (größter Posten je Bild).
  Nicht nachgemessen (das Speicherprofil der Gegenprüfung wurde nicht wiederholt).
- **Startzeit:** Die Probedateien der Tests stehen nicht mehr in der Startgruppe; messbar schneller wird der Start
  dadurch im Testbrowser nicht (Seitenaufruf bis freier Startknopf, je drei Läufe: Touch/„niedrig“ 8,6 bis 9,2 s ohne
  und 7,1 bis 9,5 s mit Probedateien; Computer/„mittel“ 10,1 bis 11,5 s und 9,8 bis 10,7 s). Die Zeit steckt im Aufbau
  der Welt auf der Startstufe; auf dem iPad ungemessen.
- **Automatik:** Sie beginnt jetzt auf der zuletzt erreichten Stufe (Touch-Geräte ohne gemerkten Wert auf „niedrig“)
  und misst nicht mehr während eines Stufenwechsels oder des Nachladens. Ob ein Hochstufen auf dem iPad das
  Messfenster noch reißt und wie lange der Start dort dauert, kann nur dort gemessen werden.
- **Ersatzblätter:** Die Apfelbäume sind jetzt eine eigene Art mit ungelapptem Laub (Laubfeld der Buche, kein eigenes
  Blattbild). Birke und Linde tragen weiter das Laubfeld der Ulme, die Erle das der Buche (siehe E3).

## Offene Befunde der Gegenprüfung: Bedienung (nicht nachgebessert, nicht gegengeprüft)

Durchgespielt im Testbrowser mit Berührung (1024×768, 820×1180) und stichprobenhaft mit Tastatur: kein
Konsolenfehler, kein Absturz, Spielstände verlieren und verdoppeln nichts, ein Code des Hauptspiels wird übernommen.

- **Meldungen hinter Menüseiten:** Bei offenem Inventar liegen Rückmeldungen („nur zu Fuß“ und Ähnliches) hinter der
  Tafel; die Knöpfe wirken tot.
- **„Über das Spiel“:** Der einzige „Zurück“-Knopf steht am Ende einer Seite von rund zwölf Bildschirmhöhen.
- **Menü-Knopf und „Abbrechen“ im Zeitraffer** reagieren nicht, solange ein Finger den Stick hält (sie lösen beim
  Klick aus, nicht bei der Berührung; Verstoß gegen die Vorgabe der `CLAUDE.md`).
- **Mühle:** Das Menü öffnet sich hinter dem Brett, und das Brett reagiert in der Pause weiter; Sprechblase und
  Meldungen werden vom Brett verdeckt.
- **Startbildschirm:** Fehlermeldungen beim Einlesen eines Codes sind unsichtbar.
- Kleineres: „Pferd anbinden“ und „Aufsitzen“ erscheinen am Anbindebalken an Stellen, von denen aus sie nichts
  bewirken; Truhe und Bett lassen sich von außen durch die Hauswand anwählen (ohne Wirkung); im Fotomodus öffnet die
  Taste M ein unsichtbares Menü; die Code-Seite verdeckt den Startbildschirm nicht ganz; einige Bedienelemente sind
  kleiner als 44 Bildpunkte; Pfennig-Schleife (Auftrag „Holz für die Esse“ annehmen, Bertholds Scheite nehmen,
  abbrechen, verkaufen).

## Offene Befunde der Gegenprüfung: Safari auf dem iPad (nicht nachgebessert, nicht auf dem Gerät geprüft)

Aus Code, Messung in Chromium und Fundstellen im Netz; kein Lauf in Safari. Erwartet lauffähig ab iPadOS 15.

- **Verlorener Grafikkontext** (etwa nach App-Wechsel oder Sperre): Kehrt er zurück, fehlen alle fernen Bäume, bis
  die Grafikstufe wechselt (in Chromium gemessen); kehrt er nicht zurück, bleibt das Bild ohne Meldung stehen. Ob
  iPadOS den Kontext dabei tatsächlich verliert, ist ungeprüft.
- **Unterbrochener Ton** (Zustand „interrupted“ nach App-Wechsel, Sperre oder Anruf) wird nicht wieder gestartet:
  `src/ton/ton.js` setzt nur bei „suspended“ fort.
- **Stummschaltung des iPads:** Der Ton läuft vermutlich nur bei ausgeschalteter Stummschaltung (Vermutung).
- **Home-Bildschirm:** Die Fassung vom Home-Bildschirm hat einen eigenen, leeren Speicher; ein in Safari begonnener
  Spielstand kommt nur über den Spielstand-Code hinüber. Der Tipp im Spiel sagt das nicht.
- Kleineres: Im Stromsparmodus kann die Automatik der Grafik nicht hochstufen; vor Safari 15.4 bleiben Kodex,
  Hauptmenü, Steuerung und „Über das Spiel“ schmal (`:has()`); eine einmal gescheiterte Mediendatei wird in der
  Sitzung nicht erneut geladen; auf „einfach“ und „niedrig“ rechnet ein Retina-iPad in einfacher Auflösung ohne
  Kantenglättung; der Pergament-Hintergrund (SVG-Filter) kann beim Rollen bremsen; das Auswahlfeld im Gespräch
  beachtet die Safe-Area nicht.
