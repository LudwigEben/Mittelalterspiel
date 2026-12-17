WEITERBAU DES EXPERIMENTS: GROSSER AUFTRAG (Opus 5.5, maximale Stufe, Stand 17.12.2026)

Dieser Auftrag ist lang. Lies ihn vollständig, bevor du etwas änderst. Danach beginne ohne Rückfrage mit Etappe M0.


1. WORUM ES GEHT

Das Spiel: ein privates 3D-Browserspiel (Stauferzeit, Heiliges Römisches Reich, etwa 1150 bis 1250), nur für mich, gespielt auf dem iPad. Es ist ein Unterhaltungs- und Abenteuerspiel, kein Lernspiel. Nur männliche Spielfigur, Start als Knappe, der Prolog endet mit der Schwertleite. Die historische Strenge bleibt: keine Magie, keine Anachronismen, kein Fantasy-Stil. Geraten Spielspaß und Realismus in Konflikt, gewinnt der Spielspaß; die Abweichung wird dann im Kodex vermerkt.

Der Zweig experiment ist ab jetzt die Hauptlinie des Spiels. Er wird nicht nach main zusammengeführt. main und der Zweig vor-experiment bleiben unberührt. Die Sätze in EXPERIMENT.md und experiment/PLAN.md, das Experiment sei beendet, gelten nicht mehr (siehe M0).

Der Auftrag fasst zusammen: meine Rückmeldungen aus dem Test der Experiment-Fassung, die offenen Befunde aus experiment/etappen/Z-abschluss.md und meine Wünsche für Welt, Geld und Ruf.

Leitsatz: Nichts darf nur Beschäftigung sein. Jede Tätigkeit, jede Aufgabe und jeder Gegenstand braucht einen erkennbaren Sinn und Nutzen im Spiel (Beispiel: Holz aufheben, um in der Wildnis ein Feuer zu machen). Halte den Zweck jeder neuen Funktion in der Etappennotiz in einem Satz fest. Zusätzlich zum Sinn sind kleine Überraschungen und lustige Einzelheiten erwünscht.


2. AUSGANGSLAGE

Lies vor der ersten Änderung, in dieser Reihenfolge: EXPERIMENT.md, experiment/PLAN.md, experiment/etappen/Z-abschluss.md (offene Befunde), experiment/notizen/erweiterungen.md, CLAUDE.md, CREDITS.md. Wo sich CLAUDE.md und EXPERIMENT.md widersprechen, gilt EXPERIMENT.md, dann dieser Auftrag.

