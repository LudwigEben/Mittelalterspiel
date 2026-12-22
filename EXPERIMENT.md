# Experiment: Hauptlinie des Spiels

Dieser Branch (`experiment`) ist seit dem 17.12.2026 die Hauptlinie des Spiels. Er entstand als eigene Fassung neben
dem Hauptspiel und wird weiterhin nicht nach `main` zusammengeführt; `main` und der Branch `vor-experiment` bleiben
unberührt. Weiterbau seit 17.12.2026 nach dem Auftrag in `experiment/auftraege/M-auftrag.md`
(Etappen M0 bis M10, Stand in `experiment/PLAN.md`).

- Adresse: `https://ludwigeben.github.io/Mittelalterspiel/experiment/` (Hauptspiel: ohne `experiment/`)
- Eigener Speicherschlüssel im Browser (`mittelalterspiel-experiment.*`): Experiment und Hauptspiel überschreiben
  sich keine Spielstände.
- Figurenwerkstatt: `https://ludwigeben.github.io/Mittelalterspiel/experiment/werkstatt.html` (zweite Einstiegsseite,
  `werkstatt.html` und `src/werkstatt/`). Sie zeigt nur die Spielfigur und benutzt dieselben Module wie das Spiel; sie
  liest Spielstand und Einstellungen und schreibt nichts in den Browserspeicher. Stand der Arbeit:
  `experiment/etappen/WERKSTATT-stand.md`.
- Spielstand-Codes des Experiments beginnen mit `MAX`. Codes des Hauptspiels (`MAS`) lassen sich im Experiment
  einlesen; umgekehrt weist das Hauptspiel Codes des Experiments ab. Jede Änderung am Spielstandformat bekommt eine
  Migration; alte `MAX`- und `MAS`-Codes bleiben einlesbar.

## Regeln des Experiments (Auftrag)

Für diesen Branch gilt die `CLAUDE.md` mit folgenden Abweichungen:

- Aufgehoben: die Freigabe je Ausbaustufe, „abgenommene Teile nur nach Rückfrage ändern“, „keine unaufgeforderten
  Zusatzfunktionen“ und „keine externen Bild-, Modell- oder Tondateien“.
- Es bleiben: Leitprinzip Unterhaltung, historische Strenge (keine Magie, keine Anachronismen, kein Fantasy-Stil,
  auch bei fremdem Material), Bedienbarkeit auf dem iPad, flüssig und spielbar vor schön.
- Externe Dateien liegen im Repository unter `public/medien/`; zur Laufzeit wird nichts von fremden Servern geladen.
  Jede externe Datei steht mit Urheber, Quelle, Lizenz und Abrufdatum in `CREDITS.md`.
- Die Qualitätsanpassung bleibt erhalten; dazu kommt eine einfache Grafikstufe für schwächere Geräte.
- Die `CLAUDE.md` wird nicht geändert. Abweichungen und Neuerungen stehen in dieser Datei.

### Weiterbau seit 17.12.2026 (Auftrag M0 bis M10)

Reihenfolge der Geltung: Auftrag `experiment/auftraege/M-auftrag.md`, dann diese Datei, dann die `CLAUDE.md`.

- Gearbeitet wird direkt auf `experiment`; jede Etappe endet lauffähig, getestet, committet und gepusht (jeder Push
  wird veröffentlicht). Keine neuen Pull Requests; der Entwurf Nr. 9 bleibt offen. `.github/workflows/pages.yml`
  bleibt unverändert.
- Zusätzlich aufgehoben: „Warte nach jeder Stufe auf meine Freigabe der nächsten“, eigener Branch und Pull Request je
  Stufe, die Liste historischer Angaben vor einer Stufe (die Angaben stehen in den Etappennotizen). Keine Rückfragen:
  Offenes entscheidet der Standardwert des Auftrags (Abschnitt 4) oder die beste eigene Entscheidung, vermerkt unter
  „Entscheidungen“ in der Etappennotiz.
- Festlegungen des Auftraggebers (gehen der `CLAUDE.md` vor): Ausdauerleiste bleibt; Laufen ist Standard; der Stick
  liegt fest unten links; das Gewicht der Ausrüstung wirkt nur beim Schwimmen der Figur zu Fuß; Springen und
  Hochziehen kosten Ausdauer; die Hitze-Regel ist abgeschafft; eine Jahreszeit dauert 8 Spielstunden; tragendes Eis
  bleibt; Aufsitzen im Wasser geht beim Waten und in Furten, nicht im Schwimmbereich; keine Fußspuren auf Straßen.
- Leitsatz: Nichts darf nur Beschäftigung sein. Jede neue Funktion hat einen Zweck im Spiel (in der Etappennotiz in
  einem Satz), dazu sind kleine Überraschungen erwünscht.
- `VERSION` (`src/config.js`) steigt je Etappe (M1 = 0.5.0, M2 = 0.6.0 …); die Diagnoseanzeige zeigt sie mit dem
  Baustand.
- Leitplanken: kein Kampf, kein Töten; nicht gebaut werden Verhaftung und Strafen, Städte, größere Karte, Jagd,
  Überfälle, Aufgebot, Musikausbau, Storyline (Auftrag, Abschnitt 7).
- Externe Dateien: gemeinfrei, CC0, CC BY, freie Software- und Schriftlizenzen; CC BY-SA nur ohne Alternative; keine
  NC- oder ND-Lizenzen, kein Material unklarer Herkunft.

## Modellwechsel: wann Fable gebraucht wird

(Der frühere Hinweis an dieser Stelle auf ein bestimmtes Modell ist seit dem Auftrag „Figurenwerkstatt“ überholt.) Das Modell Fable ist stärker, aber im Kontingent knapp. Arbeite mit voller Kraft und ohne falsche Bescheidenheit. Schätze deine Grenzen nicht nach Gefühl ein, sondern nach den folgenden festen Auslösern. Ein Auslöser genügt.

Auslöser

1. Dieselbe Aufgabe oder derselbe Fehler ist nach drei grundverschiedenen Lösungsversuchen nicht behoben (deckt sich mit Arbeitsweise 8 der CLAUDE.md).
2. Ein behobener Fehler kehrt zweimal zurück, oder jede Behebung bricht etwas anderes.
3. Eine Änderung an einem Kernsystem (Figurbewegung, Pferd, Physik, Darstellung, Spielstandformat) lässt Tests brechen, die du in zwei Versuchen nicht wieder grün bekommst.
4. Bei einer Animation oder Optik zeigen zwei aufeinanderfolgende Bildkontrollen keinen sichtbaren Fortschritt.
5. Die Bildrate liegt nach zwei Optimierungsversuchen weiter unter dem Ziel der Grafikstufe.

Kein Fable-Bedarf

