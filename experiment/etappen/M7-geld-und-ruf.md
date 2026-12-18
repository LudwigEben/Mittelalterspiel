# M7 Geld und Ruf

**Gebaut** (Version 0.11.0)
- **Preise und Händler** (`src/daten/preise.js`): Kauf- und Verkaufspreis je Ware in einer Datei. Mechthild verkauft
  Brot und Äpfel und nimmt Fisch und Äpfel; der Schmied verkauft Seil, Messer und **neu eine Axt** (12 Pfennige, für
  M9) und nimmt Holz, Messer, Äxte und Silber; bei den Räubern handeln zwei Hehler, die fast alles nehmen, aber nur gut
  die Hälfte zahlen. Wertvolles zum Verkaufen: ein **Silberring** (liegt im Räuberlager im Westwald, bringt beim
  Schmied 14 Pfennige). Essen und Trinken im Gasthaus kosten wie bisher 1 bis 3 Pfennige. Geldquellen: Aufträge,
  Verkauf, Geschenke der Räuber.
- **Geldbeutel in der Tasche**: Lederbeutel mit Zugband und ein silberner Pfennig (Kreuz mit Kugeln, Perlrand) neben
  dem Betrag.
- **Ruf von −10 bis +10** (Start 0; Stufen, Namen und Schwellen in `CONFIG.auftraege.ruf`): verhasst (−8 bis −10),
  verrufen (−4 bis −7), zwielichtig (−1 bis −3), unbekannt (0), bekannt (+1 bis +3), geachtet (+4 bis +6), vertraut
  (+7), hochgeachtet (+8 bis +10). Gespeicherte Werte der alten Skala (−20 bis +40) werden beim Laden umgerechnet
  (negativ halbiert, positiv geviertelt). Werte: Dorfauftrag +0,75 (Beutel zurückgeben +1), Gabe +0,25 (höchstens vier
  je Tag), erster Händedruck +0,25, eine Runde im Gasthaus +0,5, Diebstahl vor Zeugen −1, Hilfe abschlagen −0,25
  (einmal je Auftrag), angenommenen Auftrag abbrechen −0,5, Aufträge der Räuber −0,5 bis −1,5.
- **Journal**: Stufe mit Zahl, eine Leiste von der „Räuberseite“ bis zur „Seite des Gesetzes“ und ein Satz, was der Ruf
  gerade bewirkt. **Testwerkzeug**: Regler im Menü „Zeit, Wetter und Ruf“ (bestand seit M1, jetzt −10 bis +10).
- **Folgen im Dorf**: Ab „geachtet“ geben die Leute Hinweise und warnen („Gibt es etwas Neues?“), Teureres kostet einen
  Pfennig weniger. „Zwielichtig“: keine Aufträge, keine Hilfe anderer Bewohner, alles einen Pfennig teurer.
  „Verrufen“: kein Handel (auch der Wirt schenkt nichts aus), die Wohnhäuser sind verriegelt (offene Haustüren schließen
  die Leute), die Wachhunde lassen die Figur auch beruhigt nicht vorbei. „Verhasst“: Zwei Leute stellen sich der Figur
  in den Weg und rufen sie aus dem Dorf, und die Wachhunde werden auf sie gehetzt (sie rennen hin und bellen sie aus
  gut 2 m Abstand an, beißen nicht; Futter beruhigt sie für eine Weile).
- **Zwei Räuberlager** (`src/daten/raeuber.js`, `src/erweiterungen/raeuber.js`, `src/config/raeuber.js`): im Westwald
  abseits des Rundwegs und südlich der zweiten Furt, je auf einer eingeebneten Lichtung mit festgetretenem Boden: Zelte
  aus Leinen mit Spannleinen, eine Flechthütte mit Strohdach, Feuer mit Dreibein und Kessel (Licht, Wärme, Rauch,
  Knistern, Fackel entzünden), Sitzstämme (einer frei für die Figur), Kiste, Säcke, Holzstoß. Je ein Anführer am Feuer,
  ein Posten am Rand und einer, der seine Runde geht; einfache, dunkle Kleidung, Knüppel oder Speer. Zulauf: ab
  „verrufen“ kommt in jedes Lager ein vierter, ab „verhasst“ ein fünfter Räuber.
  - Unbekannt und bekannt: Im Lager kommt der Posten heran und verlangt Wegzoll (2 Pfennige: „Zahlen“ oder „Nicht
    zahlen und gehen“). Wer nicht zahlt, wird nicht verfolgt.
  - Ab „geachtet“: Sie laufen der Figur nach und fordern Wegzoll („Zahlen“ oder „Weglaufen“). Wer wegläuft, bekommt
    1,5 s Vorsprung; die Räuber laufen 4,5 m/s (die Figur 4,8, im Sprint 7,7). Wer aus ihrem Umkreis (55 m um das
    Lager) entkommt, ist frei; wen sie einholen, dem nehmen sie den Zoll aus dem Beutel, ohne Gewalt. Ab „vertraut“
    kommen sie zu zweit und verlangen 4 Pfennige. Wer gezahlt hat (oder dem sie ihn abgenommen haben), hat an diesem
    Tag in diesem Lager Ruhe.
  - Bis „zwielichtig“: freundlicher Gruß, Handel beim Hehler, drei Aufträge (Vorräte für das Lager, eine Botschaft an
    die Südfurt, ein Beutel aus dem Steinhaus), ab „verrufen“ Hinweise, bei „verhasst“ einmal am Tag ein Geschenk des
    Anführers (2 Pfennige und ein Brot).
