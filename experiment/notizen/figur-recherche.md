# Recherche zur Etappe F (Figur: Gestalt, Kleidung, Bewegung)

Stand 18.12.2026. Alle Fundstellen stammen aus der Websuche der Sitzung und sind **nur als Suchauszug gelesen**: Die
Seiten selbst ließen sich über das Netz der Sitzung nicht öffnen (wie in Etappe M10 festgestellt). Sie gelten deshalb
als „Trefferauszug, ungeprüft“. Angaben ohne Fundstelle sind „Fachwissen, ungeprüft“. Externe Dateien (Bilder,
Bewegungsdaten) werden nicht eingebaut; Gestalt und Bewegung bleiben prozedural.

## 1. Bewegung des Menschen (Auftrag 3.2)

Die Spielfigur kennt kein langsames Gehen: Laufen (4,8 m/s) ist der Standard, dazu Sprint (7,7 m/s) und Schleichen.
Die Werte zum Gehen dienen als Vergleich und für das Schleichen.

| Lage | Größe | Soll | Fundstelle (Trefferauszug) |
| --- | --- | --- | --- |
| Gehen | Knie, Standphase | 5–10° beim Aufsetzen, bis 15–20° in der Belastung | Missouri, „Normal Gait“: `https://medicine.missouri.edu/sites/default/files/pm-r/Normal_Gait.pdf`; FRCS-Folien Newcastle (lists.ncl.ac.uk) |
| Gehen | Knie, Schwungphase | etwa 60° | PMC-Tabelle `https://pmc.ncbi.nlm.nih.gov/articles/PMC555760/table/T3` |
| Gehen | Hüfte | 25–30° Beugung beim Aufsetzen, etwa 10° Streckung | wie oben |
| Gehen | Becken um die Hochachse | etwa ±5° | wie oben |
| Gehen | Brustkorb gegen Becken | langsam etwa gleichsinnig, mit steigendem Tempo gegensinnig | PubMed 11840116: `https://pubmed.ncbi.nlm.nih.gov/11840116/` |
| Laufen | Knie, Schwung | 90° (eine Übersicht) bis 125° (Physiopedia) | `https://www.physio-pedia.com/Running_Biomechanics`; PMC555760 |
| Laufen | Hüftbeugung im Schwung | etwa 55° | wie oben |
| Laufen | Schwunganteil des Zyklus | etwa 62 % (Gehen 40 %) | wie oben |
| Laufen | Ellbogen | „deutlich stärker gebeugt“, etwa ein rechter Winkel | keine Fundstelle (Richtwert des Auftrags), ungeprüft |
| Sprint | Rumpf | beim Antritt nach vorn geneigt, bei Höchsttempo aufrecht; keine Gradzahl belegt | Wikipedia „Biomechanics of sprint running“; Studien zur Rumpfneigung in den ersten Schritten (Leeds Beckett, Western Sydney) |
| Stehen | Atmen | Brustumfang zwischen Aus- und Einatmen 3–5 cm (Bandmaß), Hub vorn deutlich weniger; Ruhe 12–20 Züge je Minute (Zahl nicht belegt) | Loyola, „Normal Tidal Breathing“: `https://www.meddean.luc.edu/lumen/MedEd/medicine/pulmonar/apd/pp.htm` |
| Stehen | Blinzeln | 14–17 je Minute, 100–150 ms (andere Angaben 100–400 ms) | Cleveland Clinic `https://my.clevelandclinic.org/health/body/blinking`; Wikipedia „Blink“ |
| Schleichen, Sprung, Sitzen | Gelenkwinkel | keine Fundstelle; Sitzen: Hüfte und Knie etwa 90° | Fachwissen, ungeprüft |
| Reiten um 1200 | Sitz | lange Steigbügel, Beine ziemlich gestreckt und etwas nach vorn (nach dem Teppich von Bayeux) | `https://literallyhorsecrazy.blogspot.com/2020/05/elements-of-medieval-horseriding.html` (Blog), `https://kpu.pressbooks.pub/ancientandmedievalworld/chapter/the-pictorial-evidence/` |

## 2. Gegenprobe: Ist vor der Etappe (Auftrag 3.3)

Gemessen mit `werkzeuge/figuren/winkel.mjs` (Grafikstufe „mittel“, je Lage 2 bis 3 s nach dem Einschwingen, beide
Seiten; Grad, kleinster bis größter Wert). Knie: Beugung zwischen Ober- und Unterschenkel; Hüfte: Oberschenkel gegen den
Rumpf, positiv nach vorn; Schulter: Schwung, positiv nach vorn; Rumpf: Neigung nach vorn.

