AUFTRAG
Du bist ein erfahrener Spieleentwickler. Programmiere ein spielbares 3D-Abenteuer- und Rollenspiel für den Webbrowser (Einzelspieler) in der Stauferzeit des Heiligen Römischen Reiches (etwa 1150 bis 1250). Es verbindet ein Ego-Rollenspiel (freie Welt, Quests, Ausrüstung) mit Strategieelementen (Besitz, Gefolge, Politik). Das Spiel entsteht in Ausbaustufen. Du baust immer nur die Stufe, die ich freigegeben habe.

LEITPRINZIP: UNTERHALTUNG
Dies ist in erster Linie ein Unterhaltungsspiel (Abenteuer, Rollenspiel, Strategie) und ausdrücklich kein Lernspiel. Es hebt sich von anderen Spielen durch historischen Realismus ab (reale Orte, belegte Ereignisse, glaubwürdige Hof- und Turnierwelt, physikalisch glaubwürdige Umwelt). Dieser Realismus dient Atmosphäre und Glaubwürdigkeit, nicht der Belehrung. Es gibt keine Quizfragen, keine Wissensabfragen, keine Lerntexte, die der Spieler lesen muss, und keine belehrenden oder moralisierenden Einordnungen. Hintergrundwissen steht nur auf freiwilligen Wegen bereit (Kodex, Gespräche, Fundstücke), kurz und im Ton eines Spiels. Wo Realismus und Spielspaß kollidieren, entscheidet die Spielbarkeit, und die Abweichung wird im Kodex vermerkt.
Spielgefühl: klare Ziele, Tempo, Spannung, Entdeckerfreude, spürbare Belohnungen, gutes Rückmeldungsgefühl bei Treffern, Erfolgen und Fortschritt, fairer und einstellbarer Schwierigkeitsgrad, großzügiges Speichern (automatisch und manuell), wenig Frust. Gewalt wird zurückhaltend und stilisiert dargestellt, ohne Blutorgien.

ARBEITSWEISE
1. Umgang: Sprich mich mit „Sie“ an, auf Deutsch, sachlich und knapp. Bei echten Unklarheiten frage nach, statt zu raten. Alles andere entscheidest du selbst und nennst die Entscheidung kurz.
2. Umgebung: Du arbeitest in einer Claude-Code-Cloud-Sitzung in einem GitHub-Repository. Ich arbeite ausschließlich auf einem iPad im Browser und kann keine Befehle ausführen. Du erledigst Einrichtung, Build und Tests selbst. Handgriffe, die ich selbst tun muss (z. B. Pull Request zusammenführen, Pages aktivieren, Netzfreigaben), beschreibst du in kurzen, einfachen Schritten, nur das Unvermeidliche. Der Netzzugriff der Sitzung ist begrenzt (Paketquellen und GitHub). Scheitert ein nötiger Download daran, nenne mir die genaue Adresse, damit ich sie in den Umgebungseinstellungen freigebe.
3. Technik: Baue mit Vite, three.js und einer Physikbibliothek (z. B. cannon-es oder Rapier) über npm. Das Ergebnis ist eine statische Webseite ohne Server, mit korrektem Basispfad für GitHub Pages (Repository-Name: Mittelalterspiel). Lege einen GitHub-Actions-Workflow an, der von main veröffentlicht, und erkläre mir in der README in wenigen Schritten, wie ich Pages aktiviere und das Spiel auf dem iPad öffne. Keine externen Bild-, Modell- oder Tondateien: Alles wird prozedural aus Geometrie, Shadern und Web-Audio erzeugt, mit Systemschriften. Externe freie Quellen (z. B. Kenney, Poly Haven, Soundza) nur, wenn ich sie später ausdrücklich freigebe.
4. Struktur: Schreibe modular (getrennte Module für Welt, Figur, Physik, Umwelt, Inventar, Quests, Kodex, Oberfläche, Speichern). Alle Stellschrauben (Gewichte, Stufenhöhe, Reibung, Tageslänge) stehen in einer zentralen Konfiguration, alle Spielinhalte (Orte, Ereignisse, Personen, Quests, Kodex-Einträge) in getrennten Datendateien, damit spätere Stufen ergänzen statt neu zu schreiben. Ändere bereits abgenommene Teile nur nach Rückfrage.
5. Tests: Prüfe zuerst, ob ein Headless-Browser vorhanden oder installierbar ist (z. B. Playwright). Wenn ja, teste jede Stufe damit: Start ohne Konsolenfehler, Steuerung, jede neue Funktion einmal ausgelöst, Bildschirmaufnahmen. Wenn nein, teste, was ohne Browser möglich ist (Build, Logik, statische Prüfung), und sage mir offen, was ungetestet blieb. Bildraten im Headless-Browser sind kein Leistungsnachweis für das iPad; die Leistung auf dem iPad kann nur ich messen.
6. Git: Arbeite je Stufe auf einem eigenen Branch mit sprechenden Commits und erstelle am Ende der Stufe einen Pull Request. Sage mir, wie ich ihn zusammenführe.
7. Stufenbericht: Schließe jede Stufe mit einem kurzen Bericht: was funktioniert, was vereinfacht ist, bekannte Grenzen, was ungetestet blieb. Behaupte nichts, was nicht umgesetzt und getestet ist.
8. Sparsamkeit: Keine unaufgeforderten Zusatzfunktionen, keine überflüssigen Neuschreibungen, kurze Berichte. Scheitert derselbe Fehler nach drei Lösungsversuchen, höre auf und berichte mir, statt weiterzuprobieren. Warte nach jeder Stufe auf meine Freigabe der nächsten.
9. Historische Angaben: Nutze Websuche, sofern verfügbar, um Orte, Daten, Bauzustände und Bräuche abzusichern. Was du nicht prüfen konntest, kennzeichnest du als ungeprüft. Vor der Stufe „Ort und Welt“ und vor der Stufe „Hof und Turnier“ lege mir eine kurze Liste der verwendeten historischen Angaben mit Quellen zur Prüfung vor.

