# Einbau des Gasthauses in das Spiel

Stand: Etappe G3, gebaut und geprüft gegen `experiment` 7f29a45 (17.12.2026); die Anleitung passt auch zum
neueren Stand 4d84176 (18.12.2026, Einbautest bestanden). Die Hauptsitzung ändert `experiment` laufend; der
Einbautest (Abschnitt 11) zeigt, ob die Anleitung noch passt.

Kurz: 1. Dateien kopieren, 2. vier kleine Änderungen an bestehenden Dateien (Diffs), 3. `npm run nachweise` und
`npm run build`, 4. testen. Das Gasthaus ist eine Erweiterung wie die übrigen unter `src/erweiterungen/`; es wird
automatisch geladen, sobald die Datei dort liegt.

## 1. Dateien kopieren

Alle Pfade relativ zum Hauptverzeichnis des Repositorys. Keine der Zieldateien gibt es im Spiel schon.

| Quelle (Nebenzweig `gasthaus`) | Ziel (Spiel) | Inhalt |
|---|---|---|
| `gasthaus/modul/erweiterungen/gasthaus.js` | `src/erweiterungen/gasthaus.js` | die Erweiterung (Einstieg) |
| `gasthaus/modul/config/gasthaus.js` | `src/config/gasthaus.js` | Stellschrauben, Abschnitt `gasthaus` |
| `gasthaus/modul/daten/gasthaus.js` | `src/daten/gasthaus.js` | Lage, Maße, Einrichtung, Leute, Orte |
| `gasthaus/modul/daten/gasthaus-waren.js` | `src/daten/gasthaus-waren.js` | Waren und Preise des Wirts |
| `gasthaus/modul/daten/gasthaus-saetze.js` | `src/daten/gasthaus-saetze.js` | Sätze von Wirt, Magd und Gästen |
| `gasthaus/modul/daten/gasthaus-kodex.js` | `src/daten/gasthaus-kodex.js` | neun Kodex-Einträge |
| `gasthaus/modul/gasthaus/*.js` | `src/gasthaus/` | elf Dateien: Bau, Leute, Abläufe, Tür, Schanktisch, Dinge, Licht, Ton, Hilfen |
| `gasthaus/medien/*` | `public/medien/` | leer: keine neuen fremden Dateien |
| `gasthaus/nachweise/*.json` | `quellen/nachweise/` | leer: keine neuen Nachweise |

Neue fremde Dateien gibt es nicht. Die Geräusche des Gasthauses entstehen im Spiel (Web-Audio); dazu nutzt es
Aufnahmen, die das Spiel schon hat (Tür, Feuer, Schritte, Knarren). Nicht kopiert werden `gasthaus/vorschau/`
(Vorschau, Tests, Bilder) und die Berichte.

## 2. Änderungen an bestehenden Dateien

Vier Diffs. Sie lassen sich zusammen mit `git apply` anwenden (der Einbautest tut genau das). Passt ein Diff nicht
mehr, weil sich die Datei geändert hat, ist die Änderung von Hand schnell gemacht; was sie bewirkt, steht jeweils
davor.

**a) `src/dorf/dorf.js`: Einhängestelle für weitere Innenräume.** `innen(x, z)` fragt zuerst angemeldete Prüfungen
von Erweiterungen; das Gasthaus meldet seinen Gastraum an. Ohne diese Änderung läuft das Gasthaus auch, zählt für
das Spiel aber als draußen (es regnet im Gastraum, die Figur wird nass, Tiere könnten durch die offene Tür hinein).

