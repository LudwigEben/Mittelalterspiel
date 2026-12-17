# Z: Abschluss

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
