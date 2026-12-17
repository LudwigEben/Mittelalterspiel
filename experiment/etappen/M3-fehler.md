# M3 Fehler an Figur, Pferd, Tieren und Kindern

**Gebaut** (Version 0.7.0)
- **Rock und Mantel** (`figur/stoff.js`): Rock (Kotte, Gambeson, Kettenhemd, Waffenrock, Überrock) und Mantel verformen
  sich im Vertex-Shader mit den Beinen: Jede Seite des Tuchs folgt dem Bein auf ihrer Seite (Hüfte, Knie, Knöchel je
  Bild als Uniforms), die Mitte beiden zur Hälfte, ab der Hüfte zunehmend. Der Mantel weicht nur nach hinten aus (vorn
  ist er offen) und schwingt mit dem Takt der Schritte seitlich, mit etwas Trägheit. Der Schattenwurf verformt sich
  mit. Der Mantel liegt oben höher und weiter über den Schultern (die Schultergelenke ragten heraus).
- **Greifsystem** (`figur/figur.js`, `figur/handgegenstaende.js`): drei Handformen (offen; Faust um einen Griff; hohle
  Hand um Becher, Apfel, Brot, Scheit). Jeder Gegenstand hat einen Haltepunkt in der Mitte der Faust und eine
  Griffachse (vom Daumen zum kleinen Finger): Der Krug hängt am Henkel mit dem Bauch zur Körpermitte, Messer, Seil,
  Beutel und Fisch stecken in der Faust bzw. hängen daran, die Axt wird am Stielende getragen, die getragene Angel
  senkrecht. Die Fackel steckt in der linken Faust, der Eimer hängt mit dem Bügel in der rechten, beim Reiten halten
  beide Fäuste die Zügel, beim Führen die rechte. Die Handform ist mit dem Unterarm in einem Netz (kein zusätzlicher
  Zeichenaufruf).
- **Aus dem Wasser**: Geht die Figur aus dem tiefen Wasser gleich weiter, setzt sie sofort Schritte (vorher glitt sie
  mit stehenden Beinen vorwärts); die Füße kommen dabei mit begrenztem Tempo aus der Schwimmlage unter den Körper, ohne
  zu springen. Die Schwimmmechanik selbst ist unverändert.
- **Doppeltreppe**: Die steile Seite hat jetzt vier Stufen zu 0,288 m statt drei zu 0,36 m. Das Pferd steigt höchstens
  0,3 m hinauf und 0,32 m hinab (`CLAUDE.md`); deshalb wirkte diese Seite für das Pferd wie eine Wand. Jetzt geht es
  beide Seiten; die Seitenkanten des Podests (1,44 m) betritt es weiter nicht.
- **Aufsitzen am Hang** (Auftrag 4.3): überall, wo das Pferd stehen kann (bis zu seiner Hanggrenze, gut 65 %), auch an
  Bachböschungen; im Wasser nur, wo die Figur waten kann (wie bisher).
- **Pferd am Zügel führen** (`erweiterungen/fuehren.js`, `pferd/pferdverhalten.js`): neben dem Kopf des Pferdes
  „Am Zügel nehmen“; die Figur greift die Zügel unter dem Kinn, danach folgt ihr das Pferd überall, wo es gehen kann,
  auch am Hang. Bei lockerem Zügel bleibt es stehen und wendet nur den Kopf zur Figur; spannt sich der Zügel, folgt
  nach einem Augenblick der Körper, erst wendend, dann im Schritt etwa 2 m hinter der Figur (die dabei im Schritt geht).
  „Zügel loslassen“ beendet es; ebenso Aufsitzen, Schwimmen oder ein zu großer Abstand. Die Zügel laufen dabei vom
  Gebiss in die rechte Hand. **Zügel**: Es gab sie (vom Gebiss zu den Händen des Reiters, ohne Reiter zum Sattel), aber
  sie waren sehr dünn; jetzt sind sie breiter und flach wie ein Lederriemen und werfen Schatten.
- **Vom Pferd aus ansprechen** (`erweiterungen/vompferd.js`): Reitet man im Stand oder langsamen Schritt an einen
  Bewohner, den Hirten oder ein Kind heran, bietet der Aktionsknopf „Ansprechen“ an. Das Gespräch mit Auswahlfeld und
  Aufträgen läuft wie zu Fuß und bleibt offen, solange das Pferd langsam und nah bleibt.
- **Mit dem Pferd in Häuser**: Scheune und Stall sind bisher geschlossene Baukörper (auch zu Fuß nicht begehbar);
  begehbar sind nur Wohnhaus, Steinhaus und Holzhaus, deren Türen für Pferd und Reiter zu niedrig sind. Das Pferd bleibt
  also draußen; umgebaut wurde nichts (Merkposten für M6, falls Scheune oder Stall begehbar werden).