Normale Fehler, die sich in zwei Versuchen beheben lassen, Fleißarbeit, Daten, Texte, Tests, Umbenennungen. Rufe Fable nicht aus Vorsicht.

Vorgehen bei einem Auslöser

1. Höre mit dieser Aufgabe auf. Kein weiterer Versuch.
2. Lass den Zweig lauffähig: Nimm die unfertige Änderung zurück oder sichere sie auf einem eigenen Hilfszweig „fable-bedarf-<Name>“, und pushe.
3. Lege im Hauptverzeichnis die Datei FABLE-BEDARF.md an oder ergänze sie, je Aufgabe ein Eintrag: Aufgabe, Symptom, Versuche mit Ergebnis, Vermutung, betroffene Dateien, Reproduktion, Nummer des Auslösers.
4. Beginne deine nächste Antwort an mich mit „FABLE-BEDARF:“, nenne die Aufgabe in einem Satz, den Grund in einem Satz und den Hinweis, dass ich dafür eine neue Sitzung mit Fable starten soll, die nur diese Datei bearbeitet.
5. Arbeite an unabhängigen Aufgaben weiter. Bleibe nicht stehen.

Ehrlichkeit

Täusche keine Lösung vor. Was du nicht prüfen konntest, nenne im Bericht „ungeprüft“. Behaupte aber auch keine Grenze, die du nicht erreicht hast.

(Das Vorgehen bei einem Auslöser gilt anstelle des Satzes „höre auf und berichte mir“ in Arbeitsweise 8 der
`CLAUDE.md`.)

## Ausgangsstand

Stand von `main` zu Beginn (Commit `927d9ab`), dazu die beiden zu diesem Zeitpunkt noch nicht zusammengeführten
Pull Requests 6 (Korrekturen nach dem vierten Test) und 7 (Stufe 4a: Dorf und Interaktion).
Das ist Commit `4bc5873`. Für Vergleiche von Leistung und Aussehen gilt er als Ausgangsstand, nicht der Branch
`vor-experiment` (`927d9ab`): Dort fehlt das Dorf (`src/dorf/`), an den Dorf-Standorten sähe es sonst wie ein Zuwachs
des Experiments aus.

## Neuerungen und Abweichungen

Der Plan mit dem Stand der Etappen steht in `experiment/PLAN.md`, die Einzelheiten je Etappe unter
`experiment/etappen/`, die Fundstellen externer Quellen in `experiment/notizen/quellen.md`.

- **Grundlage (G1):** Neue Funktionen sind eigenständige Erweiterungen (`src/erweiterungen/`, Beschreibung in
  `experiment/notizen/erweiterungen.md`). Externe Dateien laufen über eine Medien-Verwaltung und haben einen Nachweis
  (`quellen/nachweise/` → `CREDITS.md` und Seite „Über das Spiel“). Es gibt die Grafikstufe „einfach“ für schwache
  Geräte und einen Fotomodus. Abweichung von der `CLAUDE.md`: Konfiguration zusätzlich in Fragmenten unter
  `src/config/`; externe Dateien erlaubt.
- **Klang (E1):** Echte Aufnahmen für Umgebung, Schritte, Pferd, Dorf und Hoftiere, räumlich und nach Wetter,
  Tages- und Jahreszeit; Glocke der Kapelle; Regler „Umgebung“. 108 Tondateien (5 MB) aus freien Quellen, einzeln
  nachgewiesen. Einzelheiten: `experiment/etappen/E1-klang.md`.
- **Gelände und Licht (E2):** Boden mit Fototexturen (Wiese, Waldboden, Weg mit Fahrspuren, Matsch, Fels, Sand,
  Schnee, Hof), im Shader nach Untergrund, Hang und Rauschen gemischt; Nässe, Pfützen, Herbstlaub und Schnee nach
  Wetter und Jahreszeit. Tonwertabstimmung mit Belichtung nach Tageszeit, Himmelslicht in der Farbe des Himmels,
  weichere Schatten, Dunst in der Ferne. 22 Bilddateien (4,1 MB, alle CC0). Auf „einfach“ bleibt der Boden ohne
  Texturen. Die Automatik stuft bei sehr langsamen Geräten sofort ab. Einzelheiten:
  `experiment/etappen/E2-gelaende-licht.md`.
- **Wald und Wiese (E3):** Sieben heimische Baumarten nach Standort (Eiche, Rotbuche, Birke, Erle, Fichte, Kiefer,
  Dorflinde) mit Rinde und Laubkarten in der Nähe und Bildtafeln in der Ferne; Austrieb, Herbstfarben je Art,
  Laubfall, kahles Gezweig und Schnee; Hasel und Holunder, Farn, Buschwindröschen, Wiesenblumen, Pilze nach
  Jahreszeit; Grasfeld in Horsten. 8 Bilddateien (1,8 MB; CC BY 4.0, CC BY 3.0, CC0 und eigene Zeichnungen). Der Wald
  braucht auf den Stufen mit Texturen weniger Dreiecke und Zeichenaufrufe als zuvor; „einfach“ bleibt bei den
  einfachen Formen. Neu ist der Stamm der Linde am Dorfplatz als Hindernis. Einzelheiten:
  `experiment/etappen/E3-wald-wiese.md`.
- **Wasser (E4):** Teich und Bach haben ab „niedrig“ einen eigenen Wasser-Shader: Farbe und Durchsicht nach der
  Wassertiefe, laufende Wellen, Spiegelung der Himmelsfarbe nach dem Blickwinkel (Abendrot auf dem Teich), Glitzern
  von Sonne und Mond, Schaumsaum; der Bach fließt und ist an den Furten schneller. Regen zeichnet Tropfenringe, Wind
  macht die Fläche kabbelig, Eis wächst vom Ufer her zu. Am Ufer stehen Schilf, Rohrkolben und Binsen, auf dem Teich
  liegen im Sommer Seerosen; in der Dämmerung springen Fische (Ringe), an Sommertagen fliegen Libellen. Keine
  fremden Dateien, zwei Zeichenaufrufe mehr; „einfach“ behält die bisherige Fläche. Schwimmen, Waten und Furt sind
  unverändert. Einzelheiten: `experiment/etappen/E4-wasser.md`.
- **Dorf-Optik (E5):** Die Häuser tragen Lehmputz, Bohlen, Bruchstein, Stroh und Schindeln (zwölf selbst gezeichnete
  Oberflächen in einer Feldtextur, das Dorf bleibt ein Netz); Dächer mit Dicke und Überstand, Rauchloch statt
  Schornstein, Schnee auf den Dächern, nasse Wände. Die Kapelle ist eine kleine Saalkirche mit Apsis und
  Glockenträger, die Schmiede hat Esse und Blasebalg. Dazu Flechtzäune, Krautgarten, Bienenkörbe, Heu- und
  Dunghaufen, Backofen, Karren, Ackerstreifen mit Getreide im Jahreslauf, ausgestattete Innenräume und nachts Schein
  aus Türritzen und Rauchlöchern. Keine fremden Dateien. Neu sind einige Hindernisse (Apsis, Gartenzaun, Haufen,
  Karren); die Flur zählt als weiche Erde ohne Gras und Bäume. „einfach“ zeigt die neuen Formen ohne Texturen.
  Einzelheiten: `experiment/etappen/E5-dorf-optik.md`.
