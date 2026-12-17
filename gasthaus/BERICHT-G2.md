# Bericht Etappe G2: Abläufe im Gasthaus

## Stand

- Zweig: `gasthaus`, abgezweigt von `experiment` bei d09a3ba; gebaut und geprüft gegen diesen Stand.
- `experiment` steht jetzt bei **7f29a45** (git fetch am 17.12.2026). Nicht eingemischt. Dort neu und für den Einbau
  wichtig: ein Greifsystem mit Handformen und Haltepunkten (src/figur/handgegenstaende.js) sowie Änderungen an
  src/dorf/interaktion.js, src/dorf/bewohner.js, src/figur/beine.js, src/figur/figur.js und
  src/erweiterungen/auftraege.js. Das prüfe ich in G3.
- Außerhalb von `gasthaus/` ist nichts geändert.

## Was jetzt geht

- **Tür:** Von außen greift die Figur den Zugring, dreht ihn (innen hebt sich der Fallriegel), drückt die Tür ein
  Stück auf und lässt los; die Tür schwingt in den Angeln auf. Von innen: Hand an den Riegel, Riegel heben, Tür
  heranziehen. Steht niemand mehr im Durchgang, fällt die Tür weich zu, und der Riegel fällt ein. Von innen lässt sie
  sich auch zuschieben. Geräusche: Ring, Riegel, Knarren, Zufallen.
- **Bestellen und Bezahlen:** Am Schanktisch öffnet „Bestellen“ ein Auswahlfeld: Bier 1, Met 2, Wein 3, Brot 1,
  Eintopf 1, Käse 1, Fisch 2 Pfennige (Spielwerte). Im Spiel zahlt die Figur mit ihren Pfennigen aus dem
  Handelssystem; in der Vorschau hat sie 12 Pfennige.
- **Bedienen:** Der Wirt holt ein Gefäß vom Wandbrett. Bier zapft er am Fass (Hahn drehen, Strahl, der Becher füllt
  sich), Met und Wein gießt er aus dem Krug, Wein in ein Glas vom oberen Brett. Dann stellt er das Gefäß auf den
  Schanktisch. Brot, Käse und Fisch bringt er auf einem Brettchen. Den Eintopf schöpft die Magd am Herd und bringt ihn.
- **Trinken und Essen:** Die Figur nimmt den Becher mit der rechten Hand, führt ihn zum Mund, neigt ihn, schluckt und
  setzt ihn wieder ab. Beim Essen führt sie Bissen zum Mund (sie werden kleiner) oder isst den Eintopf mit dem Löffel.
- **Leute:**
  - Wirt: reibt einen Becher mit dem Tuch, zählt Münzen, nickt der eintretenden Figur zu und grüßt, schlägt mit dem
    Schlägel den Zapfen ins Fass, bedient, füllt dem Reisenden nach, räumt leere Gefäße ab.
  - Magd: trägt den Krug zum Tisch und holt ihn wieder, wischt den zweiten Tisch, schöpft und bringt den Eintopf,
    räumt die Schale ab.
  - Gast am Herd: wärmt die Hand, trinkt, schaut ins Feuer.
  - Zwei Gäste am Tisch: essen mit dem Löffel, reden (Sprechblasen), lachen, stoßen an, trinken.
  - Reisender: trinkt, redet mit dem Wirt (auch Gerüchte), bestellt nach.
- **Herdfeuer:** Funken steigen auf, das Holz knackt, dazu Rauch, Licht und Wärme.
- **Ton:** Ring, Riegel, Hahn, Zapfen, Gießen, Abstellen, Schlucken, Münzen, Anstoßen, Löffel, Tuch, Schlag, Lachen
  und Knacken entstehen im Programm. Gemurmel klingt drinnen klar und draußen gedämpft. Tür, Knarren (auch die Dielen im
  Obergeschoss), Schritte und das Herdfeuer sind Aufnahmen des Spiels.
- **Sitzen:** 9 freie Plätze (Bänke, Hocker, Wandbank) mit dem Ablauf „Hinsetzen“ des Spiels; die Bank knarrt.
- **Für das Spiel vorbereitet:** Ereignis „gasthaus“ (betreten, verlassen, obergeschoss, amSchank, bestellt, bezahlt,
  serviert, getrunken, gegessen, tuer, sitzt) und dazu „handel“ wie beim Handel im Dorf. Dazu 9 Kodex-Einträge mit
  Quellenstatus, Sätze für Gerüchte und Hinweise auf Aufträge. Dass der Wirt Verrufene nicht bedient, steht nur als
  Satz in den Daten.

## Vorschau