| Lage (Tempo) | Knie | Hüfte | Ellbogen | Schulter | Rumpf | Becken / Schultern um die Hochachse | Atmen |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Stehen | 19,8 | 9,9 | 10,3 | 0 | 0 | 0 / 0 | keins |
| Schleichen (0,9 m/s) | 78–101 | 36–91 | 39 | 10–19 | 23–24 | 0 / 0 | – |
| Laufen (4,8 m/s) | 5–90 | −25 … 47 | 58–68 | ±29 | 5–6 | 0 / 0 | – |
| Sprint (7,7 m/s) | 5–119 | −23 … 76 | 96–112 | ±75 | 12–25 | 0 / 0 | – |
| Reiten Schritt | 84–85 | 57–59 | 65–67 | 31–32 | 2 | – | – |
| Reiten Galopp | 79–90 | 55–78 | 62–70 | 27–36 | 3–20 | – | – |

Abweichungen vom Soll und Entscheidung:
- **Becken und Schultergürtel drehen nicht** (Rumpf ist starr, `a.schulter.rotation.y = 0`). Wird ergänzt (F5): Becken
  ±5° im Schritttakt, Schultergürtel gegensinnig, beim Schleichen fast gleichsinnig (langsam).
- **Ellbogen beim Laufen 58–68°**: Richtwert „etwa ein rechter Winkel“ (ungeprüft) → leicht auf etwa 75–85° anheben.
- **Sprint**: Die Neigung ist bei Höchsttempo am größten (25°). Soll: beim Antritt stärker, bei Höchsttempo aufrechter →
  Neigung nach Beschleunigung statt nur nach Tempo (F5).
- **Atmen und Blinzeln fehlen** → ergänzen (F5).
- Knie im Schwung (Laufen 90°, Sprint 119°) und Hüfte liegen im Soll: keine Änderung.
- **Stehen mit 20° Kniebeugung**: Soll wäre fast gestreckt. Die Hüfthöhe im Stand ist Teil der Maße (`masse.huefte`),
  die nach dem Auftrag unverändert bleiben; deshalb keine Änderung (vermerkt).
- **Reitsitz**: Knie 80–90° gebeugt, um 1200 eher lange Bügel mit gestrecktem Bein. Die Steigbügel gehören zum
  Pferdemodell (nur lesender Zugriff); keine Änderung (vermerkt).

## 3. Stoff (Auftrag 3.4)

- Verlet-Integration mit Abstandsbedingungen (Jakobsen, „Advanced Character Physics“, 2001) und die daraus entwickelte
  positionsbasierte Dynamik (Müller u. a., 2007) sind die üblichen Verfahren für Stoff in Echtzeit; beide arbeiten mit
  Positionen statt Kräften und bleiben bei wenigen Iterationen stabil. Fundstelle (Trefferauszug): „Position based
  dynamics“, `https://www.academia.edu/114764739/Position_based_dynamics`.
- Auf Telefonen und Tablets sind volle Stoffverfahren teuer; empfohlen werden kleine Gitter und wenig Iterationen
  (Arm, Blog „Clothing simulation to mobile“: `https://developer.arm.com/community/arm-community-blogs/b/mobile-graphics-and-gaming-blog/posts/clothing-simulation-to-mobile`, Trefferauszug).
- **Entscheidung**: Verlet-Gitter auf der CPU (Mantel 10 × 6, Saum des Waffenrocks 8 × 3 Punkte) in Weltkoordinaten,
  feste Teilschritte (höchstens drei je Bild), Abstandsbedingungen längs, quer und diagonal, Kapseln für Beine, Rumpf
  und Arme sowie das Rumpfprofil des Pferdes. Das sichtbare Netz wird aus dem Gitter interpoliert. Ein reiner
  Vertex-Shader kann weder Trägheit je Stelle noch Kollision mit dem Pferd; eine GPU-Simulation lohnt für 60 bis 90
  Punkte nicht.

## 4. Gesicht (Auftrag 3.4)

Trefferauszüge: Augen auf halber Kopfhöhe (Scheitel bis Kinn, ohne Haar); Nasenbasis in der Mitte zwischen Augen und
Kinn, Mund in der Mitte zwischen Nase und Kinn (Zeichenlehre `https://lifedrawing.academy/life-drawing-academy-news/51-portrait-drawing-rules`);
Augenabstand gleich einer Augenbreite (orbitaler Kanon) und Breite der Nasenflügel gleich dem inneren Augenabstand
(orbitonasaler Kanon, neoklassische Kanons: `https://head-face-med.biomedcentral.com/articles/10.1186/s13005-015-0064-y`);
Ohren von der Braue bis zur Nasenbasis; Mundbreite je nach Quelle eine Augenbreite oder der Abstand der Pupillen
(uneinheitlich). Gesichtsdrittel (Haaransatz–Nasenwurzel–Nasenbasis–Kinn) etwa gleich. Die Kanons sind Näherungen.