- **Sitzen am Feuer**: Während eines Ablaufs (Sitzen, Liegen, Trinken …) erholt sich die Ausdauer wie im Stehen, im
  Sitzen und Liegen ein Viertel schneller; auf der Leiter nicht.
- **Spuren der Bewohner und Kinder**: Je Schritt ein Abdruck im Schnee, Matsch, Sand und auf feuchtem Boden (auf Straßen,
  Stein und im Haus nicht), Kinder mit kleineren Schuhen, nur in der Nähe der Figur (45 m). Sie stehen in einem eigenen
  Ringpuffer (240) und verdrängen die eigenen Spuren der Figur nicht; nicht im Spielstand.
- **Kinder** (`erweiterungen/figuren.js`, `daten/kinder.js`): Hanno, Jutta und Kuno lassen sich ansprechen und die Hand
  geben (umarmt werden sie nicht). Jedes hat eine eigene Art (Hanno will Ritter werden und prahlt, Jutta zählt alles,
  Kuno ist der Kleinste und mag Tiere) und dazu Sätze je nach Lage (beim Fangen, wenn die Figur reitet). Angesprochen
  bleibt ein Kind stehen und schaut zur Figur. Die Figur läuft nicht mehr durch Kinder hindurch.
- **Tiere**: Figur und Tiere schieben sich auseinander (leichte Tiere weichen mehr, schwere weniger; nur zu Fuß). Beim
  Ausweichen vor Hindernissen versuchen die Tiere mehr Richtungen, zuerst die zuletzt gewählte Seite (kein Pendeln vor
  einem Zaun). **Zaun**: In 3360 Stichproben über einen Nachmittag, den Abend (Stallgang) und den Morgen blieb kein Schaf
  und kein Rind außerhalb der Weide (außer auf dem Weg durchs Gatter). Was vermutlich zu sehen war: Beim Rind wurde nur
  ein Kreis um die Körpermitte geprüft, Hals und Kopf ragten über ihn hinaus und konnten durch die Stangen reichen. Jetzt
  muss auch die Kopfspitze frei sein.
- **Pfennig-Schleife** „Holz für die Esse“: Bertholds Hilfe (drei Scheite) bleibt verbraucht, auch nach Abbruch und
  erneuter Annahme. Geprüft: Der Eimer des Wasserauftrags wird beim Abbruch zurückgenommen, die übrigen Aufträge
  geben ihren Lohn nur einmal; Sammelstellen füllen sich einmal am Tag (ein langsamer, gewollter Verdienst).
- **Eigenes Laub für Birke, Linde und Erle** (`werkzeuge/wald/laub_eigen.py`): gezeichnete Büschel (Birke klein, hell,
  rautenförmig und doppelt gesägt; Linde herzförmig mit schiefem Grund; Erle rundlich mit eingekerbter Spitze, dunkel).
  Der Laubatlas hat jetzt 4 × 2 Felder (2048 × 1024; die vier bisherigen Felder unverändert übernommen).
- **Frühere Meldungen**: Regen löscht die Fackel nicht (geprüft, war schon behoben). Das Kleidungsmenü ließ sich im
  Testbrowser nicht zum Hängen bringen (viermal hintereinander geändert, jedes Mal übernommen; ebenso im Baukasten);
  dessen Knöpfe „Spiel beginnen“ und „Zurück“ lösen jetzt beim Antippen aus wie alle übrigen. Sprint: Oberkörper weiter
  vorn (0,44 statt 0,31 rad), größere Schritte (1,25 statt 1,17 Körpergrößen) mit kürzerem Bodenkontakt (kein
  Ausfallschritt), Arme enger und kräftiger schwingend. Aufsitzen: In der Bildfolge
  (9 Bilder von beiden Seiten) taucht kein Bein in Sattel oder Pferdeleib (der Test misst die Eindringtiefe).

**Zweck im Spiel**
- Rock und Mantel: Die Figur sieht beim Gehen, Laufen, Sitzen und Reiten glaubwürdig aus; der Mantel lebt mit.
- Greifsystem: Was die Figur hält, sieht gehalten aus (Henkel in der Faust, Becher in der Hand).
- Ausstieg aus dem Wasser: kein Gleiten mehr am Ufer.
- Doppeltreppe und Aufsitzen am Hang: Das Pferd kommt dorthin, wo man es erwartet.
- Am Zügel führen: das Pferd wegführen, an einen Platz stellen oder über eine steile Stelle bringen, ohne aufzusitzen.
- Vom Pferd ansprechen: Fragen und Aufträge, ohne abzusteigen.
- Ausdauer im Sitzen: Rast am Feuer lohnt sich.
- Spuren der Bewohner: Im Schnee sieht man, wer wo gegangen ist (später auch für Fährten).
- Kinder: Sie gehören zum Dorf, haben etwas zu sagen und stehen im Weg wie alle anderen.
- Tiere: Man schiebt sich an Schafen vorbei, statt hindurchzulaufen.
- Pfennig-Schleife: Geld gibt es für Arbeit, nicht für Abbrechen und Neuanfangen.
- Laub: Birke, Linde und Erle sind am Laub zu erkennen.