```diff
diff --git a/src/dorf/dorf.js b/src/dorf/dorf.js
index 0b80cb4..2d63ba9 100644
--- a/src/dorf/dorf.js
+++ b/src/dorf/dorf.js
@@ -704,7 +704,12 @@ export function erzeugeDorf(D, gelaende, physik, ereignis = () => {}) {
   }
 
   // In welchem begehbaren Gebäude liegt der Punkt? (null: im Freien)
+  // Weitere Innenräume melden Erweiterungen mit registriereInnen an (etwa das Gasthaus): eine Prüfung (x, z) → Haus
+  // (ein festes Objekt mit id) oder null. Sie wird vor den Häusern des Weilers gefragt.
+  const weitereInnen = [];
+  function registriereInnen(pruefung) { if (typeof pruefung === 'function' && !weitereInnen.includes(pruefung)) weitereInnen.push(pruefung); }
   function innen(x, z) {
+    for (const p of weitereInnen) { const h = p(x, z); if (h) return h; }
     if ((x - M.x) ** 2 + (z - M.z) ** 2 > (D.radius + 6) ** 2) return null;
     for (const g of gebaeude) {
       if (!g.begehbar) continue;
@@ -810,7 +815,7 @@ export function erzeugeDorf(D, gelaende, physik, ereignis = () => {}) {
   const ankunft = { x: M.x + D.ankunft.x, z: M.z + D.ankunft.z, gier: D.ankunft.gier };
   return {
     gruppe, daten: D, gebaeude, ziele, feuer, rauchloecher, materialien: { aussen: matAussen, innen: matInnen }, netz, schein: scheinNetz, objekte, sachen, sitze, brunnen, ankunft, welt, lokal,
-    innen, feuerBei, aktualisiere, setzeOffen, setzeEimer, nimmSache, legeSache, lies, wende,
+    innen, registriereInnen, feuerBei, aktualisiere, setzeOffen, setzeEimer, nimmSache, legeSache, lies, wende,
     setzeQualitaet(name) { stufe = K.stufen[name] || K.stufen.mittel; },
     get stufe() { return stufe; },
   };
```

**b) `src/daten/kodex.js`: die neun Einträge des Gasthauses anhängen.**

```diff
diff --git a/src/daten/kodex.js b/src/daten/kodex.js
index cb0fd24..2220d0f 100644
--- a/src/daten/kodex.js
+++ b/src/daten/kodex.js
@@ -21,6 +21,7 @@
 //   { art: 'traegt', was }                        Kleidungsstück oder Ausrüstungsteil angelegt
 //   { art: 'tier', arten: [...], wild }           ein Tier dieser Arten in der Nähe
 //   { art: 'stunde', stunde, nahe: { … } }        volle Spielstunde (außerhalb des Zeitraffers)
+import { GASTHAUS_KODEX } from './gasthaus-kodex.js';
 
 export const RUBRIKEN = [
   { id: 'orte', name: 'Orte', wink: 'Wer sich im Weiler und an Bach und Teich umsieht, findet mehr.' },
@@ -385,4 +386,6 @@ export const EINTRAEGE = [
     text: 'Im Weiler kennt jeder jeden. Wer hilft oder etwas schenkt, gilt bald etwas; wer vor Zeugen aus fremden Häusern nimmt, über den wird geredet. Vom Ruf hängt ab, wie man gegrüßt wird und wer Arbeit, Handel oder ein Bett anbietet.',
     ausloeser: { art: 'ereignis', name: 'ruf' },
   },
+  // Gasthaus (Nebenzweig gasthaus): neun Einträge, Daten in src/daten/gasthaus-kodex.js
+  ...GASTHAUS_KODEX,
 ];
```

**c) `tests/x-kodex.mjs`: Obergrenze der Einträge von 60 auf 70.** Das Spiel hat schon genau 60 Einträge; jeder
weitere Eintrag ließe diese Prüfung scheitern. Ob die Obergrenze steigen soll oder Einträge zusammengelegt werden, ist
eine Entscheidung der Hauptsitzung.