## 5. Hand (Auftrag 3.4)

Trefferauszüge (Studie aus Korea, `https://synapse.koreamed.org/articles/1516087497`): Fingerlängen im Mittel Daumen 49,5,
Zeige- 63,9, Mittel- 70,7, Ring- 65,5, kleiner Finger 53,3 mm; größte Spreizung Daumen–Zeigefinger etwa 53°. Die
Gliedlängen (Grund-, Mittel-, Endglied) stehen in der Tabelle von Greiner (US Army 1991, `https://apps.dtic.mil/sti/pdfs/ADA244533.pdf`),
die nicht gelesen werden konnte. Verwendet: Grund : Mittel : Endglied etwa 1 : 0,62 : 0,47 (Fachwissen, ungeprüft),
Daumen mit zwei Gliedern, um etwa 40° zur Handfläche gedreht.

## 6. Historisches (Auftrag 3.5)

| Angabe | Fundstelle (Trefferauszug) | Stand |
| --- | --- | --- |
| Kettengeflecht im Muster „4 in 1“ (vier Ringe durch einen) | Wikipedia „Chain mail“ | ungeprüft (Muster allgemein belegt, Seite nicht gelesen) |
| Ringgröße: Nachbauten 6–9 mm Innendurchmesser | Händlerseiten (keine Quelle für Funde) | ungeprüft; im Spiel etwa 1 cm außen (Vorgabe) |
| Hauberk mit angearbeiteter Kapuze, lange Ärmel, knielang | keine wissenschaftliche Fundstelle gefunden | ungeprüft (Fachwissen) |
| Deutscher Orden: weißer Mantel mit einfachem schwarzem Kreuz; Ritterregel 1198, bestätigt 1199 | TU Chemnitz `https://www.tu-chemnitz.de/monsax/klosterleben/kl_orden/or_deutsch.html`; `https://www.worldhistory.org/trans/de/1-17154/deutschritter/`; `https://www.deutscherorden.de/site/dasfamiliareninstitut/geschichte` | ungeprüft (Seiten nicht gelesen) |
| Lage und Größe des Kreuzes auf dem Mantel | nichts gefunden | Spielzugeständnis: klein, linke Brust nahe der Schulter |
| Ärmelloser Waffenrock über der Rüstung, um Farben oder Wappen zu zeigen | `https://www.worldhistory.org/Medieval_Knight/` | ungeprüft; Datierung ins späte 12. Jh. nicht bestätigt; Kreuz darauf „umstritten“ (Kodex) |
| Reitsitz mit langen Bügeln | siehe Abschnitt 1 | ungeprüft |

## 7. Kopf der Spielfigur und Bewegung der Dorfbewohner (Mega-Auftrag R4)

Stand 18.12.2026. Fundstellen wie oben nur als Suchauszug gelesen („Trefferauszug“).

### 7.1 Kopf: Soll und Ist

| Lage | Soll | Fundstelle | Ist vor R4 (e79e0ee) | Ist nach R4 |
| --- | --- | --- | --- | --- |
| Laufen (4,8 m/s) | Nicken 1–2°, Hub etwa 1 cm, zweimal je Doppelschritt | Vorgabe des Auftrags; Takt 1,4–2,5 Hz und Nicken als Ausgleich zum Hub des Kopfes (Hirasaki u. a. 1999, Exp Brain Res 127, 117–130, `https://link.springer.com/doi/10.1007/s002210050781`, Trefferauszug) | 0,00°, 0,00 cm | 1,74°, 1,01 cm |
| Sprint (7,7 m/s) | kräftiger als beim Laufen | Vorgabe; Höchstausschlag in allen untersuchten Gangarten unter 20° (Pozzo, Berthoz, Lefort 1990, `https://link.springer.com/doi/10.1007/BF00247595`, Trefferauszug) | 0,00°, 0,00 cm | 3,44°, 2,00 cm |
| Kurve 90° | Kopf zuerst in die neue Richtung, der Körper folgt; Kopf 0,2–0,6 s vor dem Rumpf, Versatz zur Gehrichtung 20–40° bzw. bis 25° | Springer 2008 (`https://link.springer.com/article/10.1007/s00221-008-1525-3`, nach Grasso u. a. 1996/1998), Imai u. a. 2001 (Trefferauszüge) | Kopf hinter dem Körper (45° nach 0,100 s, Körper 0,083 s), Vorlauf 0,6° | Kopf vor dem Körper (45° nach 0,050 s, Körper 0,083 s), Vorlauf 22,5° |
| Sattel, Galopp | gedämpft mit dem Gang, nie weiter als der Kopf des Pferdes | Vorgabe | 0,00° | 2,26° (Grenze: halbes Nicken des Pferdekopfs, 5,7°) |
| Sattel, ohne Galopp | wie oben | Vorgabe | 0,00° | 0,36° |