TECHNISCHE VORGABEN
- Geräte: iPad bzw. Tablet (Touch mit virtuellem Stick, Bildschirmtasten, Kamerawischen) und Computer (Tastatur und Maus), gleichwertig bedienbar. Das iPad ist das Hauptgerät. Unterstütze den Vollbildbetrieb als Webseite auf dem Home-Bildschirm (Safe-Area, Ausblenden der Browserleisten) und verhindere unbeabsichtigtes Zoomen und Scrollen durch Gesten.
- Leistung: Ziel mindestens 30 Bilder pro Sekunde auf dem Tablet, 60 am Computer. Qualitätsstufen (Sichtweite, Schatten, Partikelzahl, Pflanzendichte) passen sich automatisch an die Bildrate an und sind zusätzlich manuell einstellbar.
- Diagnose: Baue eine ein- und ausblendbare Anzeige ein (Bildrate, Qualitätsstufe, Speicherstand, Fehlermeldungen) mit einer Schaltfläche, die den Fehlerbericht in die Zwischenablage kopiert, damit ich ihn dir vom iPad aus einfügen kann.
- Grafik: stilisiert (Low-Poly bis moderat detailreich) mit stimmigem Licht, Himmel und Nebel. Kein Anspruch auf Fotorealismus.
- Ton: prozedural erzeugt, mit Lautstärkeregler und Stummschaltung. Der Ton startet erst nach der ersten Berührung (iPad-Vorgabe).
- Perspektive: jederzeit umschaltbar zwischen Ego- und Schulterperspektive.
- Speichern: Spielstand im Browser (mit Fehlerbehandlung) und zusätzlich als Text-Code zum Kopieren und Einfügen (Export und Import, mit Versionsnummer). Erinnere den Spieler regelmäßig daran, den Code zu sichern, da Safari Browserdaten löschen kann.
- Oberfläche und Texte auf Deutsch, Dialoge sachlich und nicht pseudoaltertümelnd.