- **Wachposten an der Ostfurt**: Unterstand mit Pultdach, Rückwand aus Flechtwerk, Bank und Feuer nördlich des
  Ostwegs; zwei Wächter mit Nasalhelm, Speer und Mandelschild auf dem Rücken: Heinrich steht am Weg, Arnold sitzt am
  Unterstand. Bei Ruf 0 misstrauisch (er sieht der Figur nach und spricht sie einmal an), bei „zwielichtig“ gewarnt,
  ab „verrufen“ stellt sich Heinrich zwischen die Figur und den Posten, ruft sie zurück und begleitet sie hinaus (keine
  Verhaftung); ab +7 freundlich, ab +8 als Verbündete mit Hinweisen im Gespräch.
- **Kodex**: „Der Pfennig“ (jetzt mit Fundstellen; zuerst „gesichert“, seit M9 wieder „ungeprüft“, weil die Seiten
  nur als Trefferauszug vorlagen und sich nicht öffnen ließen), „Ruf im Dorf“ (neue Skala), neu „Räuber und Wegzoll“
  und „Die Wache an der Ostfurt“.

**Zweck im Spiel**
- Geld: Es gibt jetzt etwas zu kaufen (Axt für den Wald in M9, Seil, Messer, Essen und Trinken) und mehrere Wege, es zu
  verdienen; der Silberring lohnt den Weg ins Räuberlager.
- Ruf: Er entscheidet, wer hilft, wer handelt, welche Türen offen sind und wer einen verjagt. Der Sinn der Dorfaufträge
  ist Sympathie: Wer geachtet ist, bekommt Hinweise, Warnungen und Rabatt.
- Räuberseite: ein eigener Weg mit Aufträgen, Hehlerei und Gaben, um den Preis von Türen, Handel und Dorf.
- Wegzoll: Spannung auf den Wegen durch Wald und Furten (zahlen oder rennen); die Hinweise der Leute warnen davor.

**Entscheidungen** (änderbar)
- Schwellen auf halben Punkten, damit ganze Zahlen eindeutig sind: −8 ist verhasst, −7 verrufen, +7 vertraut, +8
  hochgeachtet (wie vorgegeben); die übrigen Grenzen (−4, −1, +1, +4) habe ich gewählt.
- „Bei 0 verfolgt niemand die Figur“: Unbekannte und Bekannte zahlen im Lager Wegzoll oder gehen; verfolgt wird erst
  ab „geachtet“ („auf der guten Seite“).
- „Mehr Räuber schließen sich an“ als Zulauf im Lager (vier bzw. fünf Räuber). Dass Räuber der Figur folgen, ist
  Gefolge und gehört zu Stufe 10.
- Wen die Räuber einholen, dem nehmen sie den Wegzoll ab (ohne Gewalt); sonst hätte Weglaufen kein Risiko.
- „Bewohnern nicht helfen“: Hilfe abschlagen kostet 0,25 (einmal je Auftrag), einen angenommenen Auftrag abbrechen 0,5.
- Hunde je nach Stärke: Bei „verrufen“ bleiben die Wachhunde vor der Tür wie in M5 (auch beruhigt lassen sie nicht
  vorbei); gehetzt werden sie erst bei „verhasst“, zusammen mit dem Hinausweisen. Es sind die drei Wachhunde aus M5
  (andere Hunde gibt es nicht). Ein Stück Brot oder Fisch beruhigt einen gehetzten Hund für etwa 100 Sekunden.
- Hinausweisen bei „verhasst“: Die zwei nächsten Leute, die stehen oder unterwegs sind (nicht die am Feuer, nicht der
  Schmied), stellen sich zwischen die Figur und die Dorfmitte. Sie halten nicht fest; man kann um sie herumgehen.