**Entscheidungen** (änderbar)
- Doppeltreppe: Stufen der steilen Seite auf 0,288 m gesenkt, statt die Grenzen des Pferdes (0,3/0,32 m aus der
  `CLAUDE.md`) anzuheben. Umkehrbar in `src/daten/welt.js`.
- Aufsitzen: Hanggrenze = Grenze des Pferdes (`CONFIG.pferd.aufsitzen.neigungMax`, `null` = 33°).
- Führen: Die Figur geht dabei im Schritt (1,6 m/s, kein Sprint); das Pferd folgt etwa 2 m dahinter, trabt erst, wenn es
  3 m zurückliegt; über 5,5 m Abstand lässt die Figur los (`src/config/fuehren.js`). Eine Sache in der rechten Hand kommt
  beim Greifen der Zügel in die Tasche.
- Vom Pferd: Reichweite 3,4 m, nur bis 0,9 m/s; das Gespräch endet ab 1,3 m/s oder 4,2 m (`src/config/vompferd.js`).
- Kinder werden nicht umarmt; sie duzen den Knappen.
- Spuren der Leute: eigener Puffer, nur bis 45 m von der Figur (`CONFIG.spuren.leuteMax`, `leuteWeite`).
- Ausdauer im Sitzen und Liegen ×1,25 gegenüber dem Stehen.

**Historisches**: Die Namen der Kinder (Hanno, Jutta, Kuno) sind erfunden, als Namen für die Zeit ungeprüft. Alle Reden
frei erfunden. Blattformen nach heutiger Botanik, keine historische Angabe.

**Tests**: neue Datei `tests/x-fehler.mjs` (33 Prüfungen): Rock vor dem vorderen und Mantel hinter dem hinteren Knie
(Verschiebung wie im Shader nachgerechnet), Schultern unter dem Mantel, Handformen je Gegenstand, Fackel, Haltepunkt,
Ausstieg aus dem Wasser mit Tritten, Aufsitzen an der Bachböschung, Führen (Angebot, Zügel in der Hand, Kopf vor Körper,
Abstand, Hang, Loslassen, zu weit), Ansprechen vom Pferd (Angebot, Gespräch, Ende beim Davonreiten), Ausdauer im Sitzen,
Kinder (Angebote, Satz, Kollision), Spuren im Schnee, Schaf und Rind (Kollision), Weidetiere im Zaun, Pfennig-Schleife,
Laubatlas, Fackel im Regen, Kleidungsmenü, Sprint. Angepasst, weil sich das Verhalten bewusst geändert hat: `stufe1b`
(Aufsitzen am Hang erlaubt, am Steilhang über der Grenze des Pferdes gesperrt), `stufe3b` (steile Treppe nun begehbar),
`x-figuren` (Haltepunkt der Hand in der Mitte der Faust), `stufe1` (Sprintschritte bis 1,3 statt 1,2 Körpergrößen).
Vollständiger Testlauf (`npm test`, 24 Dateien): alle bestanden bis auf drei Prüfungen in `stufe1` (Sprintschritte zu
lang, Standfuß im Sprint zu weit hinten, Fußsprung beim Ausstieg aus dem Wasser); nach der Korrektur `stufe1` und
`x-fehler` erneut einzeln: `stufe1` 161 von 161, `x-fehler` 34 von 34 bestanden.

**Ungeprüft**: alles auf dem iPad; ob die Verformung von Rock und Mantel auf dem iPad flüssig bleibt (je Netz ein paar
Rechenschritte mehr im Vertex-Shader); ob „Am Zügel nehmen“ und die Aktionsleiste mit dem Finger gut zu treffen sind.

**Grenzen**: Die Verformung kennt nur die Beine; der Mantel weht nicht im Wind über das bisherige Schwingen hinaus und
legt sich beim Sitzen nicht auf die Sitzfläche. Die Hand hat drei feste Formen, keine Finger einzeln. Beim Führen geht
die Figur voraus; das Pferd seitlich an der Schulter zu führen ist nicht gebaut. Tiere finden um große Hindernisse keinen
Weg (sie weichen nur aus und suchen sich sonst ein anderes Ziel).