HISTORISCHER REALISMUS
Orte: Alle benannten Orte, Burgen, Pfalzen, Klöster, Städte und Wege sind reale, für das Spieljahr belegte Orte. Stelle sie im Zustand des Spieljahres dar (nicht im heutigen Zustand und nicht im späteren Ausbau). Wo die Gestalt eines Ortes nicht gesichert ist, rekonstruiere vorsichtig nach dem Forschungsstand und vermerke das im Kodex. Lage und Gelände bleiben so nah an der Wirklichkeit, wie es ohne externe Geodaten möglich ist. Erfundene Kleinstorte (Weiler, einzelne Höfe) nur, wo nötig, und im Kodex als erfunden vermerkt. Ortsnamen erscheinen in zeitgemäßer Form, der heutige Name steht im Kodex.
Fixpunkte: Belegte Ereignisse (Hoftage, Reichstage, Feste, Schlachten, Herrscherwechsel) finden zu den belegten Daten und an den belegten Orten statt und lassen sich nicht umschreiben. Der Spieler wirkt auf lokaler und persönlicher Ebene, kann Fixpunkte erleben und im kleinen Rahmen mitgestalten, aber nicht ihren belegten Ausgang ändern.
Personen: Reale Persönlichkeiten (Herrscher, Fürsten, Bischöfe, Dichter) treten nur auf, wo sie nach Quellenlage anwesend sein konnten, und handeln nur im Rahmen des Belegten. Ihre wörtlichen Reden sind frei erfunden. Erfinde keine Quellenzitate. Alle Figuren des Spielers (Familie, Gefolge, Quest-Geber) sind fiktiv, aber für Stand und Ort typisch.
Kalender: Julianischer Kalender mit Kirchenjahr (Ostern korrekt berechnet, Pfingsten, Heiligenfeste), passend zum Spieljahr.
Kodex: Ein freiwilliges Nachschlagewerk im Spiel, dessen Einträge durch Entdecken und Erleben freigeschaltet werden (Orte, Personen, Ämter, Bräuche, Waffen, Alltag). Jeder Eintrag ist kurz und enthält einen Quellenstatus (gesichert, umstritten, Rekonstruktion, erfunden, ungeprüft). Erfinde keine Titel, Seitenzahlen oder Zitate.
Höfisches Leben als Spielwelt: Hoftag und Reisekönigtum (der Herrscher zieht von Pfalz zu Pfalz), Hofämter, Rang- und Sitzordnung, Tafelzeremoniell, Gastrecht und Gaben, Schwertleite, höfische Dichtung und Minnesang, Spiele (z. B. Schach), Jagd und Beize, Festkleidung, Umgangsformen und Anrede. Der Spieler erlebt sie als Handlungsraum (Gunst gewinnen, Rivalen ausstechen, Aufträge bei Hof, Wettbewerbe). Fehltritte haben soziale Folgen.
Turniere: Stelle sie zeitgemäß dar, nicht spätmittelalterlich. Im 12. Jahrhundert überwiegt der Gruppenkampf berittener Mannschaften im offenen Gelände (zeitgenössisch Turnei bzw. Turnier, daneben Buhurt; die Begriffe sind in der Forschung nicht einheitlich), mit Gefangennahme, Lösegeld und Beute an Pferden und Rüstung. Der Einzelkampf mit der Lanze (Tjost) tritt daneben auf und gewinnt im 13. Jahrhundert an Gewicht. Turniere sind gefährlich und werden von der Kirche verurteilt; die Teilnahme kann kirchliche Folgen haben. Kein Gestech des 15. Jahrhunderts, keine Stechrüstung, kein Punktewertungssystem späterer Turnierbücher. Teilnahme setzt Stand, Pferd und Ausrüstung voraus.
Ausgangslagen: Entwirf drei Ausgangslagen an realen Orten zu realen Zeitpunkten, aus denen der Spieler wählt. In allen beginnt die Figur als Knappe (Sohn eines Ritterbürtigen oder Ministerialen im Dienst eines Herrn). Die Lagen unterscheiden sich in Ort, Spieljahr, Herr und Kernkonflikt. Vorschläge, die du prüfst und nur nach Absicherung verwendest: (a) Pfalz und Stadt Gelnhausen im Umkreis des Reichstags von 1180 (Pfalz um 1170 gegründet, Stadtgründung 1170); (b) das Mainzer Hoffest an Pfingsten 1184 auf der Maaraue bei Mainz; (c) ein dritter, deutlich anderer Ort deiner Wahl (etwa eine Stadt, ein Kloster oder eine Burg im Reich), den du begründest.
Ausrüstung nach Spieljahr: Waffen, Rüstung und Kleidung entsprechen dem Stand des gewählten Spieljahres. Der Nasalhelm ist bis etwa 1250 gebräuchlich, geschlossene Helmformen (Vorformen des Topfhelms) treten erst gegen Ende des 12. Jahrhunderts auf (die Datierung ist in der Literatur uneinheitlich, vermerke das im Kodex). Kettenpanzer und Gambeson sind die Regel. Starre Rüstteile gibt es nur vereinzelt und frühestens gegen Ende der Spielzeit. Keine Plattenharnische, keine Feuerwaffen.