```diff
diff --git a/tests/x-kodex.mjs b/tests/x-kodex.mjs
index e0d4627..eb2a09a 100644
--- a/tests/x-kodex.mjs
+++ b/tests/x-kodex.mjs
@@ -74,7 +74,7 @@ try {
       kaputt: window.T.e.pruefeAusloeser(),
     };
   });
-  pruefe('Der Kodex hat 40 bis 60 Einträge mit eindeutiger Kennung, in jeder der acht Rubriken mindestens drei', daten.zahl >= 40 && daten.zahl <= 60 && daten.eindeutig && daten.jeRubrik.every((n) => n >= 3), `${daten.zahl} Einträge, je Rubrik ${daten.jeRubrik.join('/')}`);
+  pruefe('Der Kodex hat 40 bis 70 Einträge mit eindeutiger Kennung, in jeder der acht Rubriken mindestens drei', daten.zahl >= 40 && daten.zahl <= 70 && daten.eindeutig && daten.jeRubrik.every((n) => n >= 3), `${daten.zahl} Einträge, je Rubrik ${daten.jeRubrik.join('/')}`);
   pruefe('Jeder Eintrag hat einen zulässigen Quellenstatus, eine Rubrik, einen Titel und einen Auslöser', !daten.ohneStatus.length && !daten.ohneRubrik.length && !daten.ohneAusloeser.length && !daten.ohneTitel.length, `gesichert/umstritten/Rekonstruktion/erfunden/ungeprüft: ${daten.status.join('/')} ${[...daten.ohneStatus, ...daten.ohneRubrik, ...daten.ohneAusloeser, ...daten.ohneTitel].join(',')}`);
   pruefe('Jeder Eintrag ist kurz (höchstens 60 Wörter samt Abweichung) und kommt ohne Zitate, Titel und Seitenzahlen aus', !daten.zuLang.length && !daten.zitate.length, [...daten.zuLang, ...daten.zitate].join(','));
   pruefe('Der Weiler und seine Bewohner sind als erfunden vermerkt', daten.erfunden);
```

**d) `experiment/notizen/kodex-quellen.md`: Fundstellen der Gasthaus-Einträge** (im Spiel stehen keine Fundstellen).

```diff
diff --git a/experiment/notizen/kodex-quellen.md b/experiment/notizen/kodex-quellen.md
index 3b40f1b..0f9776c 100644
--- a/experiment/notizen/kodex-quellen.md
+++ b/experiment/notizen/kodex-quellen.md
@@ -68,3 +68,20 @@ und Wald (Fichte von Natur aus vor allem in kühlen Berglagen, breiter Anbau ers
 `https://www.bpb.de/apuz/260676/kleine-mitteleuropaeische-wald-und-forstgeschichte`,
 `https://www.waldwissen.net/de/lebensraum-wald/baeume-und-waldpflanzen/nadelbaeume/die-fichte-baum-des-jahres-2017`).
 Beide Einträge nennen die Abweichung, der Status bleibt unverändert.