- **Aufträge, Ruf und Pfennige (E8):** Die Dorfbewohner haben Namen und geben sieben kleine Aufträge (Holz für die
  Esse, Wasser für den Kessel, der verlorene Beutel mit Fährte, Nachricht für den Hirten an der Furt, Äpfel im
  Herbst, das Pferd tränken, Feuerwache bei Nacht). Vergabe und Abgabe laufen im Gespräch mit zwei bis vier
  Antworten über der Sprechblase. Ein Journal (Menü, Taste J) und eine abschaltbare Anzeige im Spielbild nennen den
  nächsten Schritt. Wer hilft oder etwas schenkt, gewinnt Ruf und Pfennige; wer vor Zeugen etwas aus den Häusern
  nimmt, verliert Ansehen. Beim Schmied und bei Mechthild lässt sich kaufen und verkaufen; Brot und Äpfel lassen die
  Ausdauer eine Weile schneller zurückkehren. Abweichung von der `CLAUDE.md`: Die Stufe 4a sah für die Bewohner weder
  Dialogsystem noch Handel vor. Neu im Gelände: eine feuchte Senke am Weg nach Norden, zwei Apfelbäume am Dorfrand.
  Keine fremden Dateien. Einzelheiten: `experiment/etappen/E8-auftraege.md`.
- **Tiere (E6):** Im Dorf leben Hühner, Schafe, Rinder, Schweine und ein Hofhund mit Tagesrhythmus (abends in den
  Stall), am Waldrand steht Rotwild, das sichert und flieht, auf der Wiese hoppeln Hasen, in der Dämmerung streift
  ein Fuchs, auf dem Teich schwimmen Enten; am Himmel Krähen, ein Bussard, Schwalben im Sommer und Starenschwärme
  im Herbst. Tiere hinterlassen Fährten in Schnee und Matsch, ihre Laute kommen vom Tier selbst. Hund, Schafe und
  Rinder lassen sich streicheln, der Hund nimmt Brot, das Pferd einen Apfel. Rind, Hirsch und Fuchs sind fremde
  Modelle mit Skelett (CC0 bzw. CC BY 4.0, zusammen 1 MB), alle übrigen Tiere eigene einfache Formen; „einfach“
  zeigt nur diese und weniger Tiere. Neu im Gelände: eine Weide mit Zaun am Nordwestrand des Dorfs. Einzelheiten:
  `experiment/etappen/E6-tiere.md`.
- **Figuren (E10):** Spielfigur, Pferd und Dorfbewohner haben eine glatte Gestalt statt der Grundkörper: Kopf mit
  Gesicht, Hals, Hände, Schuhe, runde Gelenke, Haar und Bart mit Volumen, Kleidung mit Saum, Falten, Gürtel und
  Stoffstruktur (Wolle, Leinen, Leder, Kettengeflecht; auf „einfach“ ohne). Der Mantel schwingt im Lauf, im Ritt und
  im Wind. Das Pferd hat Gelenke, Fessel und Huf, Mähne und Schweif aus Langhaar, einen Sattel mit hohen Zwieseln und
  Zaumzeug. Die Dorfbewohner tragen Kotte oder knöchellanges Kleid, Bundhaube, Strohhut, Kapuze oder Kopftuch, der
  Schmied einen Lederschurz; drei Kinder spielen am Tag unter der Linde Fangen (Abweichung von der `CLAUDE.md`: Die
  Stufe 4a kennt acht Bewohner). Bewegung, Gelenke, Maße und Teilenamen sind unverändert; je Gelenk ein Netz, dadurch
  halb so viele Zeichenaufrufe je Figur und Pferd wie zuvor, aber mehr Dreiecke. Keine fremden Dateien. Die
  Datierung der Kopfbedeckungen ist nur teilweise geprüft. Einzelheiten: `experiment/etappen/E10-figuren.md`.
- **Tätigkeiten (E9):** Mit einem Holzscheit lässt sich im Freien ein Lagerfeuer anlegen (Knopf im Inventar; es
  brennt je Scheit drei Spielstunden, wärmt, trocknet, raucht, entzündet die Fackel, daneben kann man rasten;
  höchstens zwei). Ein Pfiff ruft das Pferd (Knopf „Pfiff“, Taste P), am Anbindebalken im Dorf lässt es sich
  anbinden. Mit einer Angel (liegt am Dorfplatz und am Teich) fängt man am Teich und am Bach Fische, die sich an jedem
  Feuer braten lassen; Tageszeit und Regen ändern, was beißt. Am Feuer spielt Berthold Mühle, um einen Pfennig oder
  ohne Einsatz (Brett zum Antippen), und am Portal der Kapelle lässt sich die Glocke läuten. Abweichungen von der
  `CLAUDE.md`: Der Zustand „angebunden“ und das Rufen des Pferds waren dort nur als Schnittstellen vorgesehen;
  Angeln, Brettspiel und eigene Feuer nennt sie nicht. Keine fremden Dateien. Einzelheiten:
  `experiment/etappen/E9-taetigkeiten.md`.
- **Kodex (E7):** Ein freiwilliges Nachschlagewerk (Hauptmenü, Taste K) mit 60 kurzen Einträgen in acht Rubriken
  (Orte, Bauen und Wohnen, Alltag, Kleidung, Pferd und Reiten, Natur und Tiere, Zeit und Wetter, Spielregeln). Die
  Einträge erscheinen durch Entdecken und Erleben: ein Haus betreten, den Brunnen benutzen, einen Krug aufheben, mit
  den Leuten reden, galoppieren, durch die Furt waten, Schnee, Gewitter, die Nacht mit der Fackel, Rotwild am
  Waldrand. Eine kurze Meldung nennt den neuen Eintrag (abschaltbar, antippbar); verborgene Einträge zeigt die Seite
  nur als Zahl, Neues ist markiert, alles steht im Spielstand. Jeder Eintrag trägt einen Quellenstatus und, wo das
  Spiel abweicht, den Vermerk „Abweichung vom Realismus“. Nichts wird abgefragt. Kein Eintrag gilt als „gesichert“:
  Die Fundstellen ließen sich in dieser Sitzung nicht öffnen (Netzfreigabe), sie stehen zum Nachprüfen in
  `experiment/notizen/kodex-quellen.md`. Keine fremden Dateien, keine Kosten für die Grafik. Einzelheiten:
  `experiment/etappen/E7-kodex.md`.