- Räuberaufträge bleiben offen, wenn der Ruf später steigt; neue gibt es dann nicht.
- Preise und Wegzoll sind Spielwerte (Brot 2, Apfel 1, Seil 5, Messer 8, Axt 12 Pfennige; Wegzoll 2 bzw. 4).

**Historisches**
- Währung (Auftrag 4.8): Um 1200 ist der Pfennig (Denar) die einzige im Reich geprägte Münze; in Hessen und Thüringen
  laufen dünne, einseitig geprägte Brakteaten mit regional begrenztem Umlauf (Deutsche Bundesbank, Geldmuseum;
  dewiki „Pfennig“). Ein Pfennig ist viel Geld: Um das Jahr 1000 bekam man dafür zwei Hühner, ein Pfund Wachs oder
  dreißig Pfund Roggenbrot, eine Pflugschar kostete 4, ein Jungrind 12, ein Ochse 60 und ein Pferd 156 Pfennige
  (Historisches Museum Frankfurt, Sammlungseintrag zu einem Denar 983–1002). Die niedrigen Preise im Spiel sind eine
  Abweichung zugunsten des Spiels; der Kodex vermerkt sie.
- Landfrieden: Friedrich I. verkündete 1152 einen Landfrieden für das ganze Reich (enwiki „Landfriede“; Avalon
  Project, „Peace of the Land Established by Frederick Barbarossa“, 1152–1157). Straßenraub als Gefahr: allgemein.
- Nasalhelm, Speer und Mandelschild als Ausrüstung der Wächter: Stand der Zeit nach der `CLAUDE.md`.
- Lager, Räuber, Wache, ihre Namen und das Verhalten sind erfunden. Fundstellen: `experiment/notizen/kodex-quellen.md`.

**Tests**: neue Datei `tests/x-ruf.mjs` (38 Prüfungen): Skala, Stufen, Umrechnung alter Spielstände, Testwerkzeug,
Journal mit Leiste, Geldbeutel, Preise (Axt, Aufschlag, Rabatt, kein Handel), zwei Lager mit Feuer und Leuten, Wegzoll
bei 0 (zahlen, ablehnen ohne Verfolgung, nur einmal am Tag), Verfolgen ab „geachtet“ (entkommen, eingeholt werden),
Trupp ab „vertraut“, Räuberseite (Misstrauen, Auftrag mit Lohn und Ruf, Hehler, Zulauf, Geschenk), Wache (misstrauisch,
gewarnt, vertraut, verbündet mit Hinweisen, abweisen, Rückkehr), Dorf (verriegelte Häuser, gehetzte Hunde,
Hinausweisen, Hinweise, Ablehnen und Abbrechen, der Wirt schenkt nichts aus), Silberring verkaufen, Spielstand,
Kodex, keine Konsolenfehler.
Angepasst, weil sich das Verhalten bewusst geändert hat: `x-bedienung` (Stufennamen an den Enden der Skala), `x-sinn` (der Wachhund-Test setzt „verrufen“ jetzt mit −5
statt −12), `x-auftraege` (Ruf-Werte der neuen Skala, Zahl der
Dorfaufträge, Axt im Angebot des Schmieds; wer früher „bekannt“ ist, wird auch vom Hirten freundlich gegrüßt, und ab
„geachtet“ steht „Gibt es etwas Neues?“ zur Wahl).
Vollständiger Testlauf (`npm test`): 27 von 28 Läufen bestanden, 1029 von 1030 Prüfungen. Gescheitert ist nur
`x-bedienung` (54 von 55): Die Prüfung des Ruf-Testwerkzeugs erwartete an den Enden noch die Stufennamen der alten
Skala („verrufen“, „geachtet“); angepasst auf „verhasst“ und „hochgeachtet“, danach `x-bedienung` 55 von 55.

**Ungeprüft**: alles auf dem iPad (Bildrate in den Lagern mit Feuer und fünf Figuren); ob Weglaufen sich fair anfühlt
(Tempo der Räuber, Vorsprung, Umkreis stehen in `CONFIG.raeuber`); wie die Lager bei Nacht und Schnee wirken.

**Grenzen**: Keine Verhaftung, keine Strafen, kein Aufgebot (später). Die Räuber gehen nicht über die Karte und
überfallen niemanden; Händler und Reisende gibt es noch nicht. Ihr Zustand wird nicht gespeichert (nur der Tag des
letzten Wegzolls und Geschenks je Lager). Die Hütte ist nicht begehbar, die Zelte auch nicht. Die Räuber weichen
Bäumen aus, finden aber keinen Weg um größere Hindernisse herum.