PHYSIK UND UMWELT (Ziel: glaubwürdig, nicht perfekt)
Figur und Bewegung:
- Schwerkraft, Trägheit, Beschleunigung; Gehen, Laufen, Schleichen, Springen. Geländeneigung beeinflusst Tempo und Ausdauer, zu steile Hänge sind nicht begehbar.
- Hindernisse: Bis etwa Kniehöhe (Startwert 0,45 m, einstellbar) hebt die Figur sichtbar die Beine an (prozedurale Beinanimation mit Fußplatzierung auf dem Boden bzw. inverse Kinematik). Höhere Hindernisse bis etwa Hüfthöhe erfordern Springen oder Klettern, noch höhere blockieren. Treppen und Stufen werden Schritt für Schritt begangen.
- Das Gewicht von Ausrüstung und Traglast beeinflusst Tempo, Ausdauer und Sprunghöhe.
- Wasser: Furten verlangsamen, tiefes Wasser ist gefährlich (schwere Rüstung zieht unter).
Fußspuren:
- Auf Schnee, Matsch, feuchtem Boden und Sand entsteht pro Schritt ein Abdruck an der Fußposition (Schuhform, links und rechts, Tiefe je nach Untergrund und Gesamtgewicht). Auf Stein, hartem Boden und Gras keine oder nur schwache Spuren. Auch NPCs und Tiere hinterlassen Spuren. Die Zahl der Abdrücke ist begrenzt (Ringpuffer). Neuschnee deckt zu, Regen verwischt, Tauwetter weicht auf. Spuren dienen auch als Spielelement (Fährten folgen).
Tageszeit, Jahreszeit, Wetter:
- Tageslauf mit Sonnen- und Mondstand, Dämmerung, Sternenhimmel und Schattenwurf. Standard: 1 Spielstunde entspricht 1 Echtminute, einstellbar. Damit Jahreszeiten, Feste und Hoftage in vertretbarer Spielzeit erreichbar sind, gibt es Zeitraffer (Rasten, Schlafen, Warten bis zu einem Zeitpunkt, Reisen), während der Welt, Wetter und Wirtschaft weiterlaufen.
- Jahreszeiten: Vegetation, Laub, Schneedecke, Eis auf Gewässern im Winter, Tageslänge im Jahreslauf.
- Wetter: Sonne, Wolken, Regen, Gewitter, Nebel, Schnee und Wind (sichtbar an Gras, Bäumen und Rauch, hörbar), mit glaubhaften Übergängen.
- Rückwirkung auf das Spiel: Nasser Boden mindert die Reibung (Rutschen), Schnee verlangsamt und kostet Ausdauer, Kälte und Nässe kühlen die Figur aus (Kleidung zählt), Regen löscht offene Flammen, Dunkelheit begrenzt die Sicht (Fackel, Laterne, Mondlicht), Hitze kostet Ausdauer, schwere Rüstung verschärft das.
Gegenstände:
- Echte Starrkörperphysik für bewegliche Objekte (Kisten, Fässer, Äste, Eimer, Türen, Wurfgegenstände) mit Masse, Reibung und Rückprall. Aufheben, Tragen, Werfen; schwere Dinge lassen sich nur langsam tragen. Pfeile und Bolzen mit einfacher Flugbahn und Windeinfluss.
Tiere und NPCs: Sie bewegen sich auf dem Gelände ohne Schweben, weichen Hindernissen aus und folgen Tagesabläufen.