- **Oberfläche und Musik (E11):** Menüs, Startbildschirm, Kodex, Journal, Inventar und Baukasten sehen aus wie ein
  Pergamentblatt (Tinte, rote Überschriften, schlichte Linienrahmen), mit den freien Schriften Vollkorn und Uncial
  Antiqua als Dateien im Projekt. Die Knöpfe im Spielbild tragen gezeichnete Symbole, leuchten bei der Berührung auf
  und liegen, wo sie lagen; Uhr, Wetter und Ausdauer sind kleiner, und die neue Einstellung „Anzeigen ausblenden,
  wenn nichts zu tun ist“ lässt sie verschwinden, solange es keinen Anlass gibt. Musik gibt es nur, wo sie sich
  belegen ließ: Am Abend nach dem Läuten singt eine Männerstimme in der Kapelle das „Salve Regina“ (Tonfolge aus
  einer CC0-Quelle, die Stimme erzeugt das Spiel selbst; Regler und Ausschalter „Musik“). Weggelassen sind Musik auf
  dem Startbildschirm und ein Spielmann: Eine weltliche Melodie der Zeit mit klarer Lizenz war nicht erreichbar.
  Ungeprüft bleibt das Alter der Melodie in dieser Fassung. Einzelheiten: `experiment/etappen/E11-oberflaeche-musik.md`.
- **Himmel und Wetter (E12):** Kleine Einzelheiten, die Tageszeit, Wetter und Jahreszeit erlebbar machen: Talnebel am
  kühlen Morgen, der in den Senken liegt und sich mit der Sonne auflöst; Überstrahlen der Sonne, Abendrot auf den
  Wolken, Mondhof nach der Phase, Regenbogen nach dem Schauer bei tiefer Sonne; der Blitz erhellt die Landschaft.
  Dazu Schwebeteilchen in einem einzigen Zeichenaufruf: Aufschlagspritzer des Regens, Atemwolken von Figur und Pferd
  bei Kälte, fallendes Laub im Herbst, Glühwürmchen in warmen Frühsommernächten am Waldrand, Mücken und Blütenstaub
  über Sommerwiesen, Staub auf trockenen Wegen; Böen laufen durchs Gras. Jede Einzelheit ist je Grafikstufe an oder
  aus, auf „einfach“ bleibt nur der Mond mit Phasen; die Nacht bleibt dunkel. Keine fremden Dateien. Nicht gebaut:
  tropfende Dachkanten, Pfützenringe an Land. Einzelheiten: `experiment/etappen/E12-himmel-wetter.md`.
- **Nachbesserung nach der Gegenprüfung (Z, Leistung und Inhalt):** Die Automatik der Grafik beginnt auf der zuletzt
  erreichten Stufe (Touch-Geräte beim ersten Start auf „niedrig“) und misst nicht während eines Stufenwechsels oder
  des Nachladens; beim Abstufen wird die Schattenkarte freigegeben; Bewohner und Kinder werfen nur im Umkreis von
  15 m Schatten. Kodex und Texte: Abendgesang, Eis, Knappe
  und Wald mit vermerkter Abweichung, Aufträge und Sätze passend zu jeder Jahreszeit, Apfelbäume als eigene Baumart.
  Offenes: `experiment/etappen/Z-abschluss.md`.

## Stand nach den Etappen G0 bis E12 und Z (vor dem Weiterbau)

Alle Etappen (G0, G1, E1 bis E12) sind umgesetzt; der Abschluss (Z) war gekürzt. Seit dem 17.12.2026 geht der
Weiterbau mit den Etappen M0 bis M10 weiter (siehe unten). Über den einen Gesang aus der Kapelle (E11) hinaus gibt es keine
Musik. Letzter vollständiger Testlauf: alle 21 Läufe bestanden (Nachweisprüfung und 20 Testdateien, Commit
`3052d52`); danach wurden nur noch Unterlagen geändert.

### Abweichungen von der `CLAUDE.md`

- Fremde Dateien (Ton, Texturen, Modelle, Schriften, eine Melodie) statt rein prozeduraler Erzeugung; eigene
  Schriften statt Systemschriften. Konfiguration zusätzlich in Fragmenten unter `src/config/`.
- Zusatzfunktionen ohne Freigabe je Stufe, aus späteren Stufen vorgezogen oder dort nicht vorgesehen: Gespräche mit
  Antwortauswahl, Aufträge, Journal, Ruf, Pfennige und Handel (Stufe 4a kannte kein Dialogsystem und keinen Handel),
  Kodex, Tiere, Lagerfeuer, Angeln, Mühlespiel, Kinder im Dorf, neue Hindernisse und Geländeänderungen (Weide mit
  Zaun, feuchte Senke am Weg nach Norden, Ackerflur südlich des Dorfs).
- Der Ausgangsstand enthält die Pull Requests 6 und 7, die beim Start noch nicht in `main` lagen. Der Stand vor dem
  Experiment ist als Branch `vor-experiment` gesichert, nicht als Tag (das Anlegen von Tags war nicht möglich).
- Vorhandene Prüfungen wurden angepasst, wo sie an der Rechengeschwindigkeit oder an Einzelheiten hingen, die sich
  bewusst geändert haben (Wartefristen, Tonmessung, Steigbügel, Zahl der Ziele im Dorf, einzelne Texte).
- Historisches: Kein Eintrag des Kodex ist „gesichert“ (40 ungeprüft), weil sich die Fundstellen nicht öffnen
  ließen; ungeprüfte Angaben sind in den Etappennotizen und im Kodex als solche gekennzeichnet. Bewusste Abweichungen
  vom Realismus stehen im Kodex (Steinhaus im Weiler, Lohnarbeit des Knappen, Abendgesang, Läutezeiten, Eis,
  Baummischung, geraffte Jahreszeiten).
- Die Leistung auf dem iPad ist nicht gemessen; ElevenLabs und Higgsfield wurden nicht benutzt.

### Leistung (Zähler aus dem Testbrowser, kein Nachweis für das iPad)

- „einfach“: keine Texturen, keine Schatten, weniger Zeichenaufrufe als der Ausgangsstand auf „niedrig“.
- Außerhalb des Dorfs brauchen alle Stufen weniger Zeichenaufrufe und Dreiecke als vorher (ferne Bäume als
  Bildtafeln); im Dorf mehr, vor allem im Schattendurchgang.
- Texturspeicher: 0 MB („einfach“), rund 22 MB („niedrig“), 95 MB („mittel“), 130 MB („hoch“); vorher 0, 8 und 32 MB.
- Ladeumfang: 4,9 MB („einfach“, nur Ton) bis 10,2 MB („hoch“); vorher nichts. JavaScript 1,39 MB (im Ausgangsstand 0,94 MB).
- Das erste Bild erscheint im Testbrowser etwa doppelt so spät wie im Ausgangsstand.

