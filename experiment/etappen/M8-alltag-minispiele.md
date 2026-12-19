# M8 Alltag, Minispiele und Überraschungen

**Gebaut** (Version 0.12.0)
- **Tagesablauf der Bewohner** (`src/daten/alltag.js`, `src/erweiterungen/alltag.js`, `src/config/alltag.js`): Jeder
  der acht Bewohner hat einen eigenen Plan mit Uhrzeiten und ein eigenes Haus. Morgens sitzt er am Herd. Danach geht
  er zur Arbeit: auf seinen Feldstreifen südlich des Dorfs (mit Hacke), in den Krautgarten, an den Backofen, an den
  Webstuhl, in die Schmiede, im Winter an den Holzstoß (Beil) oder zum Dreschen in die Scheune. Mittags und abends
  isst er daheim am Tisch, am Abend sitzt er am Feuer (nur, wenn es brennt), nachts liegt er im eigenen Bett (Paare
  nebeneinander). Die bisherigen Wege bleiben als Teil der Pläne erhalten: Gertrud pendelt zwischen Brunnen und Haus,
  Irmgard macht ihre Runde, Dietrich geht zwischen Stall und Kirche, Mechthild steht vor der Kirche, Wernher arbeitet in
  der Schmiede.
- **Wege und Türen**: Beim ersten Gebrauch entsteht ein Wegenetz über die Dorfstraßen und alle Haustüren. Die Bewohner
  öffnen die Türen und schließen sie hinter sich, außer wenn die Figur in der Tür steht. Wer gerade nicht zu sehen ist,
  steht sofort an seinem Platz (auch im Zeitraffer). Die Bewohner drehen sich weiter zur Figur, treten zur Seite und
  sprechen. Wer schläft, antwortet nur kurz („Lasst mich schlafen.“) und bietet keine Auswahl.
- **Aufträge blockieren nicht**: „Ich suche den Weg.“ und die Nachbarn sagen, wo jemand gerade ist („Berthold ist
  draußen auf der Flur, südlich des Dorfs.“, „Gertrud schläft schon. Morgen früh ist Gertrud wieder auf.“). Wer
  schläft, ist nach dem Rasten oder Schlafen bis zum Morgen wieder da. Die Auftragstexte nennen keinen festen Ort mehr.
- **Dorffeuer**: Die beiden Feuer im Freien (Dorfplatz, bei der Scheune) brennen von 18:30 bis 7 Uhr und im Winter den
  ganzen Tag, sonst nicht (dann ohne Flamme, Licht, Rauch und Knistern, und es sitzt niemand dort). Berthold arbeitet
  tagsüber auf dem Feld und kommt erst abends ans Feuer. Herdfeuer in den Häusern sind unverändert.
- **Weide mit Gatter**: Ein hölzernes Drehgatter schließt den Zaun der Weide und hält die Tiere auf. Konrad öffnet es
  abends, wartet, bis die Schafe und Rinder hindurch sind, führt sie in den Stall und schließt beides. Morgens holt er
  sie aus dem Stall und lässt sie auf die Weide. Die Figur kann das Gatter selbst öffnen und schließen.
- **Kirchenglocke**: Nach dem Läuten kommen alle, die wach und im Dorf sind, in die Kirche. Sie setzen sich auf die
  Mauerbank oder stehen an der Tür, bleiben etwa eine halbe Spielstunde und gehen dann wieder ihrem Plan nach.
- **Kinder**: Hanno, Jutta und Kuno haben je drei neue Sätze und Sätze zur Lage (Winter, Herbst, Fisch in der Hand,
  Fackel am hellen Tag). Nach dem Ansprechen schlägt jedes Kind einmal am Tag ein Spiel vor:
  - Hanno will um die Wette zur Kirchentür laufen.
  - Jutta spielt Verstecken: Das Bild wird dunkel, während die Figur zählt. Wer sie findet, erfährt ein Geheimnis: Unter
    einem flachen Stein am Brunnen liegt ein Pfennig („Stein anheben“, einmal).
  - Kuno bittet um einen Apfel.
  Danach danken die Eltern: Konrad gibt ein Brot, Irmgard eine Warnung vor dem Lager im Westwald, Adelheid ein Brot
  und etwas Ruf.