+
+## Gasthaus (Nebenzweig gasthaus)
+
+Neun Einträge in `src/daten/gasthaus-kodex.js`. Im Volltext gelesen sind nur die beiden Aufsätze von Beat Kümin
+(`warwick.ac.uk`); die übrigen Angaben stützen sich auf Trefferauszüge einer Websuche oder sind nicht nachgeschlagen.
+Die vollständige Abweichungstabelle steht in `gasthaus/BERICHT-G1.md` und `gasthaus/vorschau/gasthaus-standbilder.pdf`.
+
+| Eintrag | Angabe | Fundstelle | Auszug |
+|---|---|---|---|
+| gasthaus | Wirtshäuser seit dem Hochmittelalter, zuerst an größeren Orten und an Straßen | B. Kümin, Essen und Trinken unterwegs, Wege und Geschichte 2013/1 (gelesen): `https://warwick.ac.uk/fac/arts/history/people/staff_index/bkumin/impact/wege_und_geschichte_et_bk_2013_published.pdf` | Gastgewerbe „seit dem Hochmittelalter neu aufgebaut“; Wirtschaftsrecht „an jedem grösseren Ort sowie entlang der Verkehrsachsen“ |
+| hauszeichen | Zweige, Kränze, Schilder als Zeichen des Ausschanks | wie oben (gelesen); Dissertation über Wirtshausschilder, Universität Leiden (nur Trefferauszug): `https://scholarlypublications.universiteitleiden.nl/access/item%3A2867842/download` | „Zur Identifikation dienten ausgehängte Zweige, Kränze und Schilder“ (ohne Zeitangabe) |
+| schanktisch | keine feste Theke, Ausschank vom Fass an den Tisch | B. Kümin, Das Wirtshaus als sozialer Ort (gelesen; Alpenraum 1450 bis 1600): `https://warwick.ac.uk/fac/arts/history/people/staff_index/bkumin/essays/6_kmin_beat_das_wirtshaus_als_sozialer_ort.pdf` | Das Schankpersonal füllte aus Fässern Kannen und stellte sie auf den Tisch, „Tresen kamen erst viel später auf“ (für 1200 erst recht) |
+| gefaesse | Becher aus Holz und Ton, Glas selten | wie oben (gelesen); Th. Küntzel, Stadtwüstung Celle, NNU 80 (2011), nur Trefferauszug: `https://journals.ub.uni-heidelberg.de/index.php/nnu/article/view/69558/62905` | Holz-, Ton- oder Zinnbecher, Gläser nur in gehobenen städtischen Häusern; in Celle mehrere Rippenbecher aus Waldglas |
+| hornfenster | Horn, Pergament, geöltes Leinen statt Glas | Universität Basel (nur Trefferauszug): `https://emono.unibas.ch/sonderpublikationen-abbs/catalog/download/105/198/1531?inline=1` | Fensterverschlüsse bis in die Neuzeit auch aus geölter Leinwand, Pergament, Blase oder Horn |
+| herdfeuer | offener Herd ohne Schornstein | Heizen auf Burgen (nur Trefferauszug): `https://www.zeitensprung.de/Wie_heizte_man_auf_Burgen.pdf` | gemauerte Kamine vor dem ausgehenden 12. Jh. selten |
+| riegel | Zugring außen, Fallriegel innen | Romanischer Türzieher, Museum Halle (nur Trefferauszug): `https://st.museum-digital.de/pdf/object/13315.pdf?lang=de` | Türzieher an Kirchenportalen des 12. Jh.; die Form an einem Wirtshaus ist eine Annahme |
+| getraenke, preise | Bier, Met und Wein; Preise | nicht nachgeschlagen | ungeprüft bzw. Spielwerte |
```

## 3. Nachweise und Bau

```bash
npm run nachweise
npm run build
```

`npm run nachweise` findet nichts Neues (keine neuen fremden Dateien) und muss ohne Fehler durchlaufen.

## 4. Standort

**Vorschlag:** `lage: { x: -27, z: 4, dreh: 0 }` in `src/daten/gasthaus.js`, relativ zur Dorfmitte (x nach Osten,
z nach Süden, wie die Häuser in `src/daten/dorf.js`). Mit der heutigen Dorfmitte (−25, 100) steht das Haus bei
(−52, 104) in der Welt. Die Tür zeigt nach Süden (dreh 0); `dreh` dreht das Haus um die Hochachse (Bogenmaß).

**Begründung:**
- Westrand des Weilers, 27 m von der Dorfmitte, noch auf der eingeebneten Dorffläche (Radius 36 m): Der Boden ist eben
  (Höhenunterschied unter Haus und Vorplatz 0 m), es steht kein Wald dort.
- Der Platz ist frei; die Abstände vom Grundstück (gemessen vom Einbautest gegen `experiment` 7f29a45):

  | nächstes … | Abstand |
  |---|---|
  | Haus (Holzhaus mit Leiter, mit Dachüberstand) | 5,2 m |
  | Außenanlage (Anbindebalken am Holzhaus) | 7,0 m |
  | Baum des Dorfs (Krone des Apfelbaums hinter dem Haus) | 2,0 m |
  | Weg (Ende der Dorfgasse) | 10,6 m |
  | Weg eines Bewohners | 18,8 m |
  | Spielplatz der Kinder | 10,0 m |
  | Tiere (Platz des Hofhunds; die Weide liegt weiter nördlich) | 15,3 m |
  | Teich / Bach | 37,5 m / 139 m |
  | Startpunkt der Figur, des Pferds, Ankunft im Dorf | 22,9 m |
  | Sammelstellen, Orte der Aufträge, Gegenstände des Dorfs | keine auf dem Grundstück |

- Die Tür zeigt nach Süden auf freie Fläche; dort ist Platz für den Vorplatz.
- Grenze dieses Platzes: Das Haus steht hinter dem Holzhaus, an dem die Dorfgasse endet. Vom Dorfplatz aus sieht man
  zwischen Linde und Holzhaus das Obergeschoss, das Hauszeichen und den Rauch (Bild
  `gasthaus/vorschau/einbau/1-von-der-dorfstrasse.jpg`); zum Vorplatz geht man um das Holzhaus herum. Einen eigenen Weg
  hat das Gasthaus nicht. Vorschlag für den Umbau des Dorfs (nicht Teil der Diffs): ein schmaler Weg (Breite 1,8 m)
  von der Dorfstraße bei (0, 7,5) nach Westen bis an den Vorplatz bei (−21, 8,5), relativ zur Dorfmitte. Er läuft
  über den Platz unter der Linde und hält gut 1 m Abstand von Linde und Holzhaus. Wirtshäuser lagen an den Straßen
  (siehe Kodex-Eintrag „Das Gasthaus“); wird das Dorf ohnehin umgebaut, wäre ein Platz an der Dorfstraße mit der
  Tür zur Straße die bessere Wahl.

**Grundstück:** Haus 11 × 8 m, davor der Vorplatz mit Vordach, zwei Bänken, Fässern, Anbindebalken, Tränke und
Holzstoß am östlichen Giebel. In Gebäudekoordinaten (Mitte des Hauses = 0, x längs der Traufe nach Osten, z zur Tür
nach Süden) reicht es von x −5,5 bis 6,5 m und z −4 bis 7,6 m.

**Was beim Umbau des Dorfs zu prüfen ist** (der Einbautest prüft alles davon selbst; nach jedem Umbau erneut laufen
lassen):
- Grundstück samt 2 m Rand frei von Häusern, Zäunen, Garten, Holzstößen und anderen Außenanlagen des Dorfs;
  einzelne Bäume (auch Dorfbäume) mindestens 2 m vom Grundstück.
- Kein Weg über das Grundstück; ein Weg darf bis an den Vorplatz führen.
- Kein Wasser auf oder neben dem Grundstück (Bäche, Teiche mindestens 10 m).
- Ebener Boden: Höhenunterschied unter dem Haus höchstens 0,6 m (das Fundament gleicht ihn aus), auf dem
  Vorplatz höchstens 1 m. Auf der eingeebneten Dorffläche ist das gegeben; außerhalb nicht.
- Keine Weide oder Tiergruppe, kein Spielplatz, kein Weg von Bewohnern, keine Sammelstelle und kein Ort eines
  Auftrags auf dem Grundstück; Startpunkt der Figur und Standplatz des Pferds nicht darauf.
- Vor der Tür mindestens 6 m frei (Zugang, Anbindebalken für das Pferd).
- Neuer Standort: nur `lage` ändern. Alles Übrige (Kollision, Feuer, „drinnen“, Leute) folgt der Lage.

## 5. Kollision

- Mauern, Böden, Decke, Treppe, Möbel und die Dinge vor dem Haus sind Hindernisse wie bei den Häusern des Weilers
  (`physik.quader`, `physik.zylinder`, ohne Starrkörper). Die Decke des Erdgeschosses begrenzt den Sprung.
- Die Tür sperrt, solange sie zu ist (ab einem Fünftel geöffnet ist der Durchgang frei). Das Pferd passt nicht
  durch die Tür (wie bei den Häusern des Weilers).
- Wirt, Magd und Gäste: Steht die Figur in einer Person, wird sie hinausgeschoben, wie bei den Dorfbewohnern
  (nicht in eine Wand, nicht während eines Ablaufs, nicht beim Reiten).

## 6. Ortswechsel „drinnen“

Mit der Einhängestelle aus 2 a) meldet das Gasthaus seinen Gastraum (beide Geschosse) bei `K.dorf.innen` an. Das
Spiel behandelt ihn dann wie die Häuser des Weilers:
- Ereignis `ort` mit `haus: 'gasthaus'` beim Betreten, `haus: null` beim Verlassen; `lage.drinnen.id` ist `'gasthaus'`.
- Kein Regen, Schnee und Wind im Haus, die Figur wird nicht nass, Regen- und Windgeräusche gedämpft, keine
  Fußspuren auf dem Boden.
- Tiere laufen nicht hinein, im Haus lässt sich kein Lagerfeuer anlegen; Ziele (Tür, Schanktisch, Bänke) bietet
  die Interaktion nur an, wenn Figur und Ziel beide drinnen bzw. beide draußen sind.
- Das Herdfeuer wärmt und trocknet wie ein Feuer des Dorfs (es steht in `K.dorf.feuer`, solange man nah ist). Seit
  Etappe M4 trägt es das Feld `haus`: Es leuchtet dann wie die Herdfeuer des Weilers nur, solange die Figur im
  Gastraum ist (die Lichter werfen keine Schatten und schienen sonst durch die Mauern).

## 7. Ereignisse

Das Gasthaus meldet über `K.ereignisse`:

| Ereignis | Daten | wann |
|---|---|---|
| `gasthaus` | `{ art: 'nahe' }` | Figur kommt näher als 14 m an das Haus |
| `gasthaus` | `{ art: 'betreten' }`, `{ art: 'verlassen' }`, `{ art: 'obergeschoss' }` | Gastraum betreten, verlassen, oben angekommen |
| `gasthaus` | `{ art: 'tuer', auf, seite }` | Tür geht auf bzw. fällt zu |
| `gasthaus` | `{ art: 'amSchank' }` | Auswahlfeld des Wirts geöffnet |
| `gasthaus` | `{ art: 'bestellt', ware, preis }`, `{ art: 'bezahlt', ware, preis, rest }` | bestellt und bezahlt |
| `gasthaus` | `{ art: 'serviert', ware }` | Gefäß steht auf dem Schanktisch |
| `gasthaus` | `{ art: 'getrunken', ware }`, `{ art: 'gegessen', ware }` | ausgetrunken bzw. aufgegessen |
| `gasthaus` | `{ art: 'sitzt', platz }` | Figur setzt sich auf einen Platz im Gastraum |
| `handel` | `{ art: 'kauf', sache, preis, wer: 'wirt' }` | beim Bezahlen, wie beim Handel im Dorf |
| `ort` | `{ haus: 'gasthaus' }` | meldet das Spiel selbst (mit der Einhängestelle) |

Es hört auf `tritt` (Dielen knarren im Obergeschoss) und `interaktion` (Bank knarrt beim Hinsetzen). Die Kodex-Einträge
werden über `gasthaus` freigeschaltet (Auslöser `{ art: 'ereignis', name: 'gasthaus', wenn: { art } }`).

## 8. Spielstand

`lies()` liefert `{ v: 1, tuer: 0 | 1, ware, pf }`:
- `tuer`: Tür offen (1) oder zu (0).
- `ware`: eine bezahlte, noch nicht verzehrte Bestellung. Nach dem Laden steht sie gleich auf dem Schanktisch, ohne
  erneut zu bezahlen; fehlt ein freies Gefäß, bringt der Wirt sie wie gewohnt.
- `pf`: eigene Börse, nur ohne die Erweiterung „auftraege“ (sonst zählen deren Pfennige, und die speichert sie
  selbst).

Wirt, Magd, Gäste und die Lage der Gefäße werden wie die Dorfbewohner nicht gespeichert. `neu()` schließt die Tür
und verwirft eine offene Bestellung. Bricht das Spiel einen Ablauf ab (etwa beim Laden), stellt die Figur das Gefäß
zurück auf den Schanktisch.

## 9. Grafikstufen

`qualitaet(q, name)` stellt je Stufe (`einfach`, `niedrig`, `mittel`, `hoch`) ein, wie viele Leute im Gastraum sind
(4, 5, 6, 6), wie viele Rauchwolken je Quelle aufsteigen (4, 6, 10, 14), ob es Einzelheiten im Innenraum gibt (aus
auf „einfach“), ob nachts Schein aus Fenstern und Ritzen fällt (aus auf „einfach“) und wie viele Funken über dem Herd
fliegen (0, 10, 18, 28). Feuer, Rauch, Licht und Leute werden nur bis 90 m um das Haus berechnet, der Innenraum
wird nur gezeichnet, wenn die Kamera drinnen ist oder bei offener Tür davor steht. Werte: `src/config/gasthaus.js`.

## 10. Was das Gasthaus vom Spiel nutzt (K)

| Teil von K | wofür | fehlt es |
|---|---|---|
| `CONFIG` | Abschnitt `gasthaus`; `dorf.feuer`, `bewohner.radius`, `bewohner.sprechSek`, `figur.radius`, `qualitaet.stufen`, `auftraege.satt` | Abschnitt `gasthaus` aus der eigenen Datei |
| `szene`, `renderer` | Netze; Belichtung (Augenanpassung im Haus) | – |
| `physik` | `quader`, `zylinder`, `blockiert` | – |
| `gelaende` | `hoehe(x, z)` | – |
| `DORF.mitte` | Lage relativ zur Dorfmitte | Lage relativ zu (0, 0) |
| `dorf` | `materialien.aussen`, `feuer` (Herd als Feuer), `registriereInnen` (2 a) | eigenes Material, eigenes Herdlicht; ohne `registriereInnen` gilt der Gastraum als draußen |
| `bewohner` | `baueFigur`, `stelleBeine`, `sage`, `sprech` (Sprechblase) | ohne Leute |
| `interaktion` | `registriere` (mit `symbol`), `fuegeZielHinzu`, `zustand`, `aktiv` | ohne Tür, Schanktisch und Sitze |
| `ereignisse` | `melde`, `an` | – |
| `f`, `figur` | Lage der Figur; `armRechts` (Ellbogen, Schulter), `kopf`, `masse.groesse` | – |
| `kam` | Kamera (Sichtbarkeit des Innenraums, Hörer) | – |
| `tageslauf`, `himmel`, `wetter` | Sonne, Tageslicht, Wind (Licht, Schein, Rauch) | feste Werte |
| `stufe` | Name der Grafikstufe beim Start | „mittel“ |
| `erweiterungen.klang` | Klangmaschine (Aufnahmen, Räumlichkeit) | ohne Geräusche |
| `erweiterungen.auftraege` | Pfennige (`zustand.pf`), Sattsein (`zustand.satt`) | eigene Börse mit 12 Pfennigen |
| `erweiterungen.tasche` | Gegenstand in der rechten Hand (`zustand.hand`) | – |
| `reiten` | reitet die Figur? (dann kein Ausweichen) | – |
| `ui`, `eingabe` | Auswahlfeld, Meldungen, Gerät | schlichte eigene Anzeige |

Die Erweiterung hat `reihenfolge: 120`; sie braucht keine bestimmte Reihenfolge (auf andere Erweiterungen greift
sie erst zur Laufzeit zu).

## 11. Tests

- **Einbautest:** `node gasthaus/vorschau/tests/einbau.test.mjs`. Er entpackt `experiment` (Vorgabe
  `origin/experiment`, sonst `EINBAU_STAND=<Zweig oder Commit>`) in einen temporären Ordner außerhalb des
  Repositorys, kopiert die Dateien nach der Tabelle in Abschnitt 1, wendet die Diffs aus Abschnitt 2 an, baut das
  Spiel und prüft es im Testbrowser: Standort, Kollision, Tür, „drinnen“, Ereignisse, Bestellen und Trinken,
  Gegenstand der Tasche, Ausweichen, Kodex, Spielstand, Grafikstufen, keine Fehler in der Konsole, kein Abruf aus
  dem Netz. Mit `EINBAU_SPIELTESTS=x-kodex,stufe4a` (oder `alle`) laufen zusätzlich Tests des Spiels in der Kopie;
  scheitert einer, läuft er zum Vergleich in einer Kopie ohne Gasthaus, und als Fehler zählt nur, was allein mit
  Gasthaus scheitert. Weitere Schalter: `TEST_PORT` (Vorgabe 4197), `EINBAU_BEHALTEN=1` (Kopie nicht löschen).
  Ergebnis: `gasthaus/vorschau/tests/einbau-ergebnis.json`, Bilder: `gasthaus/vorschau/einbau/`. Dauer: knapp eine
  Minute ohne die Tests des Spiels, mit allen Tests des Spiels gut eine Stunde.
- **Vorschau:** `node gasthaus/vorschau/tests/ablaeufe.test.mjs` prüft die Abläufe ohne Spiel (65 Prüfungen).
- **Spiel:** nach dem Einbau `npm test`. Das Ergebnis meines Laufs in der Kopie steht in `gasthaus/BERICHT-G3.md`.