### Offene Mängel

Die vollständige Liste steht in `experiment/etappen/Z-abschluss.md`. Die wichtigsten:

- iPad (ungeprüft auf dem Gerät): Nach einem verlorenen Grafikkontext fehlen die fernen Bäume; ein unterbrochener Ton
  wird nicht wieder gestartet; die Fassung vom Home-Bildschirm hat einen eigenen Speicher.
- Bedienung: Der Menü-Knopf reagiert nicht, solange ein Finger den Stick hält; Meldungen liegen hinter hohen
  Menüseiten; beim Mühlespiel öffnet sich das Menü hinter dem Brett; „Über das Spiel“ hat den „Zurück“-Knopf nur am
  Seitenende.
- Bild: Der Wechsel von der Bildtafel zum ausgearbeiteten Baum ist sichtbar; die Uferlinie ist eckig; Röcke und
  Mantel sind starr; Schaf, Schwein und Hund sind einfache Formen; der Rand der Äcker ist gezackt.
- Spiel: Tiere lassen sich durchschreiten; das Pferd kommt auf den Pfiff nur auf geradem, freiem Weg; in den Häusern
  steht nie ein Bewohner.

### Ideen für später

- Quellenprüfung des Kodex nach Freigabe der Fundstellen; eine weltliche Melodie der Zeit aus belegter Quelle.
- Gelände in Kacheln, Fernstufe für das Pferd, Überblendung zwischen Bildtafel und Baum.
- Bewohner mit Tagesablauf in den Häusern, Stimmen für Kinder und Wild, Wege der Tiere um Hindernisse.
- Wiederherstellen nach verlorenem Grafikkontext, Ton nach Unterbrechung, Hinweis zum Speicher des Home-Bildschirms.

## Weiterbau (Etappen M0 bis M10)

- **Vorbereitung (M0):** Ausgangsstand Commit `14e147a`: `npm test` mit allen 21 Läufen bestanden (833 Einzelprüfungen,
  41 Minuten). Auftrag unter `experiment/auftraege/M-auftrag.md` abgelegt, Abschnitt „Modellwechsel“ übernommen, Plan
  um M0 bis M10 ergänzt. Einzelheiten: `experiment/etappen/M0-vorbereitung.md`.
- **Bedienung und Steuerung (M1, Version 0.5.0):** Tasche (Knopf oben rechts, Taste T) mit allen Gegenständen,
  Pfennigen und Ausrüstung; Gegenstände in die rechte Hand nehmen (die Fackel steckt jetzt links), daraus essen, trinken,
  Feuer anlegen; Becher in der Grundausstattung. Aktionsknopf mit Symbol je Lage und Auswahlleiste für weitere Aktionen
  (Tasten 1 bis 3), Aktionsregister mit „Hand schütteln“ und „Umarmen“ als Bewegung beider Figuren. Zoom mit zwei Fingern
  und Mausrad bis zum Fernblick aus Augenhöhe. Figurbezogene Steuerung als Einstellung (zu Fuß und zu Pferd);
  „Kamera folgt der Blickrichtung“ ohne Rückkopplung. Testhilfe „Zeit, Wetter und Ruf“ im Hauptmenü. Erklärung beim
  ersten Öffnen des Kodex. Bedienungsbefunde der Gegenprüfung behoben (Berührung statt Klick, Meldungen über Tafeln,
  „Über das Spiel“, Mühle, Startbildschirm, Fotomodus, 44 Bildpunkte, Anbindebalken, nichts durch Hauswände anwählbar).
  Abweichungen von der `CLAUDE.md`: Die Testhilfen der Einstellungen stehen jetzt in einem eigenen Menü; „Zur nächsten
  Jahreszeit“ springt ohne Zeitraffer. Keine fremden Dateien. Einzelheiten: `experiment/etappen/M1-bedienung.md`.
- **Robustheit auf dem iPad (M2, Version 0.6.0, auf dem iPad ungeprüft):** Verlorener Grafikkontext: Das Spiel ruht und
  sichert sich, nach der Rückkehr werden die fernen Bäume neu gezeichnet; kehrt die Grafik nicht zurück, erscheint
  „Grafik angehalten“ mit „Neu laden“. Ton startet nach „suspended“ und „interrupted“ bei der Rückkehr und der nächsten
  Berührung neu; Wiedergabe-Sitzung „playback“, damit er auch bei stumm geschaltetem iPad spielt (sonst ein Hinweis).
  Tipp zum eigenen Speicher des Home-Bildschirms. Automatik: Berührungsgeräte beginnen auf „mittel“, ein einzelner
  Ruckler stuft nicht mehr ab, gedrosselte 30 Bilder (Stromsparmodus) ändern nichts, „niedrig“ zeichnet auf
  Retina-Bildschirmen feiner (keine echte Kantenglättung, siehe Notiz). Safe-Area für Sprechblase und Auswahlfeld,
  Menübreiten ohne `:has()`, Pergament aus gezeichneten Kacheln statt SVG-Filter. Ladeanzeige ab dem ersten Augenblick,
  Fortschritt des Aufbaus in Abschnitten, Startknöpfe erst nach dem ersten Bild, Gelände schneller aufgebaut,
  Startzeiten im Fehlerbericht; `Math.hypot` ersetzt. Speicherabfall gemessen: etwa 0,5 KB je Bild (unerheblich).
  Abweichungen von der `CLAUDE.md`: keine. Keine fremden Dateien. Einzelheiten: `experiment/etappen/M2-robustheit.md`.
- **Fehler an Figur, Pferd, Tieren und Kindern (M3, Version 0.7.0):** Rock und Mantel verformen sich im Shader mit den
  Beinen, der Mantel schwingt im Schritttakt und bedeckt die Schultern. Greifsystem mit drei Handformen (offen, Faust,
  hohl) und Haltepunkt je Gegenstand (Krug am Henkel, Fackel in der Faust, Eimer am Bügel, Zügel in den Fäusten).
  Ausstieg aus dem Wasser mit gehenden Beinen. Doppeltreppe auch für das Pferd (steile Seite mit Stufen zu 0,288 m).
  Aufsitzen überall, wo das Pferd stehen kann. Neu: Pferd am Zügel führen (Kopf zuerst, dann der Körper; auch am Hang)
  und Ansprechen vom Pferd aus. Ausdauer erholt sich im Sitzen. Bewohner und Kinder hinterlassen Spuren (eigener
  Speicher). Kinder mit Kollision, Gespräch und eigenen Eigenarten. Figur und Tiere schieben sich, Rinder stecken den
  Kopf nicht mehr durch den Zaun. Pfennig-Schleife „Holz für die Esse“ behoben. Eigene Laubfelder für Birke, Linde und
  Erle. Sprinthaltung vorgebeugter. Abweichungen von der `CLAUDE.md`: keine (die Stufengrenzen des Pferdes bleiben; die
  Treppe wurde angepasst). Keine fremden Dateien (die drei Laubfelder sind gezeichnet). Einzelheiten:
  `experiment/etappen/M3-fehler.md`.