- **Minispiel Bogenschießen** (`src/erweiterungen/bogenschiessen.js`, `src/config/bogen.js`): Der Stand am Übungsplatz
  hat drei Strohscheiben in 12, 20 und 28 m Entfernung und ein Gestell mit Bögen. Für 1 Pfennig gibt es Bogen und fünf
  Pfeile. Die Figur zielt aus der Ich-Sicht mit Fadenkreuz und schießt mit dem Aktionsknopf. Die Pfeile fallen und
  treiben im Wind. Gewertet werden 1 bis 5 Ringe je Pfeil. Preise: ab 12 Ringen 2 Pfennige, ab 18 vier, ab 22 fünf,
  dazu einmal am Tag etwas Ruf. Der beste Wert wird gespeichert.
- **Überraschungen** (`src/erweiterungen/ueberraschungen.js`): ein Storchenpaar mit Nest auf dem First der Scheune (im
  Frühling und Sommer; einer kreist ab und zu über dem Dorf), die Dorfkatze auf der Bank (lässt sich streicheln und läuft
  der Figur danach ein Stück nach), der Blasebalg in der Schmiede („Blasebalg ziehen“: Die Esse lodert auf, Wernher
  freut sich, einmal am Tag gibt es etwas Ruf) und Juttas Pfennig unter dem Stein.
- **Kodex**: neu „Ein Tag im Weiler“, „Der Weißstorch“, „Bogenschießen“, „Kinderspiele“ (jetzt 78 Einträge).

**Zweck im Spiel**
- Das Dorf lebt: Wer zu verschiedenen Zeiten kommt, trifft die Leute an anderen Orten und kann ihnen folgen. Wer
  jemanden für einen Auftrag sucht, erfährt, wo er ist, und muss höchstens bis zum Morgen warten.
- Kinderspiele: kleine Belohnungen (Brot, Pfennig, Hinweis, Ruf) und ein Geheimnis.
- Bogenschießen: Pfennige und Ruf für gutes Zielen (Wind und Fall der Pfeile berücksichtigen). Die Übung wirkt erst
  mit dem Kampf in Stufe 8.
- Glocke, Gatter, Störche, Katze und Blasebalg: Freude am Entdecken. Glocke und Blasebalg zeigen, dass die Figur im Dorf
  etwas bewirkt.

**Entscheidungen** (änderbar)
- Pläne und Uhrzeiten stehen in `src/daten/alltag.js`, die Brennzeiten der Feuer in `CONFIG.alltag.feuer`.
- Wer im Obergeschoss schläft (Steinhaus, Holzhaus mit Leiter), geht bis zum Fuß von Treppe oder Leiter und liegt dann
  im Bett. Ein Klettern der Bewohner gibt es nicht.
- Konrad ist der Hirte, weil er beim Stall wohnt. Die Herde zieht nur, wenn er das Gatter öffnet.
- Adelheid steht nur am Feuer bei der Scheune, wenn es brennt. Sonst ist sie am Backofen oder im Garten.
- Mühle mit Berthold gibt es nur noch abends am Feuer (etwa 18:30 bis 21:30 Uhr), weil er tagsüber arbeitet.
- Jedes Kind spielt einmal am Tag. Der Pfennig unter dem Stein liegt einmal da.
- Gebaut habe ich ein neues Minispiel (Bogenschießen, Ihr Beispiel). Das Würfelspiel im Gasthaus habe ich nicht gebaut.
  So bleibt Zeit für M9 und M10. Es lässt sich später ergänzen.
- Preise am Schießstand: 1 Pfennig Leihgebühr, bis zu 5 Pfennige Gewinn (Spielwerte in `CONFIG.bogen`).
- Die Andacht dauert 0,6 Spielstunden. Wer schläft oder gerade die Herde führt, kommt nicht.

**Historisches**
- Arbeit nach der Sonne, außer an Sonn- und Feiertagen: nur Trefferauszug einer Websuche (Universität Graz,
  Handzettel). Pläne, Essenszeiten und Uhrzeiten der Bewohner sind erfunden. Dass die Feuer im Freien nur abends und
  im Winter brennen, ist eine Spielregel. Beides vermerkt der Kodex.