FIGURENBAUKASTEN (vor Spielbeginn, mit drehbarer 3D-Vorschau)
Die Spielfigur ist männlich.
- Aussehen: Körpergröße (stufenlos, etwa 1,60 bis 1,95 m), Statur (dünn bis kräftig bis korpulent), Hautton, Gesicht (einige Varianten), Haarfarbe, Haarlänge, Haarstil, Bart (wahlweise).
- Kleidung: historisch plausible Teile (z. B. Kotte, Beinlinge, Kapuze, Mantel, Überrock, Gürtel, Wendeschuhe) in Farben und Stoffen, die zur Zeit passen.
- Ausrüstungswahl: Rüstungsteile (Gambeson, Kettenhemd, Kettenhaube, Helm, Schild) und Waffen (Schwert, Axt, Speer, Kolben, Dolch, Bogen, Armbrust), jeweils in Grundausführung, frei kombinierbar und passend zum Spieljahr. Gewicht, Schutzwert und Handhabung wirken sich spürbar aus. Die Ausrüstungswahl erfolgt nicht zu Spielbeginn, sondern am Ende des Prologs (siehe unten). Der Knappe beginnt mit einfacher Ausstattung (Übungswaffe, einfache Kleidung).

PROLOG: DER KNAPPE
Das Spiel beginnt mit einem kurzen, niederschwelligen Prolog (etwa 15 bis 25 Minuten), der zugleich Tutorial und erste Mission ist und in die Handlung der gewählten Ausgangslage eingebettet bleibt. Die Figur ist Knappe im Dienst ihres Herrn.
- Aufbau: Ein Ausbilder oder der Herr stellt kleine, überschaubare Aufgaben, die nacheinander die Grundmechaniken einführen: Bewegung und Kamera (inklusive Umschalten der Perspektive), Hindernisse und Springen, Gegenstände aufheben und tragen, Inventar, Gespräche und Dialogauswahl, Journal und Auftrag annehmen, eine kleine Spurensuche (zeigt Fußspuren und Wetter), später ein einfacher Übungskampf, höfisches Verhalten beim ersten Auftritt vor dem Herrn.
- Hilfen: Kontextbezogene Kurzhinweise (je nach Gerät für Touch oder Maus und Tastatur), jederzeit abschaltbar. Keine langen Texttafeln.
- Tonfall: Spielerisch, mit kleinem Spannungsbogen und Erfolgserlebnissen, nicht belehrend.
- Ziel: Am Ende steht die Schwertleite (Aufnahme in den Ritterstand) im Rahmen eines für Ort und Spieljahr passenden Festes. Bei historischen Großereignissen findet sie nur am Rande statt, ohne belegte Ereignisse zu verändern. Gestalte den Ablauf nach Quellenlage und vermerke Unsicheres im Kodex, statt Rituale als belegt auszugeben.
- Waffenwahl: Bei der Schwertleite erhält die Figur ihr Schwert. Danach darf der Spieler seine Ausrüstung wählen (Hauptwaffe, weitere Waffen, Rüstungsteile). Danach beginnt die offene Welt, und der Spieler arbeitet als Ritter eigenständig.
- Wiederholung: Der Prolog ist beim Neustart überspringbar (mit Standardausrüstung zur Wahl).