- **Licht, Wasser und weiche Übergänge (M4, Version 0.8.0):** Feuerlichter blenden weich ein und aus (beim Wechsel zu
  einem anderen Feuer und mit dem Abstand), Reichweite 22 m, Hauswände im Feuerschein; Herdfeuer leuchten nur im eigenen
  Haus (kein Licht durch Wände). Lichthof um jede Flamme, aus der Ferne ein heller Punkt. Bachbett aus Kies und Geröll,
  Wege enden am Wasser, Bachwasser im Flachen klarer, Furten weiter begehbar. Bäume gehen über einen breiten Abstand in
  die Bildtafeln über (festes Bildpunktmuster statt Umschalten), deutlich später als bisher; Tafeln in der Helligkeit an
  die nahen Bäume angeglichen. Gras, Kraut und Büsche werden zur Ferne allmählich lichter (eigene Grenze je Pflanze),
  größeres Grasfeld. Uferlinie rund (Tiefe zwischen den Rasterpunkten gekrümmt ergänzt), Ackerränder glatt mit offener
  Erde am Rand. Abweichungen von der `CLAUDE.md`: keine (Zahl der Feuerlichter je Stufe unverändert). Keine fremden
  Dateien. Einzelheiten: `experiment/etappen/M4-licht-wasser-uebergaenge.md`.
- **Tätigkeiten mit Sinn (M5, Version 0.9.0):** Lagerfeuer in mehreren Handgriffen (Platz räumen, Steinkranz, Reisig,
  Scheite, Funken schlagen mit Fehlversuchen, Anblasen), etwa 20 bis 30 s; um jedes Feuer im Freien schmilzt der Schnee
  in gut eineinhalb Minuten bis 9 m zurück und kehrt nach dem Erlöschen langsam zurück (dort Matsch statt Schnee).
  Trinken an jedem Ufer: knien, mit Becher oder hohlen Händen schöpfen, trinken. Das Pferd geht 20 bis 30 s nach dem
  Absteigen ans Wasser und taucht das Maul zwei- bis fünfmal ein. Brunnen mit Kurbel: Die Figur dreht sie, zieht den
  Eimer heran, trinkt mit dem Becher oder aus dem Eimer und hängt ihn zurück. Drei Wachhunde vor den begehbaren Häusern:
  Sie bellen und stellen sich vor die Tür (kein Beißen); beruhigt (Hand hinhalten, streicheln, füttern) lassen sie jeden
  vorbei, der im Dorf nicht verrufen ist. Abweichungen von der `CLAUDE.md`: keine. Keine fremden Dateien. Einzelheiten:
  `experiment/etappen/M5-taetigkeiten-mit-sinn.md`.
- **Häuser, Dorf und Gasthof (M6, Version 0.10.0):** Alle zehn Gebäude sind begehbar und nach Beruf eingerichtet
  (Weberhaus mit Gewichtswebstuhl, Böttcher, Haus der Alten, Scheune mit Garben und Tenne, Stall mit Krippe, Koben und
  Hühnerstange; nachts liegen die Tiere sichtbar im Stall; die offene Schmiede ist überdacht). Aus der Kapelle wird eine
  romanische Chorturmkirche (Saal, 16 m hoher Turm mit Glockenstube, Apsis, Rundbogenfenster, innen gekalkt und bemalt,
  Mauerbank statt Gestühl, Taufstein, Triumphkreuz, Altar; Glockenseil im Chor). Die Flur hat einen Flechtzaun mit vier
  Toren; die Äcker zeigen Keimlinge, hohes Grün, reifes Korn, die Ernte mit Garbenhocken und kahlen Winter. Der Gasthof
  ist das Gasthaus der Gasthaus-Sitzung (Nebenzweig `gasthaus`, Stand G3), eingebaut nach deren Anleitung am Westrand mit
  Weg von der Dorfstraße; dazu Feiern an jedem zweiten Abend und zum Erntefest mit „Eine Runde ausgeben“ (Pfennige gegen
  Ruf). Läden und Türen teilen sich Netze, Innenräume sind nur bei offener Tür sichtbar. Abweichungen von der
  `CLAUDE.md`: keine. Keine fremden Dateien. Einzelheiten: `experiment/etappen/M6-haeuser-dorf-gasthof.md`.
- **Geld und Ruf (M7, Version 0.11.0):** Preise stehen in `src/daten/preise.js`; der Schmied verkauft eine Axt, nimmt
  Silber; ein Silberring im Räuberlager lässt sich verkaufen; die Tasche zeigt einen Geldbeutel mit silbernem Pfennig.
  Der Ruf läuft von −10 bis +10 (Start 0) mit acht Stufen in der Konfiguration; alte Spielstände werden umgerechnet.
  Folgen: Hinweise und Rabatt ab „geachtet“; Aufschlag und keine Aufträge bei „zwielichtig“; verriegelte Häuser,
  Hunde vor den Türen und kein Handel bei „verrufen“; bei „verhasst“ weisen Leute die Figur aus dem Dorf, und die
  Hunde werden auf sie gehetzt. Zwei Räuberlager
  (Westwald, Südfurt) mit Zelten, Flechthütte, Lagerfeuer und je drei Räubern (Zulauf bis fünf): Wegzoll für
  Unbekannte, Verfolgen ab „geachtet“ (zahlen oder weglaufen; wer eingeholt wird, zahlt), Aufträge, Hehler und
  Geschenke für die Räuberseite. Ein Wachposten an der Ostfurt mit zwei Wächtern: misstrauisch bei 0, abweisend bei
  „verrufen“, verbündet ab +8. Kein Kampf, keine Verhaftung. Abweichungen von der `CLAUDE.md`: keine. Keine fremden
  Dateien. Einzelheiten: `experiment/etappen/M7-geld-und-ruf.md`.