Messung: `tests/kopfbewegung.mjs` (ebener Weg, Spannweite halbiert; Kurve: Stick nach 1 s Laufen zur Seite). Die
Figur wendet im Spiel viel schneller als ein Mensch (90° in etwa 0,15 s); der zeitliche Vorlauf des Kopfes ist deshalb
kürzer als in der Literatur, der Winkel liegt im Soll. Umsetzung: `src/figur/gang.js` (Takt, Nicken, Hub; gemeinsam mit
den Dorfbewohnern), `src/figur/beine.js` (Vorausdrehen nach Drehrate und Wunschrichtung; im Sattel gedämpfte Feder
vom Auf und Ab des Sattels, weich begrenzt), Werte in `CONFIG.figurdetail.bewegung.kopf`.

### 7.2 Arbeitsgänge der Dorfbewohner

| Arbeit | Darstellung im Spiel | Fundstelle (Trefferauszug) | Stand |
| --- | --- | --- | --- |
| Hacken | Breithacke mit beiden Händen; ausholen über die Schulter, Schlag vor die Füße, zum Körper ziehen | Monatsbilder („Labours of the Months“, in Kalendern des 13. Jh. verbreitet: `https://www.medievalists.net/2022/07/medieval-calendars-labours-months/`) | Bildtradition belegt, Bewegungsfolge ungeprüft |
| Jäten | nicht eigens dargestellt (der Garten nutzt die Hacke) | – | ungeprüft |
| Dreschen | Flegel aus Stiel und Klöppel, mit Leder verbunden; Schwung über den Kopf auf die Tenne | Museum of English Rural Life (`https://www.reading.ac.uk/adlib/Details/collect/316`), Wikipedia „Flail (tool)“ (Bild französischer Bauern um 1270) | Gerät belegt, Bewegung ungeprüft |
| Holz hacken | Beil mit beiden Händen über den Kopf, Schlag auf den Hackklotz | – | ungeprüft (Fachwissen) |
| Wasser tragen | Eimer seitlich in einer Hand, Arm gestreckt und abgespreizt; der Rumpf neigt zur Gegenseite | Ergonomie einseitiger Lasten (u. a. `https://pmc.ncbi.nlm.nih.gov/articles/PMC4512759`; seitliche Beugung und Ausgleich auf der Gegenseite) | Biomechanik belegt (heutige Studien); historische Trageweise ungeprüft |
| Schmieden | Hammer rechts, Zange links, Schlag auf den Amboss | Crossley (Hg.), Medieval Industry, 1981 (`https://www.medievalists.net/2011/06/the-medieval-blacksmith-and-his-products/`: Der Schmied hält das Eisen mit der Zange und schmiedet mit Hämmern) | im Grundsatz belegt; Darstellung des 12. Jh. ungeprüft; kein Zuschläger |

### 7.3 Bewohner: Ist und Umsetzung

Ist vor R4 (Bilder `experiment/notizen/mega-bilder/r4-bewohner-vorher.jpg`): Arme als starre Stäbe ohne Ellbogen
(Schwung ±23°), Beine mit Hüfte und Knie nach einer Sinuskurve, kein Nicken des Kopfes, keine Rumpfneigung im Gang;
bei der Arbeit kippte der ganze Körper samt Beinen (kein Hüftgelenk), Werkzeuge als Verlängerung des Arms, die zweite
Hand ohne Griff; Eimer ohne Ausgleich.

Nach R4 (`r4-bewohner-nachher.jpg`, Messung `tests/x-rueckmeldung.mjs`, R4): Hüftgelenk und Ellbogen wie bei den
Leuten im Gasthaus (`src/figur/gelenke.js`), alle Körperteile als ein Netz mit Knochen (ein Zeichenaufruf statt neun);
Gang mit den Funktionen der Spielfigur (`src/figur/gang.js`: Becken und Schultern gegenläufig, Armschwung, Nicken)
und Beinwinkeln nach Abschnitt 1. Gemessen (Knecht): Arm ±19,8°, Ellbogen 8,5°, Hüfte 37,8°, Knie bis 62,3°, Kopf
±1,4°. Je Person (`src/daten/bewegungen.js`): Die Alte geht mit Hüfte 16,6°, Arm ±8,8° und 9,5° Rumpfneigung, die Magd
mit 23,4°, ±16,8° und 0,9°. Eimer links: Rumpf 5,4° zur Gegenseite, Arm 11,5° abgespreizt und gestreckt. Arbeiten nach
Schlüsselhaltungen mit weichen Übergängen; die zweite Hand greift den Stiel (höchstens 7 mm daneben).