- Datei: `gasthaus/vorschau/gasthaus-vorschau.html` (2,07 MB). Sie läuft ohne Netz und ohne Server; Skripte, Stile,
  Bilder und Töne sind eingebettet. Browserspeicher nur in try/catch, Ton erst nach der ersten Berührung.
- Bedienung: Stick fest unten links, Wischen dreht die Kamera. Die Knöpfe (Aktion, Springen, Sprint, Schleichen)
  lösen bei der Berührung aus. Oben: Tag, Abend, Nacht, Sicht, Ton, Grafikstufe, Kodex, Hilfe. Am Computer: WASD,
  Maus, E (Aktion), V (Sicht).
- Bauen: `node node_modules/vite/bin/vite.js build --config gasthaus/vorschau/vorschau.config.js` (package.json bleibt
  unverändert).

## Zweck der Funktionen

- Tür: der spürbare Übergang nach drinnen; zu hält sie Licht und Lärm im Haus.
- Bestellen und Trinken: die kleine Belohnung des Gasthauses für ein paar Pfennige.
- Essen: wie Brot im Dorf erholt man sich danach schneller (im Spiel über die Erweiterung „auftraege“).
- Abläufe der Leute: Das Haus wirkt belebt und zeigt, wie dort ausgeschenkt wird.
- Funken, Knacken, Gemurmel: Man spürt das Feuer und hört von draußen, dass drinnen Leute sitzen.
- Sitzplätze: Man kann bleiben und zusehen.
- Ereignisse, Kodex, Gerüchte: damit Aufträge und Kodex beim Einbau daran anknüpfen.

## Entscheidungen

- Bestellen läuft über ein eigenes Auswahlfeld im Stil des Spiels. Die Preise stehen im Aufbau von HANDEL
  (`gasthaus-waren.js`). Bezahlt wird mit den Pfennigen der Erweiterung „auftraege“, dazu kommt das Ereignis „handel“.
  HANDEL selbst bleibt unverändert, denn der Wirt ist kein Dorfbewohner. Der Eintrag in HANDEL folgt in G3 als
  Vorschlag.
- Die Fässer liegen jetzt auf einem hohen Fassbock (Oberkante 0,9 m). Sonst erreicht der Wirt den Zapfhahn nicht: Die
  Arme der Figuren sind nur 0,535 m lang. Die Wandbretter stehen deshalb rechts neben den Fässern, und vom Schanktisch
  sind zwei feste Gefäße weg; dort stehen jetzt bewegliche.
- Die Tür öffnet nach innen. Von außen lässt sie sich nur öffnen; die offene Tür ist von draußen nicht zu greifen und
  fällt von selbst zu.
- Wein kommt im Becher aus Waldglas (kleine Überraschung; im Kodex als unwahrscheinlich vermerkt).
- Beim Trinken und Essen hebt die Figur den Ellbogen seitlich. Sonst zeigten die Finger senkrecht vor das Gesicht.
- Die Gäste reden nur mit Sprechblasen, wenn die Figur in der Nähe ist; sonst sieht man nur Gesten.
- Braucht der Wirt beide Hände, legt er das Tuch über die Schulter.

## Vereinfachungen und Grenzen

- Die Hände haben keine Finger, die sich schließen; das Gefäß liegt an der Seite der Hand.
- Die Leute gehen feste Wege, die Beine schwingen wie bei den Dorfbewohnern (ohne Fußplatzierung).
- Flüssigkeit ist eine Scheibe im Gefäß; beim starken Neigen ist sie verborgen.
- Beim Bezahlen wandern keine Münzen sichtbar von der Figur zum Wirt; man hört sie nur.
- Tür, Bestellungen und Gefäße werden nicht gespeichert (G3).
- „Drinnen“ (kein Regen und Wind im Haus, gedämpfte Außengeräusche, Schritte auf Lehm) gibt es im Spiel erst mit
  dem Einbau (G3); die Vorschau zeigt es schon.
- Beim Zapfen ist hinter dem Schanktisch kaum Platz für die Kamera: Becher und Hahn sind in den Bildern nur aus
  nächster Nähe zu sehen; die Lage ist gemessen (Test).
- Standbilder und PDF aus G1 zeigen noch das alte Fasslager und die alten Wandbretter.

## Zahlen (Vorschau, Anteil des Gasthauses)

| Stufe | draußen: Aufrufe / Dreiecke | drinnen: Aufrufe / Dreiecke |
|---|---|---|
| einfach | +7 / +12 260 | +91 / +41 830 |
| niedrig | +7 / +12 260 | +103 / +53 629 |
| mittel | +10 / +22 136 | +116 / +65 909 |
| hoch | +10 / +22 136 | +116 / +65 909 |