- Weißstorch (Nest auf Dächern, Rückkehr im März oder April, Wegzug im August): NABU, Porträt Weißstorch; Steckbrief des
  Landes Hessen (Trefferauszüge). Status zuerst „gesichert“, seit M9 „ungeprüft“: Die Seiten ließen sich nicht öffnen.
  Ebenso tragen „Ein Tag im Weiler“, „Bogenschießen“ und „Kinderspiele“ seit M9 „ungeprüft“ statt „Rekonstruktion“.
- Bogen und Armbrust in Jagd und Krieg; das Zweite Laterankonzil (1139, Kanon 29) verbot ihren Einsatz gegen Christen
  (dewiki „Zweites Laterankonzil“; Fordham Medieval Sourcebook). Wie auf dem Land geübt wurde, habe ich nicht
  gefunden. Schießstände mit Erdwällen („butts“) sind vor allem aus dem späteren England bekannt (enwiki „Archery
  butt“). Scheiben mit Ringen und Preise sind Spielregeln.
- Kinderspielzeug aus Holz, Ton und Knochen (Kreisel, Puppen): nur Trefferauszüge. Für Laufspiele wie Verstecken oder
  Wettlauf im Hochmittelalter habe ich keinen Beleg gefunden; der Kodex sagt das.
- Gatter, Katze und Blasebalg (Hebelbalg): nicht nachgeschlagen, allgemein angenommen. Fundstellen:
  `experiment/notizen/kodex-quellen.md`.

**Tests**: neue Datei `tests/x-alltag.mjs` (24 Prüfungen): Wegenetz mit allen Türen, Feldarbeit am Morgen, Essen am
Tisch mit geschlossenen Türen, Arbeit im Haus (Webstuhl), Feuer am Sommertag aus und abends mit Berthold, nachts alle im
Bett, im Winter Feuer am Tag, Ortsangaben (Flur, Schlafende), Hinweise der Nachbarn, Gatter (zu, Konrad abends und
morgens, die Figur öffnet und schließt), drei Kinderspiele mit Dank der Eltern, Andacht nach dem Läuten, Störche, Katze,
Blasebalg, Bogenschießen (Leihen, Treffer, Preis, Fehlschuss), Spielstand, keine Konsolenfehler.
Die älteren Tests schalten den Tagesplan aus (Testschalter `__testAlltagAus` in `tests/hilfe.mjs`), weil sie die
festen Plätze von Stufe 4a voraussetzen (Berthold am Feuer, Feuer am Tag). Nur `x-alltag` prüft den Plan.
Sichtprüfung (Aufnahmen): Störche auf der Scheune, Katze auf der Bank, Gatter offen und zu, Feuer am Abend und kaltes
Feuer am Tag, Andacht in der Kirche, Bewohner beim Essen, Weben, auf dem Feld und im Bett, Schießstand mit Fadenkreuz.
Vollständiger Testlauf (`npm test`): 28 von 29 Läufen bestanden, 1053 von 1054 Prüfungen. Gescheitert ist nur
`x-robustheit` (30 von 31): Im Bogenschießen stand noch ein `Math.hypot` (seit M2 in Spielschleifen nicht erlaubt, weil
es in Safari langsam ist); ersetzt durch `hyp3`, danach `x-robustheit` 31 von 31 und `x-alltag` 24 von 24.

**Ungeprüft**: alles auf dem iPad (Bildrate mit acht gehenden Bewohnern, Lesbarkeit des Fadenkreuzes); ob die Pläne im
Spiel stimmig wirken (Uhrzeiten, Wege); wie schwer das Bogenschießen auf dem iPad ist; ob Konrad die Herde auch
richtig führt, während die Figur weit vom Dorf entfernt ist (geprüft nur in der Nähe).

**Grenzen**: Die Bewohner klettern keine Leitern und gehen nicht ins Obergeschoss (sie liegen dort im Bett). Bleiben sie
auf dem Weg hängen, setzt das Spiel sie an den nächsten Wegpunkt, aber nur, wo es niemand sieht. Ihr Zustand wird nicht
gespeichert; nach dem Laden stehen sie gleich an ihren Plätzen. Die Kinder haben keinen Tagesplan wie die Erwachsenen.
Ein Würfelspiel gibt es nicht.