Stand: Alle Etappen G0 bis E12 sind fertig, 21 Testläufe bestanden (Commit 3052d52, danach nur Unterlagen). Es gibt: Erweiterungs-Schnittstelle (src/erweiterungen/), Ereignisbus, Konfigurationsfragmente (src/config/), Medien-Verwaltung (public/medien/), Nachweise (quellen/nachweise/*.json, CREDITS.md, Seite „Über das Spiel“), Grafikstufen („einfach“, „niedrig“, „mittel“, „hoch“, Automatik), Fotomodus, Kodex mit 60 Einträgen, sieben Aufträge mit einfachem Ruf und Pfennigen (src/erweiterungen/auftraege.js, src/daten/auftraege.js, src/config/auftraege.js), Tiere, Lagerfeuer, Angeln, Mühlespiel, einen Gesang aus der Kapelle. Das Interaktionssystem (src/dorf/interaktion.js) zeigt in der Nähe eines Ziels (Gegenstand, Sitz, Tür, Truhe, Brunnen, Feuer, Bewohner) ein Bedienelement und führt mehrteilige Abläufe mit Ankerpunkten aus.

Festlegungen, die weiter gelten (die Liste ist von mir; sagt die CLAUDE.md etwas anderes, gilt diese Liste): Ausdauerleiste bleibt; Laufen ist Standard; der Stick liegt fest unten links; das Gewicht der Ausrüstung wirkt nur beim Schwimmen der Figur zu Fuß; Springen und Hochziehen kosten Ausdauer; die Hitze-Regel ist abgeschafft; eine Jahreszeit dauert 8 Spielstunden; tragendes Eis bleibt; Aufsitzen im Wasser geht beim Waten und in Furten, nicht im Schwimmbereich; keine Fußspuren auf Straßen.

Baue neue Funktionen weiter als Erweiterungen und halte alle Stellschrauben in der Konfiguration, alle Inhalte in Datendateien.

Veröffentlichung: Jeder Push auf den Zweig experiment wird automatisch unter https://ludwigeben.github.io/Mittelalterspiel/experiment/ veröffentlicht (dauert einige Minuten). Verändere .github/workflows/pages.yml nicht; die Datei muss auf main und experiment gleich lauten.


3. ARBEITSREGELN

3.1 Zweig. Arbeite direkt auf dem Zweig experiment (prüfe zuerst mit git branch --show-current) und pushe jede Etappe dorthin. Lege keine neuen Pull Requests an; der Entwurf Nr. 9 bleibt offen und wird nicht zusammengeführt. Zwingt dich die Sitzung auf einen anderen Arbeitszweig, pushe dorthin, erstelle einen Pull Request in den Zweig experiment (nicht nach main) und sage mir in wenigen einfachen Schritten, wie ich ihn zusammenführe.

3.2 Umgebung. Ich arbeite nur auf einem iPad im Browser und kann keine Befehle ausführen. Einrichtung, Build, Tests und Bildkontrollen erledigst du selbst. Handgriffe, die ich tun muss, beschreibst du in kurzen einfachen Schritten.

3.3 Keine Freigabe je Etappe. Folgende Regeln der CLAUDE.md sind für diesen Auftrag aufgehoben: „Warte nach jeder Stufe auf meine Freigabe der nächsten“, „Ändere bereits abgenommene Teile nur nach Rückfrage“, „Keine unaufgeforderten Zusatzfunktionen“, der eigene Branch und Pull Request je Stufe (ersetzt durch 3.1) und die Liste historischer Angaben zur Prüfung vor einer Stufe (halte die Angaben stattdessen in den Etappennotizen fest). Der Umfang ist der Inhalt dieses Auftrags, dazu kleine Überraschungen. Arbeite die Etappen der Reihe nach durch, ohne auf mich zu warten. Ich spiele die veröffentlichten Zwischenstände und melde mich.

3.4 Rückfragen. Stelle keine Rückfragen. Wo etwas offen ist, gilt der Standardwert aus Abschnitt 4 oder deine beste Entscheidung; trage sie in der Etappennotiz unter „Entscheidungen“ ein und nenne sie im Zwischenbericht, damit ich sie ändern kann. Ausnahme: Eine Entscheidung, die sich nicht rückgängig machen lässt und in zwei Richtungen gehen kann, bereitest du nur vor, legst sie mir vor und arbeitest an anderem weiter.

3.5 Etappenrhythmus. Jede Etappe endet lauffähig, getestet, committet und gepusht. Dazu gehören: Tests (npm test, das auch baut und die Nachweise prüft, und neue Tests für neue Funktionen in tests/x-*.mjs), Bildkontrolle bei allem Sichtbaren (Headless-Browser, Zeit anhalten, Einzelbilder ansehen), eine Etappennotiz unter experiment/etappen/ (Dateiname M<Nr>-<Name>.md, in der Art der vorhandenen E-Notizen: was gebaut ist, Zweck im Spiel, Entscheidungen, ungeprüft, Grenzen), Aktualisierung von experiment/PLAN.md und ein Eintrag in EXPERIMENT.md. Danach schreibst du den kurzen Zwischenbericht (Abschnitt 8) und machst mit der nächsten Etappe weiter.

3.6 Stand sichtbar machen. Die Diagnoseanzeige zeigt VERSION und BAUSTAND aus src/config.js (BAUSTAND setzt der Build selbst: Datum, Uhrzeit, Kurzkennung des Commits). Hebe VERSION bei jeder Etappe an (M1 = 0.5.0, M2 = 0.6.0 und so fort) und nenne VERSION und die Kurzkennung im Zwischenbericht, damit ich auf dem iPad prüfen kann, ob die neue Fassung geladen ist.

3.7 Kontingent. Die Arbeit kann jederzeit durch das Kontingent enden. Deshalb sind die Etappen nach Nutzen geordnet, und der Zweig ist nach jeder Etappe lauffähig. Beginne keine Etappe so, dass der Zweig dazwischen bricht. Sieht das Kontingent knapp aus, lasse zuerst M9 und die Minispiele aus M8 weg und schließe mit M10 ab.

3.8 Leistung. Rechne nichts künstlich herunter. Das Spiel läuft auf meinem iPad auf voller Qualität flüssig; ich melde Ruckeln selbst. Neue Verschönerungen bleiben wie bisher je Grafikstufe abschaltbar oder vereinfacht („einfach“ kommt ohne Texturen, Schatten und Nachbearbeitung aus). Die Automatik soll auf einem schnellen Gerät bis zur höchsten flüssig laufenden Stufe hochstufen und nicht bei „niedrig“ hängen bleiben (siehe M2). Umbauten allein der Leistung wegen (Gelände in Kacheln, Fernstufe des Pferds) sind nicht Teil dieses Auftrags, außer ich melde Ruckeln. Bildraten im Headless-Browser sind kein Leistungsnachweis für das iPad.

3.9 Spielstände. Ich habe laufende Spielstände. Jede Änderung am Spielstandformat (SPIELSTAND_VERSION in src/config.js) bekommt eine Migration: Alte Codes (MAX…) und Codes des Hauptspiels (MAS…) müssen weiter einlesbar sein. Lege einen Test dafür an.

3.10 Bedienung auf dem iPad. Alle Bedienknöpfe lösen bei der Berührung aus (pointerdown oder touchstart), nicht beim Klick; das schreibt die CLAUDE.md vor, und es wird an mehreren Stellen verletzt (siehe M1). Bedienelemente sind mindestens 44 Bildpunkte groß, Sicherheitsabstände (Safe Area) werden beachtet, Meldungen dürfen nicht hinter Tafeln und Menüs verschwinden. Das Zoomen der Seite durch Gesten bleibt gesperrt.

3.11 Externe Quellen. Du darfst weiter alle legalen Quellen nutzen (Internet, freie Bibliotheken, Modelle, Texturen, Töne, Schriften). Erlaubt sind gemeinfreie Werke, CC0, CC BY, freie Software- und Schriftlizenzen; CC BY-SA nur, wenn es keine Alternative mit CC0 oder CC BY gibt. Nicht erlaubt: nicht-kommerzielle (NC) oder unveränderbare (ND) Lizenzen und Material mit unklarer Herkunft. Jede Datei liegt im Repository unter public/medien/, zur Laufzeit wird nichts von fremden Servern geladen, jede Datei hat einen Nachweis (Urheber, Quelle, Lizenz, Abrufdatum). Das Material muss zur historischen Strenge passen, auch wenn es fremd ist. Ist das Netz eingeschränkt, nenne mir die genaue Adresse zum Freigeben.

3.12 Historische Angaben. Nutze die Websuche, soweit verfügbar. Was du nicht prüfen konntest, kennzeichnest du als „ungeprüft“ (Etappennotiz, Kodex). Fundstellen stehen in experiment/notizen/quellen.md bzw. kodex-quellen.md. Bewusste Abweichungen vom Realismus bekommen im Kodex den Vermerk „Abweichung vom Realismus“.

3.13 Ehrlichkeit. Behaupte nichts, was nicht umgesetzt und getestet ist. Prüfe Ergebnisse, bevor du „fertig“ sagst: Tests laufen lassen, bei Optik und Animationen mehrere Einzelbilder ansehen. Was du nicht prüfen konntest, nenne „ungeprüft“.

3.14 Leitplanken. Weiterhin gilt für diese Fassung: kein Kampf und kein Töten. Auch jetzt nicht gebaut: Verhaftung und Strafen, Städte, größere Karte, Jagd, Überfälle auf Händler und Reisende, Musikausbau (siehe Abschnitt 7). Die Systeme sind so anzulegen, dass sich das später ergänzen lässt.


4. ENTSCHEIDUNGEN MIT STANDARDWERT

Diese Punkte habe ich noch nicht entschieden oder nicht klar gesagt. Setze den Standardwert um, trage ihn in die Etappennotiz ein und nenne ihn im Zwischenbericht.

4.1 Figurbezogene Steuerung (M1): Stick hoch = vorwärts in Blickrichtung der Figur, Stick runter = rückwärts (die Figur geht rückwärts und behält die Blickrichtung, das Pferd tritt langsam zurück), Stick links/rechts = die Figur dreht sich (kein Seitschritt). Die Kamera folgt dabei gedämpft. Standard in den Einstellungen bleibt die bisherige kamerabezogene Steuerung; die figurbezogene ist ein Umschalter.

4.2 Gegenstände in die Hand nehmen (M1): Jeder Gegenstand aus der Tasche lässt sich jederzeit in die Hand nehmen (Fackel, Krug, Becher, Angel, Axt, Holzscheit …), nicht nur bei Begegnungen. Mein Wortlaut dazu war unklar; das ist die Auslegung.

4.3 Aufsitzen am Hang (M3): Aufsitzen geht überall, wo das Pferd neben der Figur stehen kann und die Figur nicht schwimmt. Nur wo das Pferd nicht stehen kann (Steilwand), bleibt es gesperrt.

4.4 Ackerfeld im Sommer (M6): wachsendes, hohes grünes Getreide. Mein Wort dazu war unverständlich.

4.5 Räuber ohne Gewalt (M7): „Verfolgen“ heißt, dass Räubertrupps der Figur nachlaufen und sie ansprechen (Wegzoll fordern; zahlen oder fliehen). Kein Kampf, keine Verletzung.

4.6 Wachen (M7): Wachen gibt es im Spiel noch nicht. Bei Ruf 0 sind sie misstrauisch, beobachten, sprechen die Figur an und weisen sie notfalls aus dem Ort; sie verhaften nicht (von mir bestätigt). Verhaftung kommt später im Minus (etwa ab −4). Ab +7 vertrauen sie der Figur, ab +8 reden sie als Verbündete. Baue jetzt einen einzigen Wachposten (zwei Wächter) an einer passenden Stelle der bestehenden Karte (zum Beispiel an einer Furt oder einem Weg), damit die Schwellen erlebbar sind. Alles Weitere zu Wachen kommt mit den Städten.

4.7 Trinkbecher: Gehört als neuer Gegenstand zur Grundausstattung der Figur.

4.8 Gasthof und Münzen: Quellenstatus und Währung selbst prüfen (Dorfgasthaus um 1200; Pfennige/Denare) und vermerken. Spielspaß geht vor Strenge.

4.9 Kinder und Besonderheiten der Figuren: Erfinde passende Eigenheiten, achte auf hohe Abwechslung.

4.10 Zelt aufschlagen als Spieleraktion: nicht bauen. Das Aktionssystem soll es später aufnehmen können.

4.11 Ruf-Testwerkzeug: Im Testmenü (siehe M1.4) lässt sich der Ruf auf jeden Wert setzen, damit ich alle Stufen ausprobieren kann, ohne sie zu erspielen.

4.12 Kirche: Die „Kirche“ ist im Code die Kapelle (id kapelle). Sie wird zur Dorfkirche ausgebaut. Texte, Aufträge, Kodex und Gesang, die „Kapelle“ nennen, werden angepasst.


5. MODELLWECHSEL: WANN FABLE GEBRAUCHT WIRD

Du arbeitest mit Opus 5.5 auf maximalen Einstellungen. Das Modell Fable ist stärker, aber im Kontingent knapp. Arbeite mit voller Kraft und ohne falsche Bescheidenheit. Schätze deine Grenzen nicht nach Gefühl ein, sondern nach den folgenden festen Auslösern. Ein Auslöser genügt.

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

Übernimm diesen Abschnitt (von „Du arbeitest mit Opus 5.5“ bis „Grenze, die du nicht erreicht hast“) wörtlich in EXPERIMENT.md. Die CLAUDE.md bleibt auf diesem Zweig unverändert; so bleibt der Abschnitt bei einer Kontextverkürzung erhalten. Das Vorgehen bei einem Auslöser gilt anstelle des Satzes „höre auf und berichte mir“ in Arbeitsweise 8 der CLAUDE.md.


6. DIE ETAPPEN

Reihenfolge nach Nutzen. Innerhalb einer Etappe gilt die Reihenfolge der Punkte, soweit nichts anderes dasteht.

ETAPPE M0: VORBEREITUNG
- Lies die Unterlagen (Abschnitt 2). Führe npm test aus und halte den Ausgangsstand (Commit, Ergebnis) in der Notiz fest.
- Übernimm den Abschnitt „Modellwechsel“ (Abschnitt 5) wörtlich in EXPERIMENT.md.
- Ändere EXPERIMENT.md und experiment/PLAN.md: Das Experiment ist die Hauptlinie, Weiterbau seit 17.12.2026 mit Opus 5.5; die Etappen M0 bis M10 kommen mit Stand „offen“ in den Plan. Die Leitplanken des Plans bleiben (außer „Experiment endet“).
- Push.

ETAPPE M1: BEDIENUNG UND STEUERUNG
Wichtig für das iPad; zuerst erledigen.

1. Zwei Knöpfe im Spielbild. Bisher gibt es keinen Knopf für das Inventar (es steht nur im Menü „Inventar und Ausrüstung“, dort noch als Testhilfe zur Ausrüstungswahl) und für Aktionen nur das Bedienelement des Interaktionssystems in der Nähe von Zielen. Der Pfiff-Knopf liegt oben rechts. Ordne die Knöpfe so, dass nichts überlappt; Lage und Größe stehen in der Konfiguration.
   a) Tasche: öffnet jederzeit ein Inventarfenster, das alles Aufgehobene und Besessene zeigt; daraus wählen, Gegenstand in die Hand nehmen (4.2), benutzen (zum Beispiel „Feuer anlegen“ beim Holzscheit). Die Ausrüstungswahl bleibt als Testhilfe erhalten.
   b) Aktionsknopf: Erweitere das vorhandene Bedienelement des Interaktionssystems (src/dorf/interaktion.js) zum Aktionsknopf, dessen Symbol und Beschriftung je nach Lage wechseln: Hund streicheln, Hand schütteln, Wasser trinken, mit jemandem reden, umarmen, Feuer anlegen, Holz aufheben, Angel auswerfen, Glocke läuten und so fort. Gibt es mehrere mögliche Aktionen, erscheint direkt im Spielbild eine kurze Auswahlleiste, kein verschachteltes Menü. Wo es sinnvoll ist, laufen Hand schütteln und Umarmen als kurze Animation.
   c) Baue ein Aktionsregister, in das spätere Aktionen gegenüber Figuren eingetragen werden können. Jetzt nur friedliche Aktionen anlegen; gewalttätige nicht.
2. Zoom mit zwei Fingern (Pinch) heran und weg, um Tiere und Umgebung aus der Nähe zu sehen; am Computer Mausrad. Er darf Stick, Knöpfe und Kamera-Wischen nicht stören. Grenzen sinnvoll setzen; die Kamera-Kollision bleibt; sehr nah darf die Figur die Sicht nicht verdecken.
3. Figurbezogene Steuerung als Umschalter in den Einstellungen (Standardwerte in 4.1). Den Umschalter „Kamera folgt der Blickrichtung“ gibt es schon (src/main.js, kameraFolgt, Standard aus; Beschreibung im Abschnitt „Perspektive“ der CLAUDE.md). Prüfe mit einem Test und mit Bildern, dass er zu Fuß und zu Pferd wirkt und nicht rückkoppelt; behebe, was nicht stimmt. Ich konnte das bisher nicht prüfen, weil die Steuerung beim Reiten schwierig war. Standard bleibt aus. Dokumentiere, wie die figurbezogene Steuerung und das Nachführen der Kamera zusammenwirken.
4. Ein Menü „Zeit und Wetter“ (Testhilfe, jederzeit erreichbar, auch im Spielmodus; baue es aus den vorhandenen Testhilfen „Wetter (zum Testen)“ und „Zur nächsten Jahreszeit“ in den Einstellungen): Jahreszeit, Wetter und Tageszeit getrennt wählbar, als sinnvolle Kombinationen (heiter im Sommer, heiter im Winter, Regen im Sommer; Schnee nur im Winter; Mittag im Sommer, Nacht im Winter). Dazu das Ruf-Testwerkzeug (4.11). „Zur nächsten Jahreszeit“ darf die Tageszeit nicht verstellen (derzeit wird es dabei plötzlich Nacht). Das Hinlegen und Rasten darf die Tageszeit weiter vorrücken; das ist gewollt.
5. Kodex: Beim ersten Öffnen eine kurze Erklärung in zwei bis drei Sätzen, was der Kodex ist (freiwilliges Nachschlagewerk, Einträge erscheinen durch Entdecken und Erleben, nichts wird abgefragt).
6. Offene Bedienungsbefunde aus Z-abschluss.md beheben:
   - Menü-Knopf und „Abbrechen“ im Zeitraffer reagieren nicht, solange ein Finger den Stick hält (Berührung statt Klick, siehe 3.10). Suche im ganzen Quellcode alle Knöpfe, die noch auf „click“ hören (bekannt sind src/main.js und src/oberflaeche/), und stelle die des Spielbilds um.
   - Bei offenem Inventar liegen Meldungen und Rückmeldungen hinter der Tafel.
   - „Über das Spiel“: ein „Zurück“-Knopf, der immer sichtbar ist, nicht erst am Ende einer Seite von zwölf Bildschirmhöhen.
   - Mühle: Das Menü öffnet sich hinter dem Brett, das Brett reagiert in der Pause weiter, Sprechblase und Meldungen werden verdeckt.
   - Startbildschirm: Fehlermeldungen beim Einlesen eines Codes sind unsichtbar; die Code-Seite verdeckt den Startbildschirm nicht ganz.
   - Fotomodus: Die Taste M öffnet ein unsichtbares Menü.
   - Bedienelemente kleiner als 44 Bildpunkte vergrößern.
   - Anbindebalken: „Pferd anbinden“ und „Aufsitzen“ erscheinen an wirkungslosen Stellen.
   - Truhe und Bett lassen sich von außen durch die Hauswand anwählen.

ETAPPE M2: ROBUSTHEIT AUF DEM iPad
Die folgenden Befunde stammen aus Code und Messung in Chromium, nicht vom Gerät. Setze sie so um, dass sie auch ohne Gerätetest sicher sind, und vermerke „auf dem iPad ungeprüft“.
1. Verlorener Grafikkontext (App-Wechsel, Sperre): Nach der Rückkehr müssen ferne Bäume, Texturen und alle Netze wieder da sein; kehrt der Kontext nicht zurück, erscheint eine Meldung statt eines stehenden Bildes.
2. Ton: Ein unterbrochener Ton (Zustand „interrupted“, nicht nur „suspended“; App-Wechsel, Sperre, Anruf) wird beim Zurückkehren und bei der nächsten Berührung wieder gestartet (src/ton/ton.js). Prüfe, ob der Ton bei eingeschaltetem Stummschalter des iPads verstummt; wenn ja, nutze die übliche Abhilfe für Safari, oder zeige im Spiel einen Hinweis.
3. Die Fassung vom Home-Bildschirm hat einen eigenen leeren Speicher: Der Tipp im Spiel soll sagen, dass ein in Safari begonnener Spielstand nur über den Spielstand-Code hinüberkommt.
4. Automatik der Grafikstufe: auf schnellen Geräten bis zur höchsten flüssigen Stufe hochstufen (auch beim ersten Start auf einem Berührungsgerät nicht dauerhaft „niedrig“); im Stromsparmodus sinnvoll verhalten; auf „einfach“ und „niedrig“ prüfen, ob auf dem Retina-iPad eine Kantenglättung möglich ist.
5. Kleineres: Auswahlfelder ohne Sicherheitsabstand, Seiten, die vor Safari 15.4 schmal bleiben (:has()), der Pergament-Hintergrund bremst beim Rollen.
6. Startzeit: Zeige beim Laden einen Fortschritt statt eines leeren Bildes; verkürze die Startzeit, soweit ohne Qualitätsverlust möglich (Testbrowser derzeit 7 bis 11,5 Sekunden).
7. Speicherabfall (Math.hypot in heißen Schleifen, Zwischenspeicher der Uniformen in three.js): vermeide Müll in den Bildschleifen, soweit es ohne Umbau der Kernsysteme geht.

ETAPPE M3: FEHLER AN FIGUR, PFERD, TIEREN UND KINDERN
1. Figur: Beim Gehen kommen die Beine unter dem Mantel hervor, der Mantel schwingt nicht mit, die Schultern ragen oben aus dem Mantel. Röcke und Mantel sind starr. Behebe das; der Mantel soll mit dem Gang schwingen.
2. Fackel und alle Handgegenstände: Die Hand scheint durch den Gegenstand zu greifen. Baue ein einheitliches Greifsystem (Haltepunkt je Gegenstand, passende Handhaltung), das Fackel, Krug, Becher, Eimer, Angel, Axt und Holzscheit betrifft. (Die Flamme selbst, die starr und ohne Rauch ist, bleibt für die spätere Grafikrunde.)
3. Schwimmen: Beim Verlassen des Wassers bewegt sich die Figur vorwärts, ohne dass sich die Beine bewegen. Behebe nur den Ausstieg; die Schwimmmechanik insgesamt überarbeite ich später.
4. Doppeltreppe zu Beginn: Mit dem Pferd ist nur eine Seite begehbar, die andere wirkt wie eine Wand (zu Fuß gehen beide). Das Problem besteht seit Längerem und ist mehrfach gemeldet; es ist ein Kandidat für die Auslöser aus Abschnitt 5.
5. Aufsitzen am Hang: Siehe 4.3. Ich stand am Fluss und kam nicht aufs Pferd.
6. Pferd an die Zügel nehmen: Es soll überall funktionieren (auch am Hang), um das Pferd wegzuführen oder zu positionieren. Das Pferd darf dabei nicht ruckartig herumspringen. Es bleibt zunächst stehen und dreht sich erst allmählich in die Richtung, in die sich die Figur bewegt: erst der Kopf, dann folgt der Körper, in einer fließenden Bewegung. Die CLAUDE.md verlangt sichtbare Zügel, die vom Gebiss zu den Händen führen; ich habe sie nicht entdeckt. Prüfe, ob sie zu sehen sind und gehalten werden, und ergänze sie sonst.
7. Pferd: Ansprechen von Dorfbewohnern auch vom Pferd aus. Mit dem Pferd in Häuser nur dort, wo Türen und Decken ohnehin hoch genug sind (zum Beispiel Scheune, Stall); nichts eigens umbauen.
8. Sitzen am Feuer: Die Ausdauer soll auch im Sitzen wieder steigen (im Stehen und Laufen am Feuer tut sie es bereits).
9. Spuren: Dorfbewohner hinterlassen im Schnee keine Fußspuren (auch Matsch und Sand prüfen). Auf Straßen bleiben Spuren weiter aus.
10. Kinder: Sie haben keine Kollision (ich laufe hindurch) und man kann nicht mit ihnen sprechen. Beides beheben.
11. Tiere: Rinder und Schafe laufen durch den Zaun (Kollision fehlt; ich habe es nicht eindeutig bestätigt, prüfe es). Tiere lassen sich durchschreiten: Die Figur soll mit Tieren kollidieren, und die Tiere weichen weich aus. Tiere finden Wege um Hindernisse, soweit einfach möglich.
12. Aufträge: „Holz für die Esse“ hat eine Pfennig-Schleife (Auftrag annehmen, Bertholds Scheite nehmen, abbrechen, verkaufen). Behebe sie und prüfe ähnliche Schleifen bei den anderen Aufträgen.
13. Ersatzlaub: Birke und Linde tragen das Laubfeld der Ulme, die Erle das der Buche. Beschaffe oder zeichne eigene Laubfelder für Birke, Linde und Erle.
14. Frühere Meldungen, deren Stand ich nicht kenne: Prüfe, ob sie behoben sind, und behebe, was offen ist: Regen löscht die Fackel (soll er nicht mehr), das Kleidungsmenü hängt nach einmaligem Gebrauch, die Sprint-Haltung ist zu aufrecht (Oberkörper weiter nach vorn, größere Schritte, Arme eng am Körper und kräftiger schwingend), beim Aufsitzen verschwindet kurz ein Bein im Sattel.

ETAPPE M4: LICHT, WASSER UND WEICHE ÜBERGÄNGE
1. Licht der Feuer: Beim Annähern leuchten Lagerfeuer hell und beleuchten die Umgebung, beim Entfernen gehen sie schlagartig aus wie ein Lichtschalter. Prüfe, wie die Feuerlichter gesteuert werden (vermutlich Auswahl der nächsten Lichter), und blende sie weich ein und aus; das Licht nimmt mit dem Abstand weich ab. Häuser und Gebäude sollen vom Feuerschein glaubwürdig beleuchtet werden. Die Flamme bleibt von Weitem sichtbar.
2. Bachbett: Der Weg ist unter dem Bachwasser sichtbar, dadurch wirkt das Wasser unecht. Das Bachbett soll anders aussehen (Steine, Geröll), mit deutlichem Unterschied zum Weg. Furten bleiben begehbar und erkennbar.
3. Übergänge der Detailstufen („Pop-in“): Ferne Bäume sind Bildtafeln, grob und schlicht, und springen beim Näherkommen sichtbar auf die ausgearbeitete Fassung um. Die Wiese ist aus der Ferne eine grüne Fläche, beim Näherkommen wachsen Blumen und Gräser sichtbar aus dem Boden. Das stört mich sehr. Mache die Übergänge unauffällig: Überblendung statt hartem Umschalten, deutlich spätere Umschaltung (die Leistung ist freigegeben), Gras und Blumen weit außerhalb des Blickfelds einblenden, Fernbäume in Form und Farbe den Nahbäumen angleichen. Die Lösung wählst du.
4. Uferlinie (eckig) und Ackerrand (gezackt) glätten.

ETAPPE M5: TÄTIGKEITEN MIT SINN
1. Lagerfeuer anlegen: Soll mehr Zeit brauchen. Mehrere Handgriffe (Platz bereiten, Reisig und Holz schichten, Funken schlagen, Anpusten); das Zünden gelingt nicht sofort. Das Feuer lässt den Schnee in einem Radius schmelzen, etwa so weit wie das Licht reicht (eher etwas weniger). Der Schnee weicht allmählich zurück, in etwa ein bis zwei Echtminuten; nach dem Erlöschen kehrt er langsam zurück. Am Feuer rasten bleibt wie jetzt (die Zeit vergeht).
2. Trinken am Fluss: An Gewässern bietet der Aktionsknopf „Trinken“ an. Die Figur geht nah ans Wasser, kniet sich hin, taucht den Becher (4.7) ins Wasser und führt ihn zum Mund.
3. Pferd trinkt: Steht das Pferd am Fluss und bin ich etwa 20 bis 30 Sekunden abgestiegen, geht es von selbst ans Wasser und taucht den Kopf ein, etwa ein Fünftel bis ein Viertel des Kopfes (vorn) unter Wasser, wo er durch das Wasser nur schwach oder verschwommen zu sehen ist. Es taucht zwei bis drei Sekunden ein und wiederholt das zufällig zwei- bis fünfmal, dann grast es weiter.
4. Brunnen: Der Brunnen hat schon einen Ablauf (Eimer hinablassen und heraufziehen Hand über Hand, dann aus den Händen trinken; src/dorf/interaktion.js, Ablauf „brunnen“). Baue ihn aus: Seil an der Seite oder Kurbel, die die Figur sichtbar mit der Hand dreht, der Eimer oder Krug wird hochgezogen, die Figur beugt sich vor, nimmt das Gefäß in die Hand und trinkt daraus, oder sie taucht den Becher in den Eimer und trinkt.
5. Wasserschöpfen und Trinken allgemein: Der Krug folgt der Hand überzeugend (derzeit bewegen sich die Hände in der Luft, der Krug geht hoch und runter, dann werden die Hände zum Gesicht gezogen). Nutze das Greifsystem aus M3.
6. Hunde: Hunde bellen und laufen zur Figur, wenn sie sich einem Haus nähert. Erst beruhigen (Aktion: Hand hinhalten, streicheln, füttern), dann lässt der Hund die Figur ins Haus oder nicht, je nach Ruf (M7). Es braucht mehr als den einen Hofhund (mindestens zwei bis drei an passenden Häusern). Der Hund beißt nicht und verletzt niemanden; er stellt sich in den Weg und bellt.

ETAPPE M6: HÄUSER, DORF UND GASTHOF
1. Alle Gebäude des Dorfs sind betretbar und innen passend ausgestaltet. Bisher sind nur wohnhaus1, steinhaus und leiterhaus begehbar (src/daten/dorf.js, Feld „begehbar“); es kommen hinzu: wohnhaus2, wohnhaus3, wohnhaus4, kapelle, schmiede, scheune und stall. Das ändert die frühere Vorgabe „nur wenige begehbare Gebäude“. Hausrat und Einrichtung nach der Zeit; Abweichungen im Kodex vermerken. Das Dorf darf dadurch nicht spürbar langsamer werden (Innenräume nur bei Nähe laden oder zeigen); die Qualität selbst bleibt.
2. Gasthof: ein neues, großes Wirtshaus mit Kamin, in dem sich Essen und Trinken gegen Pfennige kaufen lässt. Es gibt Feiern und eine Geräuschkulisse (Stimmen, Lachen, Feuerknistern). Musik nur, wenn sich eine frei lizenzierte Quelle belegen lässt (3.11). Er dient dazu, Geld auszugeben. Quellenstatus des Dorfgasthauses um 1200 prüfen und vermerken (4.8).
3. Kirche (4.12): größer und imposanter (die Kapelle misst derzeit 5 mal 9 Meter bei 3,6 Metern Wandhöhe, die Wohnhäuser etwa 6 mal 5 Meter; das wirkt für eine Kirche zu klein). Recherchiere, wie eine Dorfkirche um 1200 aussieht (zum Beispiel romanischer Steinbau mit Turm, Rundbogenfenstern), baue sie entsprechend und statte sie innen aus. Die Glocke und der Abendgesang bleiben. Quellenstatus vermerken.
4. Äcker: Die vorhandenen Ackerstreifen (E5) werden umzäunt (Flechtzaun) und zeigen je nach Jahreszeit: Frühling kleine Pflänzchen und etwas Grün, Sommer wachsendes hohes grünes Getreide (4.4), Herbst reifes Getreide, das kurz vor dem Winter geerntet wird, Winter kahl. Ränder glatt.
5. Bewohner in den Häusern erscheinen mit M8.

ETAPPE M7: GELD UND RUF
1. Geld: Es gibt schon Pfennige (src/config/auftraege.js, startPfennige 2) und Handel beim Schmied und bei Mechthild (HANDEL in src/daten/auftraege.js). Baue das aus: Münzen im Inventar sichtbar (Beutel mit Münzbild), die Währung der Zeit prüfen (4.8). Alles soll etwas kosten (Essen, Trinken, Waren); wertvolle Sachen lassen sich verkaufen. Der Schmied verkauft zusätzlich eine Axt (für M9). Geldquellen jetzt: Aufträge und Verkauf. Überfälle auf Händler und Reisende kommen später. Preise stehen in einer Datendatei.
2. Ruf: Es gibt ein einfaches Ruf-System (Skala −20 bis +40, vier Stufen verrufen, fremd, bekannt, geachtet; src/erweiterungen/auftraege.js, RUF_STUFEN, src/config/auftraege.js). Baue es um auf die Skala −10 bis +10, Start 0 (neutral). Niemand vertraut richtig, aber niemand verfolgt die Figur. Rechne gespeicherte Ruf-Werte in der Spielstand-Migration um (3.9) und passe die Löhne der Aufträge an die neue Skala an. Stufen, Namen und Schwellen stehen in der Konfiguration.
   Minus (Räuberseite): Je weiter ins Minus, desto mehr vertrauen die Räuber: mehr Angebote, mehr Unterstützung, mehr Aufträge der Räuber, mehr Räuber schließen sich an. Gleichzeitig wollen die Dorfbewohner immer weniger mit der Figur zu tun haben: keine Aufgaben, keine Unterstützung, kein Zutritt zu ihren Häusern, Hunde werden auf sie gehetzt (ohne Beißen, siehe M5.6), Wachen werden gewarnt, je nach Stärke. Bei −8 bis −10 vertreiben die Dorfbewohner die Figur aktiv aus dem Dorf (sie stellen sich in den Weg, rufen, der Wachposten weist sie aus), dafür gibt es große Unterstützung durch alle Räuber.
   Plus (Seite des Gesetzes): Bei +8 bis +10 kann die Figur selbst mit den Wachen reden, Gesetz und Wachen stehen auf ihrer Seite (4.6). Das Zusammenrufen von Leuten (Aufgebot) setzt +9 oder +10 voraus; das wird später gebaut. Auf der guten Seite wird die Figur teilweise von Räubern verjagt, und Räuber greifen an, wenn sie sich einer Räubersiedlung nähert (jetzt nur als Verfolgen und Ansprechen, 4.5).
   Veränderung: positiv durch Dorfbewohnern helfen (und später gegen Räuber kämpfen); negativ durch Stehlen aus Häusern (besteht), Bewohnern nicht helfen, Bewohner ausrauben und Händler überfallen (beides später).
   Umsetzung jetzt: Skala, Schwellen und Reaktionen der Figuren, ohne Verhaftung und ohne Strafen („neutraler Modus“). Zeige den Ruf im Journal. Der Sinn der Aufträge im Dorf ist Sympathie: Wer die Figur mag, warnt sie, unterstützt sie und gibt Hinweise.
3. Räubersiedlungen: mindestens zwei, an verschiedenen Stellen der bestehenden Karte, aus Zelten und einfachen Hütten (keine Häuser), mit Räuberfiguren, Lagerfeuern, Dialogen und eigenen Aufträgen für die Räuberseite. Die Karte wird nicht größer. Räuber sind einfach gekleidete Figuren (kein Fantasy-Stil).
4. Wachposten (4.6) und Ruf-Testwerkzeug (4.11).

ETAPPE M8: ALLTAG DER FIGUREN, MINISPIELE UND ÜBERRASCHUNGEN
1. Jede Figur im Dorf hat einen eigenen logischen Weg und Alltag (aufs Feld gehen, im Haus sein, essen, trinken, schlafen), nicht alle denselben Weg. Der Alltag soll sich verfolgen lassen, und Bewohner erscheinen in den Häusern (derzeit steht dort nie ein Bewohner). Erweitere vorhandene Wege (zum Beispiel pendelt Gertrud zwischen Brunnen und Haus), ersetze sie nicht. Die Bewohner reagieren weiter auf die Figur (drehen sich zu ihr, sprechen sie an).
2. Aufträge dürfen nicht blockieren, wenn eine Figur gerade nicht da ist. Aus dem Alltag soll sich erschließen lassen, wo sie ist, und es gibt einen Rückfall, damit der Auftrag trotzdem weitergeht (zum Beispiel Hinweis der Nachbarn, Warten per Rasten).
3. Lagerfeuer im Dorf brennen nachts und im Winter (auch tagsüber), sonst nicht, und dann sitzt dort auch niemand. Berthold sitzt nicht den ganzen Tag am Feuer.
4. Bauer oder Hirte führt die Tiere morgens aus dem Gehege und abends hinein (derzeit gehen sie von selbst hinein, weil der Zaun offen ist). Gehege mit Tor.
5. Kinder (es gibt drei): Sie sollen etwas Besonderes tun oder sagen; Erwachsene geben aus Dankbarkeit Gegenstände oder Hinweise (4.9). Hohe Abwechslung.
6. Kirchenglocke: Läutet die Figur, kommen die Leute zur Kirche und gehen hinein; nach einiger Zeit gehen sie wieder auseinander. Das hängt an den Wegen aus Punkt 1.
7. Minispiele: Wie das Mühlespiel kommen bis zu zwei weitere kleine Spiele, die zur Zeit passen. Mein Beispiel: ein Bogenschießstand auf Zielscheiben (Zielübung, kein Kampf; den Bogen gibt es am Stand zu leihen). Das zweite wählst du (zum Beispiel ein Würfelspiel im Gasthof), mit Quellenvermerk. Jedes Spiel hat einen Sinn (Pfennige, Ruf, Übung).
8. Überraschungen: drei bis fünf kleine Einfälle, die zusätzlich zum Sinn Freude machen, ohne den Ernst der Zeit zu verletzen.

ETAPPE M9: DICHTER WALD
1. Zusätzlich zu den lichten Wäldern (der Wald ist inzwischen dichter und gut durchlaufbar, das bleibt) gibt es einige Stellen mit dichtem, verwachsenem Unterholz, Büschen und Dickicht, durch die weder die Figur noch das Pferd kommt. Nur mit der Axt lassen sie sich freihacken (Aktion, mehrere Hiebe, kostet Ausdauer, bringt Holz). Die vorhandene Axt der Ausrüstung dient hier als Werkzeug; ein Kampf bleibt ausgeschlossen. Die Axt ist beim Schmied kaufbar (M7).
2. In den Dickichten verstecken sich Tiere (Rehe und Wild fliehen hinein). Das ist die Grundlage für die spätere Jagd, die jetzt nicht gebaut wird.
3. Das Dickicht wächst nach einiger Zeit nach oder bleibt offen; entscheide und vermerke.

ETAPPE M10: ABSCHLUSS
1. Vollständiger Testlauf (npm test). Alle Tests grün; neue Funktionen sind durch Tests gedeckt.
2. CREDITS.md und Seite „Über das Spiel“ stimmen mit den Dateien überein. Weise im Bericht die CC-BY-SA-Dateien aus (Namensnennung und Hinweis auf Weitergabe unter gleichen Bedingungen).
3. Kodex: Neue Einträge zu allem Neuen (Münzen, Ruf, Gasthof, Kirche, Brunnen, Ackerbau, Axt …) mit Quellenstatus; Abweichungen vermerken. Versuche die Fundstellen der ungeprüften Einträge erneut zu öffnen (Adressen in experiment/notizen/kodex-quellen.md); geht das Netz nicht, nenne mir die Adressen zur Freigabe.
4. experiment/PLAN.md, EXPERIMENT.md und die Etappennotizen auf den Endstand bringen; offene Mängel ehrlich auflisten.
5. Schlussbericht (Abschnitt 8).


7. AUSDRÜCKLICH NICHT JETZT

Städte (mindestens zwei, mit Wachen und Stadtbewohnern), größere Karte (erst nach dem Füllen), Jagd, Verhaftung und Strafen, Kampf und gewalttätige Aktionen gegenüber Figuren, Überfälle auf Händler und Reisende, Aufgebot, Musikausbau (später gregorianischer Choral mit lateinischen Texten in der Kirche, die Datierung nicht päpstlicher als der Papst; die Lizenz der Aufnahmen beachten), neue Fackelflamme und Funken (Grafikrunde), pixelige Wasserspritzer des Pferds, einfache Formen von Schaf, Schwein und Hund (Grafikrunde), Überarbeitung der Schwimmmechanik, KI-Modelle und Blender (Grafikphase), Storyline, Jahreszeitentakt gegen Kirchenkalender, Umbauten allein der Leistung wegen (3.8).


8. BERICHTE

Zwischenbericht nach jeder Etappe, höchstens zehn Zeilen, in einfachem Deutsch ohne Fachwörter:
- Etappe, VERSION und Kurzkennung des Baustands.
- Was jetzt geht (zwei bis fünf Punkte).
- Was ich auf dem iPad prüfen soll (nummerierte Kurzschritte).
- Entscheidungen, die ich ändern kann.
- Ungeprüft oder offen.

Schlussbericht nach M10: Stand je Etappe, offene Mängel, Entscheidungen, Lizenzhinweise, ob ein Fable-Bedarf besteht (FABLE-BEDARF.md).