- **Alltag, Minispiele und Überraschungen (M8, Version 0.12.0):** Jeder der acht Bewohner hat einen eigenen Tagesplan
  (Herd, Feld oder Garten, Backofen, Webstuhl, Schmiede, im Winter Holz und Dreschen, Essen am Tisch, abends am Feuer,
  nachts im Bett); die bisherigen Wege bleiben Teil der Pläne. Ein Wegenetz führt durch alle Haustüren, die Bewohner
  öffnen und schließen sie. Wer jemanden sucht, erfährt von den Nachbarn, wo er ist; Schlafende sind am Morgen wieder
  da. Die Dorffeuer brennen nur abends, nachts und im Winter. Konrad führt Schafe und Rinder durch ein neues Gatter
  morgens auf die Weide und abends in den Stall. Nach dem Läuten kommen die Leute zur Andacht in die Kirche. Drei
  Kinderspiele (Wettlauf, Verstecken mit Geheimnis, Apfel) mit Dank der Eltern. Minispiel Bogenschießen am Übungsplatz
  (1 Pfennig, Preise bis 5 Pfennige und Ruf). Überraschungen: Storchenpaar auf der Scheune, Dorfkatze, Blasebalg in der
  Schmiede, Pfennig unter dem Stein. Kein Würfelspiel. Abweichungen von der `CLAUDE.md`: keine (Berthold sitzt nicht
  mehr den ganzen Tag am Feuer, wie im Auftrag verlangt; Mühle mit ihm nur noch abends). Keine fremden Dateien.
  Einzelheiten: `experiment/etappen/M8-alltag-minispiele.md`.
- **Dichter Wald (M9, Version 0.13.0):** Sechs Dickichte aus Hasel, Schlehe, Holunder und Brombeere tief im Wald
  sperren Figur und Pferd; ohne Axt erscheint ein Hinweis. Mit der Axt (Ausrüstung oder gekauft) lässt sich Strauch für
  Strauch ein Gang freihacken: vier Hiebe, jeder kostet Ausdauer, jeder Strauch bringt ein Holzscheit. Nach einem
  Spieljahr (32 Spielstunden) ist ein Strauch wieder dicht. Rotwild und neu Rehe fliehen ins nächste Dickicht, stehen
  dort in der Deckung, brechen aus, wenn die Figur zu nah kommt, und kehren danach ins Revier zurück. Behoben: Die
  gekaufte Axt fehlte in der Tasche. Keine Jagd. Abweichungen von der `CLAUDE.md`: keine. Keine fremden Dateien (das
  vorhandene Strauchbild wird mitbenutzt). Einzelheiten: `experiment/etappen/M9-dichter-wald.md`.
- **Abschluss (M10, Version 0.14.0):** Kodex um „Die Axt“ ergänzt (81 Einträge). Die Fundstellen der ungeprüften
  Einträge ließen sich nicht öffnen (alle Rechner außerhalb der Netzfreigabe); Einträge ohne gelesene Fundstelle
  tragen deshalb „ungeprüft“ (50), die Rechner zur Freigabe stehen in der Notiz. Nachweise unverändert und stimmig (86
  Einträge, 155 Dateien; CC BY-SA 3.0 nur bei 38 Tondateien aus 0 A.D.). Unterlagen auf dem Endstand, Schlussbericht
  `experiment/SCHLUSSBERICHT-M.md`. Vollständiger Testlauf: alle 30 Läufe bestanden, 1069 von 1069 Prüfungen. Kein
  Fable-Bedarf. Abweichungen von der `CLAUDE.md`: keine neuen. Einzelheiten: `experiment/etappen/M10-abschluss.md`.
- **Figur (F, Version 0.15.0, Auftrag F außer der Reihe):** Kräftigerer Körperbau mit Gelenkformen; Gesicht mit
  Augen, Lidern, Nase, Lippen und Ohren, Haar aus Büscheln, sechs Feinregler im Baukasten (Spielstand Version 6);
  Hände mit Fingern, die sich um den gehaltenen Gegenstand schließen, Zügelgriff beim Reiten. Ein neues Spiel beginnt
  in der Standardausstattung (Kettenhemd mit Kapuze im Nacken, weißer Waffenrock mit schwarzem Kreuz, weißer Mantel
  mit kleinem Kreuz auf der linken Brust); geladene Stände behalten ihre Ausstattung. Becken und Schultern drehen im
  Gang gegenläufig, Atmen und Blinzeln. Mantel und Rocksaum bewegen sich als Stoff (Verlet-Gitter mit Wind, Böen,
  Kollision mit Körper und Pferd; „einfach“ ohne). Abweichungen von der `CLAUDE.md`: die Standardausstattung im
  Kreuzritter-Look (Spielzugeständnis, im Kodex vermerkt), seit 0.15.1 mit Schwert statt Übungswaffe (die `CLAUDE.md`
  sieht das Schwert erst zur Schwertleite vor). Beides ist ein Teststart, solange es keine Geschichte gibt: Mit dem
  Prolog beginnt die Figur wieder als Knappe (Festlegung vom 18.12.2026). Fable-Bedarf: Der Waffenrock deckt beim Laufen vorn Kotte und
  Oberschenkel nicht ganz (`FABLE-BEDARF.md`). Vollständiger Testlauf: 30 von 31 Läufen, 1114 von 1115 Prüfungen; rot
  ist eine zeitabhängige Prüfung in `stufe3b` (Kehrtwende in 3 s Echtzeit bei 2 Bildern je Sekunde im Testbrowser,
  näher in der Notiz). Einzelheiten: `experiment/etappen/F-figur.md`.
- **Korrekturen aus dem Spieltest (Mega-Auftrag, Teil R, Version 0.16.0):** Kamera folgt standardmäßig der Blickrichtung,
  neue Rückschwenk-Regel, Regler „Kamera-Dämpfung“, schnellerer und weiterer Zoom (R1). Mantel, Waffenrock und
  Schulterkappen halten 1 cm Abstand zu allem darunter, Waffenrock mit Schlitzen, Löffel in der Faust (R2).
  Kopffreiheit in allen begehbaren Gebäuden, Kollision mit Pferd, Tieren und Personen (R3). Der Kopf der Figur nickt
  im Schritt und dreht in Kurven voraus; die Bewohner gehen und arbeiten mit Ellbogen, Knien und Rumpf (R4). Brunnen
  als mehrteiliger Ablauf mit beiden Händen, Einstecken und Ablegen (R5). Pferd führen neben dem Kopf, lenken,
  rückwärts richten (R6). Kiesbett und Schlamm, Steine mit Schaum, Wiesen, die zur Ferne weich lichter werden,
  geschwungene Dorfwege mit Aufweitungen, die senkrechte Linie der Fotos behoben (R7). Alle Bewohner entstehen aus dem
  Figurbau der Spielfigur (Finger, Gesicht mit Lidschlag, Haar, Stoff, Tücher und Zöpfe), mit Mund nach Silben,
  Brauen, Lächeln, Nicken und Gesten, in drei Stufen nach Entfernung mit Überblendung (R8). Leistung nach 0.8: Die
  Stufe „niedrig“ zeichnet etwas gröber (0,9 bzw. 1,15 auf Retina), damit sie im Dorf ihre Bildrate hält; „mittel“ und
  „hoch“ sind an der Dorfmitte im Testbrowser um etwa ein Fünftel langsamer als vorher (breitere Dorfwege), offen.
  Abweichungen von der `CLAUDE.md`: keine neuen. Einzelheiten: `experiment/etappen/MEGA-stand.md`.
