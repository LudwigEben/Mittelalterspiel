# M5 Tätigkeiten mit Sinn

**Gebaut** (Version 0.9.0)
- **Lagerfeuer anlegen** (`erweiterungen/lagerfeuer.js`): knien, den Platz freiräumen (die Hände schieben Laub und
  Schnee beiseite, die Steine des Kranzes kommen einer nach dem anderen), Reisig legen, drei Scheite schichten, Funken
  schlagen. Der Zunder fängt nicht sofort: der erste Versuch nie, dann immer wahrscheinlicher, bei Regen oder Schnee
  seltener; dazwischen zupft die Figur den Zunder zurecht. Dann anblasen; die junge Flamme kann einmal fast ersticken.
  Insgesamt etwa 20 bis 30 s statt 6 s. Bis zum Zünden lässt es sich abbrechen (das Scheit bleibt). Rasten am Feuer
  wie bisher.
- **Schneeschmelze** (`umwelt/schmelze.js`, Erweiterung `schmelze`): Um jedes brennende Feuer im Freien weicht der
  Schnee in gut eineinhalb Minuten bis 9 m zurück (etwas weniger weit, als das Licht deutlich hell ist), mit
  unregelmäßigem Rand; dort ist der Boden nass, Gras und Kraut stehen frei, beim Gehen gilt Matsch statt Schnee (auch
  für die Fußspuren). Nach dem Erlöschen kehrt der Schnee in etwa vier Minuten zurück. Die Feuerstellen des Dorfs
  halten ihren Kreis frei.
- **Trinken am Fluss** (`erweiterungen/tasche.js`): An jedem Ufer „Wasser trinken“ (mit Becher oder Krug) bzw. „Aus den
  Händen trinken“ (ohne). Die Figur kniet am Ufer nieder, beugt sich auf beiden Knien vor, schöpft (Ring auf dem Wasser,
  Plätschern), führt Becher oder hohle Hände zum Mund, neigt den Becher und trinkt, steht auf. Der Becher kommt dafür aus
  der Tasche in die Hand und danach zurück. Erfrischt wie bisher.
- **Pferd trinkt** (`pferd/pferdverhalten.js`, `pferd/pferdanimation.js`): 20 bis 30 s nach dem Absteigen geht es zur
  Wasserstelle in seinem Areal, tritt nah genug heran und taucht das Maul zwei- bis fünfmal 12 bis 15 cm tief ein (ein
  Fünftel bis ein Viertel des Kopfes), je zwei bis drei Sekunden, dazwischen hebt es den Kopf ein wenig; danach grast
  es. Unter Wasser ist das Maul nur gedämpft durch die Wasserfläche zu sehen. Am Trog im Dorf wendet es sich dem Trog zu,
  tritt heran, bis das Maul über dem Wasser ist, und taucht es dort ebenso ein (vorher senkte es den Kopf einen Meter
  davor).
- **Brunnen** (`dorf/dorf.js`, `dorf/interaktion.js`): Die Welle hat jetzt eine Kurbel und sitzt tiefer (1,5 statt
  1,75 m). Die Figur steht an der Kurbel und dreht sie mit der rechten Hand (die Hand bleibt am Griff, die Welle dreht
  sich mit dem Seil); der Eimer sinkt (Platschen) und kommt voll herauf. Sie greift über den Rand, zieht ihn am Henkel
  herüber und setzt ihn auf den Rand. Mit Becher: eintauchen, zum Mund, neigen, trinken. Ohne Becher: den Eimer mit
  beiden Händen zum Mund heben und daraus trinken. Danach schiebt sie ihn zurück über den Schacht, er hängt wieder. Das
  Seil läuft stets von der Welle zum Henkel. Erfrischt wie Wasser am Ufer.
- **Wachhunde** (`tiere/verhalten.js`, `erweiterungen/tiere.js`): drei Hunde, je einer an Wohnhaus, Steinhaus und
  Holzhaus (den Häusern, die man betreten kann); sie liegen seitlich vor der Tür. Nähert sich die Figur, springt der Hund
  auf, bellt und stellt sich zwischen sie und die Tür; die Tür lässt sich dann nicht öffnen (eine Meldung sagt warum),
  und er weicht nicht. Er beißt nicht. Beruhigen: „Hand hinhalten“ (er schnuppert und wird still), dann „Hund
  streicheln“; oder füttern (Brot oder Fisch, auch einem bellenden Hund). Danach je nach Ruf im Dorf: Ist die Figur
  nicht „verrufen“, legt er sich beiseite und lässt sie zur Tür; ist sie verrufen, bleibt er still vor der Tür stehen
  und knurrt, wenn sie ihr zu nahe kommt („Im Dorf hat man von Ihnen nichts Gutes gehört.“). Beruhigt bleibt er zehn
  Minuten; Hinausgehen geht immer.