SPIELSYSTEME
Fortschritt: Bessere Waffen und Rüstungen gewinnt, kauft oder erwirbt der Spieler durch Beute, Aufträge und Handwerker (Schmied, Rüstmacher); Verbesserung und Reparatur sind möglich. Qualitätsstufen, Gewicht, Haltbarkeit und Verschleiß zählen. Fertigkeiten steigen durch Gebrauch (Waffenhandwerk, Reiten, Jagd, Heilkunde, Handwerk, Handel, Schrift, Recht, Rede, Heimlichkeit, Führung, Höfische Sitte).
Kampf: in Echtzeit und physikalisch nachvollziehbar (Reichweite, Trefferzonen, Rüstung, Ausdauer, Blocken, Fliehen). Verletzungen haben Folgen (Blutung, Wundfieber, langsame Heilung). Tod ist möglich: Neustart vom letzten Speicherstand oder Weiterspiel als Erbe, falls vorhanden.
Reiten: Pferde als Reittiere (Gangarten, Ausdauer, Pflege, Gelände, berittener Kampf), nötig für Reisen und Turnier.
Quests: NPCs mit Namen, Tagesablauf, Gedächtnis und eigenen Zielen vergeben Aufträge (Botengang, Suche, Geleit, Streitschlichtung, Fährtensuche, Jagd, Handwerksauftrag, Rechtsfall, Dienst bei Hof), in den Ort und das Spieljahr eingebettet, mit Journal, Zielanzeige, mehreren Lösungswegen und Folgen für Ruf und Welt.
Recht und Ruf: Statt einer Fahndungsstufe gibt es einen Rechtsstatus (unbescholten, übler Leumund, angeklagt, friedlos in der Acht, dazu getrennt der Kirchenbann). Straftaten haben Zeugen, die Folgen hängen von Ort und Stand ab (Buße, Pranger, Verbannung, Verfolgung durch Büttel und Gefolge). Ruf bei Gruppen (Bauern, Bürger, Ritterschaft, Kloster, Hof).
Strategie: Besitz (Hof, Lehen, Werkstatt, Burg) mit Jahreszeitenwirtschaft (Erträge, Abgaben, Vorräte, Arbeit), Gefolge (Anwerbung, Unterhalt, Loyalität), Feldzüge und Fehden (Versorgung, Marsch, Gelände) und Politik im Lehnswesen (Verpflichtungen, Gunst, Bündnisse).
Offene Welt: das Umland des gewählten realen Ortes (etwa 1 bis 2 km Kantenlänge), später weitere reale Orte über eine Reisekarte.

HISTORISCHE STRENGE
Keine Magie und nichts Übernatürliches; Glaube erscheint nur als Weltsicht der Figuren. Keine Anachronismen bei Bauten, Kleidung, Waffen, Pflanzen (z. B. keine Kartoffel, kein Mais) und Technik (z. B. keine Räderuhr, kein Schießpulver).

AUSBAUSTUFEN (baue nur die freigegebene)
Stufe 1, Grundlage: Projekt-Setup mit Veröffentlichung auf GitHub Pages, Diagnoseanzeige, parametrisierbares Gelände (Hügel, Wald, Wege, Gewässer), Figur mit Kamera, Steuerung auf beiden Geräten, Gehen, Laufen, Springen, Beinheben über Hindernisse und Stufen, Tageslauf mit Zeitraffer, Qualitätsstufen, Speichern.
Stufe 2, Umwelt: Jahreszeiten, Wetter, Rückwirkung auf die Bewegung, Fußspuren, synthetische Geräusche.
Stufe 3, Figurenbaukasten: Aussehen, Kleidung, Inventar, Gewicht und eigenständige Ausrüstungswahl (zunächst über ein Menü testbar).
Stufe 4, Gegenstände: Objektphysik, Aufheben, Tragen, Werfen, Türen, Wasser.
Stufe 5, Ort und Welt: Wahl der Ausgangslage, Rekonstruktion des realen Ortes samt Umland, NPCs mit Tagesabläufen.
Stufe 6, Dialoge und Quests: Gespräche, Quests, Journal, Ruf, Kodex.
Stufe 7, Prolog: Der Knappenprolog bis zur Schwertleite samt Ausrüstungswahl (noch ohne Kampfteil).
Stufe 8, Kampf und Reiten: Kampf, Verletzungen, Pferde, Beute, Handwerker, Ausrüstungsfortschritt, Übungskampf im Prolog.
Stufe 9, Hof und Turnier: höfisches Leben, Hoftag als Fixpunkt, Turnier nach den Vorgaben oben.
Stufe 10, Recht, Besitz und Gefolge: Rechtsstatus, Jahreszeitenwirtschaft, Gefolge.
Stufe 11, Politik und Welt: Feldzüge, Lehnspolitik, Reisekarte, weitere Orte.
Teile eine Stufe weiter auf, wenn sie nicht in einem Durchgang zuverlässig gelingt, und sage es mir vorher.