27 bewegliche Dinge (je ein Zeichenaufruf). Gegenüber G1 kommen drinnen etwa 32 Aufrufe hinzu. Bilder je Sekunde
misst nur das iPad selbst. Quelle: `gasthaus/vorschau/zahlen-g2.json`.

## Tests

- `node gasthaus/vorschau/tests/ablaeufe.test.mjs`: **65 von 65 Prüfungen bestanden**
  (`gasthaus/vorschau/tests/ergebnis.json`). Geprüft wurde die Vorschau-Datei über file://, jeder Abruf aus dem Netz
  war gesperrt.
  - Start ohne Fehler und ohne Netz; Stick unten links; Knöpfe mindestens 44 px; Auslösen bei der Berührung, auch
    während ein Finger den Stick hält; Stick und Kamera mit zwei Fingern zugleich.
  - Tür von außen: Ablauf greifen, heben, bewegen, loslassen; der Ring dreht sich (0,8 rad), der Riegel hebt sich
    (0,2 rad), die Hand bleibt am Ring (höchstens 1 cm), die Tür geht ganz auf und fällt wieder zu.
  - Tür von innen: öffnen (Hand am Riegel) und zuschieben.
  - Bestellen und Bedienen: 1 Pfennig abgebucht. Der Wirt bringt das Bier in 22 Sekunden; seine Hände treffen ihr Ziel
    auf 2 mm, die Gefäße folgen seiner Hand auf unter 1 mm.
  - Trinken: Der Becherrand liegt 5 mm vor dem Mund, die Hand trifft ihr Ziel auf höchstens 1,8 cm; der Becher ist
    beim Heben und Trinken in der Hand und steht danach wieder auf dem Tisch.
  - Essen: Brot (Wirt) und Eintopf (Magd) kommen und werden gegessen.
  - Zwei Minuten Abläufe aller Leute: Alle Bewegungen kommen vor; Hände mit Gefäßen treffen ihr Ziel auf höchstens
    3,7 cm (Magd beim Wischen; alle anderen höchstens 1,7 cm). Keine Hand steckt in Schanktisch, Tisch, Brett, Fass oder Herd, und gehaltene Dinge folgen der Hand auf
    unter 1 mm.
  - Tag, Abend und Nacht; Herdlicht; Funken; Ton nach der ersten Berührung.
- Spiel mit Gasthaus (ganzes Spiel aus `src/` mit dem Modul): Tür, Bestellen mit den Pfennigen des Spiels (2 → 1),
  Bedienen und Trinken laufen ohne Konsolenfehler.
- Einzelbilder: `gasthaus/vorschau/ablaufbilder/` mit 12 Bögen zu mehreren Zeitpunkten je Ablauf: Tür außen, Tür
  innen und Zufallen, Bier, Trinken, Wein, Eintopf, Wirt, Magd, Herdgast, Tisch, Reisender, Licht. Erzeugt mit
  `gasthaus/vorschau/ablaufbilder.mjs`.

## Ungeprüft

- Bildrate und Bedienung auf dem iPad: Berührungen sind im Headless-Browser nur nachgestellt.
- Die Klänge: Sie werden erzeugt und abgespielt (gezählt), aber niemand hat sie angehört.
- Verhalten in Safari (WebP, Audio, Vollbild).
- Historische Angaben der neuen Kodex-Einträge: Getränke und Hornfenster sind ungeprüft, die übrigen tragen ihren
  Status. Fundstellen wie in BERICHT-G1.md.

## Neue und geänderte Dateien

- Modul: `modul/gasthaus/` mit tuer.js, schank.js, dinge.js, leute.js, ablaeufe.js und ton.js (neu) sowie bau.js
  und figuren.js (geändert); `modul/daten/` mit gasthaus-waren.js, gasthaus-saetze.js und gasthaus-kodex.js (neu) sowie
  gasthaus.js (geändert); `modul/config/gasthaus.js` und `modul/erweiterungen/gasthaus.js` (geändert).
- Vorschau: gasthaus-vorschau.html, vorschau.html, vorschau.js, vorschau.css, vorschau.config.js, medien.js,
  ablaufbilder.mjs, ablaufbilder/, messen-g2.mjs, zahlen-g2.json, tests/.
- `nachweise/vorschau-eingebettet.json`: Herkunft der eingebetteten Bilder und Töne. Alle stammen aus dem Spiel
  (CC0, CC BY 4.0, gemeinfrei, eigenes Werk); die Schritte nach CC BY 4.0 werden in der Hilfe der Vorschau genannt.
- `EINBAU.md`: die Teile von K, die das Modul nutzt (der Rest folgt in G3).