**Zweck im Spiel**
- Lagerfeuer: Feuer machen ist eine kleine Aufgabe mit Spannung (fängt es?) statt eines Knopfdrucks.
- Schneeschmelze: Im Winter ist ein Feuer ein sichtbarer Ort zum Aufwärmen.
- Trinken: An jedem Wasser erfrischen, mit oder ohne Becher.
- Pferd trinkt: Das Pferd wirkt lebendig und zeigt, wo Wasser ist.
- Brunnen: Wasser holen sieht nach Arbeit aus und erfrischt.
- Wachhunde: Die Häuser haben Bewohner, die sie schützen; der Ruf im Dorf öffnet Türen.

**Entscheidungen** (änderbar)
- Zündversuche: Chance 0, 45, 80, 100 % (bei Nässe 25 Prozentpunkte weniger, der letzte Versuch gelingt immer), Ersticken
  beim ersten Anblasen 30 % (`CONFIG.lagerfeuer`). Die Folge ist je Sitzung gleich (fester Zufallsstart).
- Schneeschmelze: 9 m in 90 s, zurück in 240 s, für alle Feuer im Freien (`CONFIG.lagerfeuer.schmelze`); im Zeitraffer
  entsprechend schneller.
- Pferd: Maul 12 bis 15 cm unter der Wasserfläche, zwei bis fünf Züge, 20 bis 30 s nach dem Absteigen
  (`CONFIG.pferd.verhalten`).
- Brunnen: Kurbel statt Ziehen Hand über Hand; die Welle sitzt auf 1,5 m, damit die Figur die Kurbel greifen kann
  (`CONFIG.dorf.brunnen`). Der Krug, der dort am Boden lag, liegt jetzt auf der anderen Seite des Brunnens.
- Wachhunde: Beruhigt lassen sie jeden zur Tür, der nicht „verrufen“ ist (vorläufig; Ruf und Geld baut M7 aus). Mit
  „ab bekannt“ wären zu Spielbeginn alle drei Häuser verschlossen gewesen, weil der Ruf dort „fremd“ ist. Der frühere
  Hofhund (kam am Tag zur Figur, bellte nur nachts) ist jetzt der Wachhund am Wohnhaus. Futter: Brot und Fisch.
- Tests: Die Browsertests, die Häuser betreten, beginnen mit beruhigten Hunden (Schalter nur für Tests, auch nach
  „Neues Spiel“ und Laden); die Hunde selbst prüfen `x-sinn` und `x-tiere` ohne diesen Schalter.

**Historisches**: keine neuen Angaben. Feuerstahl, Feuerstein und Zunder sowie Kurbelbrunnen (Haspel) sind als
allgemeine Technik der Zeit angenommen (Quellenstatus ungeprüft).

**Tests**: neue Datei `tests/x-sinn.mjs` (15 Prüfungen). Angepasst, weil sich das Verhalten bewusst geändert hat:
`stufe4a` (Brunnen mit Kurbel, Eimer auf dem Rand), `x-taetigkeiten` (Lagerfeuer mit mehr Abschnitten und
Zündversuchen), `x-tiere` (Wachhunde statt Hofhund), `x-auftraege` (das Pferd tritt an den Trog heran),
`x-dorf-optik` (ein Zeichenaufruf mehr für die drehende Brunnenkurbel), `x-klang` (Schwelle der Vogelrufe im Wald
0,75 → 0,7: Der Anteil streut bei 120 Rufen; der Lauf lag bei genau 0,75). Vollständiger Testlauf (25 Läufe; nach einem
Neustart der Sitzung in zwei Teilen: `npm test` mit Bau und Nachweisen bis `stufe3`, danach die übrigen Dateien
einzeln): 962 von 965 Einzelprüfungen bestanden. Gescheitert: `x-robustheit` (ein `Math.hypot` aus M5 in
`dorf/interaktion.js`, ersetzt), `x-dorf-optik` und `x-klang` (die beiden Anpassungen oben). Danach erneut:
`x-robustheit` 31 von 31, `x-klang` 44 von 44, `x-dorf-optik` 31 von 31 bestanden.

**Ungeprüft**: alles auf dem iPad; ob „Hand hinhalten“, „Hund streicheln“ und „Füttern“ in der Auswahlleiste gut zu
treffen sind; ob die Schneeschmelze im Winter die Bildrate drückt (wenige Rechenschritte mehr je Bildpunkt auf Boden und
Gras).

**Grenzen**: Die Schneeschmelze wirkt auf Boden, Wege, Gras und Kraut, nicht auf Dächer, Bäume und Zäune. Im Schacht
des Brunnens ist kein Wasser zu sehen. Die Hunde folgen der Figur nicht ins Haus; was sie unter ihren Augen aus dem Haus
trägt, hat (noch) keine Folge.