- **Umwelt, Kirchen, Getreide, Choräle (Mega-Auftrag, Teil N, Version 0.17.0):** Herbstlaub aus einem Laubmodell je
  Baum: Krone, fallende Blätter und Laubschicht in den Farben der Art, kahl zum Ende des Herbsts, Knospen im Frühjahr,
  Rascheln (N1). Regen macht den Boden nach Untergrund und Mulde nass; Pfützen wachsen mit der Regendauer, an Traufen
  und Türen zuerst; Matsch mit eigener Farbe, Spuren und Geräuschen (N2). Die Dorfkirche hat einen ausgemalten
  Innenraum mit Chorschranke, Altarvorsatz, Kerzen und Weihrauch; der Pfarrer (aus dem Figurbau, mit Tonsur) wohnt im
  Pfarrhaus, hält jeden Morgen die Messe in Gewändern nach dem Kirchenjahr, sonntags und an Festen mit der Gemeinde,
  spricht Segen und Rat und vergibt zwei Aufträge (N3). Getreide steht als geschlossener Bestand; wer hindurchgeht oder
  reitet, tritt eine Schneise, die bis zur Ernte bleibt (Spielstand Version 7) (N4). Choräle: 18 gregorianische Gesänge
  mit freier Lizenz; die Stimme singt die lateinischen Silben als Vokale mit angedeuteten Konsonanten, zur Sonntagsmesse
  nach dem Kirchenjahr, nach der Messe und abends; ein Chor für die Stadtkirche ist vorbereitet; der Pfarrer singt mit
  Mund und Kopf (N5). Leistung nach 0.8: kein Messort mehr als 15 % langsamer (Wald −10 bis −13 %). Abweichung von der
  `CLAUDE.md`: Das Kirchenjahr ist vorläufig vereinfacht (Ostern fest am 9. April des gerafften Jahres, jeder siebte
  Spieltag ein Sonntag) statt nach dem Spieljahr berechnet, bis über den Kalender entschieden ist. Einzelheiten:
  `experiment/etappen/MEGA-stand.md`.

## Stand nach den Etappen M0 bis M10

Alle Etappen M0 bis M10 sind umgesetzt. Letzter vollständiger Testlauf: alle 30 Läufe bestanden, 1069 von 1069
Prüfungen. Nicht gebaut ist nur das zweite Minispiel (Würfeln, freigestellt). Der Zweig
`experiment` ist die Hauptlinie; `main`, `vor-experiment` und der Entwurf Nr. 9 sind unverändert.

### Abweichungen von der `CLAUDE.md` (zusätzlich zu den oben genannten)

- Die Testhilfen der Einstellungen stehen in einem eigenen Menü „Zeit, Wetter und Ruf“; „Zur nächsten Jahreszeit“
  springt ohne Zeitraffer (M1).
- Weitere Zusatzfunktionen aus dem Auftrag M (vorgezogen aus späteren Stufen der `CLAUDE.md`): Geld und Ruf mit
  Räuberlagern und Wachposten, Tagesabläufe der Bewohner, Minispiel Bogenschießen, Dickichte mit Axt. Kein Kampf, kein
  Töten, keine Jagd.
- Die älteren Tests laufen mit abgeschaltetem Tagesplan (Testschalter), weil sie feste Plätze der Bewohner
  voraussetzen; nur `x-alltag` prüft den Plan.

### Offene Mängel

- **iPad** (auf dem Gerät nichts geprüft): Bildrate im Dorf mit acht gehenden Bewohnern, im Gastraum, an den
  Räuberlagern und vor den Dickichten (Bildkarten mit Alpha-Test, rund 750 Sperren); Mehrfachberührung in Safari;
  Wiederherstellen der Grafik nach App-Wechsel; Ton nach Anruf oder Sperre; Startzeit; Automatik der Grafikstufe;
  Rechenzeit der Stoffsimulation und Aussehen von Fingern und Ringgeflecht (Etappe F).
- **Leistung** (aus Z, offen): Gelände als ein Netz (259 200 Dreiecke); Pferd mit 29 Zeichenaufrufen in jeder
  Entfernung; kein Leistungsvergleich an den Dorf-Standorten; Puffer und Shader-Programme bleiben nach dem Abstufen
  angelegt; Uniform-Zwischenspeicher von three.js.
- **Bild**: Schaf, Schwein und Hund sind einfache Formen (Grafikrunde, laut Auftrag später); Mantel und Rock stoßen
  nicht an Bänke, Betten und Wände, im Sitzen liegt der Rock unter den Oberschenkeln; beim Laufen schaut vorn am
  Waffenrock die Kotte durch (Fable-Bedarf, Etappe F); das Pferd bewegt beim Zurücktreten die Beine wie
  vorwärts; Feuerlichter werfen keine Schatten (kein Herdlicht nach draußen); Kies nur im Gewässergrund; die
  Schneeschmelze wirkt nicht auf Dächer und Bäume; im Brunnenschacht ist kein Wasser; Rinder liegen im Stall nicht;
  die Apsis ist nicht betretbar; die Sträucher der Dickichte wirken von oben dünn; Rehe tragen kein Geweih.
- **Spiel**: Tiere und Räuber finden um große Hindernisse keinen Weg; die Räuber bleiben bei ihren Lagern, ihr Zustand
  wird nicht gespeichert; Bewohner klettern keine Leitern (ins Bett im Obergeschoss werden sie versetzt), bleiben sie
  hängen, werden sie ungesehen versetzt, ihr Zustand wird nicht gespeichert; Kinder haben keinen Tagesplan; Hunde
  folgen nicht ins Haus, und was die Figur vor ihren Augen aus dem Haus trägt, hat keine Folge; Feiern bekommen keine
  zusätzlichen Gäste; der Zaun der Flur sperrt in Stücken von etwa 6 m; ob Konrad die Herde auch führt, während die
  Figur weit weg ist, ist ungeprüft; keine Jagd, Verhaftung, Strafen, kein Aufgebot (laut Auftrag später).
- **Quellen**: 50 von 81 Kodex-Einträgen sind „ungeprüft“, weil sich keine Fundstelle öffnen ließ; nach Freigabe der
  Rechner (Liste in `experiment/etappen/M10-abschluss.md`) lässt sich der Status anheben.

### Ideen für später

- Würfelspiel im Gasthaus (Quelle prüfen), Tagesplan für die Kinder, Bewohner auf Leitern und Treppen.
- Jagd auf das Wild in den Dickichten (laut Auftrag später), Spuren des Wilds ins Dickicht als Fährte.
- Leistung auf dem iPad messen, danach Gelände in Kacheln und eine Fernstufe für das Pferd.
