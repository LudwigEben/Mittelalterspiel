# M6 Häuser, Dorf und Gasthof

**Gebaut** (Version 0.10.0)
- **Alle zehn Gebäude begehbar** (`daten/dorf.js`, Hausrat in `dorf/hausrat.js`): das Haus einer Weberfamilie
  (Gewichtswebstuhl mit Kettfäden und Webgewichten, Wiege, Handmühle, Spinnrocken, Korb mit Rüben), das Haus eines
  Böttchers (Werkbank mit Beil und Dechsel, Fässer, ein halbfertiges Fass, Hackklotz), das Haus der Alten (Kräuter,
  Mörser, Backtrog, Rocken, Tisch mit Hocker); jedes mit Herd, Bett, Truhe und Läden. Scheune und Stall mit
  zweiflügeligem Tor: in der Scheune Garben in den Bansen links und rechts, die Tenne mit Streu, Dreschflegel, Gabel und
  Rechen, Kornsäcke; im Stall Krippe und Raufe, Standwand, Schweinekoben und Hühnerstange. **Nachts liegen die Hoftiere
  sichtbar im Stall** auf ihren Plätzen (die Hühner auf der Stange; bisher verschwanden sie am Stalltor). Die offene
  Schmiede ist überdacht und zählt als drinnen (kein Regen), ihre Ziele bleiben von draußen anwählbar; neu sind
  Schleifstein mit Kurbel, Bank, Eisenstangen und Hufeisen.
- **Kirche statt Kapelle** (`dorf/dorf.js`, `baueKirche`): romanische Chorturmkirche aus Bruchstein. Saal 7,6 × 12 m,
  6 m Mauerhöhe, Mauern 0,75 m stark; Chorturm 5,4 m im Geviert und 16 m hoch mit gekuppelten Schallöffnungen und
  Zeltdach; halbrunde Apsis; Rundbogenfenster hoch in der Wand; Rundbogenportal im Westen mit zweiflügeliger Tür und
  Bogenfeld; Eckquader. Innen: Kalkputz, gemalter Sockel als Vorhang, ockerfarbenes Band, Weihekreuze, flache
  Balkendecke, steinerne Mauerbank zum Sitzen (kein Gestühl), Taufstein am Eingang, Triumphbogen mit Triumphbalken und
  Triumphkreuz, der Chor zwei Stufen höher, Blockaltar mit Tuch, Vorderbehang, Kreuz und zwei Kerzen, die Halbkuppel der
  Apsis blau ausgemalt. Das Glockenseil hängt jetzt im Chor („Glocke läuten“ dort), die Glocke hängt sichtbar in der
  Glockenstube und klingt vom Turm; der Abendgesang kommt aus dem Saal. „Kapelle“ heißt in Texten, Kodex, Aufträgen und
  Einstellungen jetzt „Kirche“.
- **Äcker** (`daten/dorfflur.js`, `erweiterungen/dorfflur.js`): Flechtzaun um die ganze Flur mit einem Tor an jeder Seite
  (Ost- und Westtor auf einer Linie quer über die Flur; er hält Figur und Pferd auf). Jahreslauf nach Vorgabe: im Frühling Keimlinge und etwas Grün, im Sommer hohes
  grünes, wachsendes Getreide (Roggen bis 1,15 m), im Herbst reifes gelbes Korn, kurz vor dem Winter geerntet (Stoppeln
  und Garbenhocken), im Winter kahle Erde. Ränder glatt wie seit M4.
- **Gasthof** (`src/gasthaus/`, `erweiterungen/gasthaus.js`, `config/gasthaus.js`, `daten/gasthaus*.js`): das Gasthaus
  der Gasthaus-Sitzung (Nebenzweig `gasthaus`, Stand G3, Commit 459e01d) nach deren Einbauanleitung, am vorgeschlagenen
  Platz am Westrand des Weilers (Tür nach Süden) mit einem Weg von der Dorfstraße. Unten Bruchstein, oben Fachwerk,
  Kranz über der Tür, Vorplatz mit Bänken, Fässern, Anbindebalken und Tränke. Drinnen: Tür mit Zugring und Fallriegel,
  Bestellen und Bezahlen am Schanktisch (Bier, Met, Wein, Brot, Eintopf, Käse, Fisch für 1 bis 3 Pfennige), der Wirt
  zapft und gießt, die Magd bringt den Eintopf, Gäste essen, reden, lachen und stoßen an; Herdfeuer mit Funken,
  Gemurmel, Obergeschoss mit Strohlagern; neun Kodex-Einträge.
- **Feiern** (neue Erweiterung `gasthausfeier`): an jedem zweiten Abend (19 bis 23:30 Uhr) und zum Erntefest. Wer in die
  Nähe kommt, erfährt den Anlass (Hochzeit, Kindtaufe, Heimkehr eines Fuhrmanns …); das Gemurmel ist lauter, es wird oft
  gelacht und angestoßen. Am Schanktisch: „Eine Runde ausgeben“ (4 Pfennige, Ruf im Dorf +2, einmal je Feier).
- **Leistung**: Alle Läden und die Türen in üblicher Größe liegen in je einem gemeinsamen Netz; ein Innenraum ist von
  draußen nur zu sehen, wenn seine Tür oder ein Laden offen ist oder die Figur dicht am Haus steht. Im Dorfnetz sind es
  so 39 statt 34 Zeichenaufrufe (ohne diese Maßnahmen wären es 60).

**Zweck im Spiel**
- Häuser: Entdecken; der Hausrat zeigt, wer dort wohnt und arbeitet (die Bewohner kommen mit M8). Truhen und Betten.
- Stall: Man sieht, wo die Tiere nachts sind.
- Kirche: Glocke läuten, auf der Mauerbank rasten, Ort für spätere Feste und Aufträge.
- Äcker: Die Jahreszeit ist auf einen Blick zu sehen; Zaun und Tore lenken die Wege.
- Gasthof: Pfennige ausgeben für Essen und Trinken (satt, schneller erholt), ein Ort zum Sitzen und Zuhören.
- Feiern: Ruf im Dorf gegen Pfennige; Anlass, abends ins Gasthaus zu gehen.

**Entscheidungen** (änderbar)
- Gasthof: kein eigener Neubau, sondern das fertige Gasthaus der Gasthaus-Sitzung (G3), damit es nicht zwei
  verschiedene Gasthäuser gibt. Die Dateien sind unverändert übernommen; die Einhängestelle `registriereInnen` ist von
  Hand eingesetzt, weil sich `dorf/dorf.js` seit G3 geändert hat. Standort wie vorgeschlagen; den dort genannten
  „Platz an der Dorfstraße“ habe ich nicht gewählt, weil er den Umbau des Dorfkerns verlangt hätte.
- Kirche: Chorturmkirche (in Teilen des Reichs verbreitet, auch in Hessen) statt Westturm. Die Kennung bleibt
  „kapelle“ (Spielstände, Aufträge). Die Kirche steht 1,6 m weiter östlich (Platz für Turm und Apsis); ein Zaun ist
  dafür versetzt. Die Apsis lässt sich nicht betreten (der Bogen ist gesperrt, der Altar steht davor).
- Winter auf den Äckern kahl, auch beim Wintergetreide (Vorgabe); die Abweichung steht im Kodex.
- Feiern an jedem zweiten Abend; die Runde kostet 4 Pfennige und bringt 2 Punkte Ruf (`CONFIG.feier`).
- Alle Hoftiere teilen sich den einen Stall (Kodex „Scheune und Stall“ vermerkt das als ungeprüft).
- Musik: keine. Eine frei lizenzierte Aufnahme ließe sich ohne Netzfreigabe nicht abrufen, und der Musikausbau ist
  ausgeschlossen; der Gesang aus der Kirche bleibt.
- Die Obergrenze der Kodex-Einträge im Test steigt von 60 auf 90 (neu: Hausrat, Scheune und Stall, Feiern, neun
  Einträge des Gasthauses; weitere folgen).

**Historisches**
- Kirche (Rekonstruktion): Chorturmkirchen mit Verbreitungsschwerpunkten u. a. in Mittelhessen, Thüringen und südlich
  von München (Bachmann, nach dewiki „Chorturm“); festes Gemeindegestühl setzt sich erst gegen Ende des Mittelalters
  durch (Leseprobe „Das Kirchengestühl im Wandel der Zeit“). Weihekreuze, Triumphkreuz, Taufstein, Ausmalung: als
  verbreitete Formen angenommen, im Einzelnen ungeprüft.
- Hausrat (Rekonstruktion): Webgewichte bis ins 12. Jahrhundert häufig, danach liegender Trittwebstuhl; das Spinnrad
  erst im späten 13. Jahrhundert fassbar (Jahreszahl ungeprüft).
- Dorfgasthaus um 1200 (Auftrag 4.8): Wirtshäuser gibt es seit dem Hochmittelalter wieder, zuerst an größeren Orten und
  an Straßen (Kümin, von der Gasthaus-Sitzung gelesen). Im bayerischen Recht ist die Taverne ein herrschaftlich
  verliehenes Gast- und Schankrecht; das Wort „tauernari“ (Tavernenwirt) ist für Regensburg im 12. Jahrhundert bezeugt
  (Bayerisches Wörterbuch, Trefferauszug); eine Ortsstudie findet in frühen Freisinger Quellen Mühlen, aber keine
  Tafernen (Mooseder, Amperland 1986, Trefferauszug). Ein Gasthaus in einem so kleinen Weiler wäre also selten; der
  Kodex des Gasthauses sagt das. Fundstellen: `experiment/notizen/kodex-quellen.md`.

**Tests**: neue Datei `tests/x-haeuser.mjs` (27 Prüfungen): alle Gebäude begehbar (Tür, Tor, drinnen), Schmiede
drinnen und offen, Hausrat als Hindernis, Innenräume nur in der Nähe, Tiere nachts im Stall, Kirche (Maße, Chor als
Innenraum, Seil im Chor, Glocke im Turm, über die Stufen in den Chor, „Glocke läuten“, Mauerbank), Äcker (Zaun, Tor,
fünf Stände im Jahreslauf), Gasthaus (drinnen, Bestellen, Bezahlen, Bedienen), Feier (Anlass, Gemurmel, Lachen, eine
Runde gegen Pfennige und Ruf, nur einmal), Zeichenaufrufe in der Dorfmitte, keine Konsolenfehler. Angepasst, weil sich
das Verhalten bewusst geändert hat: `x-dorf-optik` (Zahl der Ziele, Netze, Feuer und Zeichenaufrufe samt Zuwachs aus M5
und M6, Jahreslauf der Äcker), `stufe4a` (Kirche, alle Gebäude begehbar), `x-tiere` (im Stall heißt jetzt Zustand
„stall“ statt unsichtbar), `x-kodex` (Obergrenze 90), Beschriftungen in `x-taetigkeiten`, `x-klang`, `x-kodex`.
Vollständiger Testlauf (`npm test`): 26 von 27 Läufen bestanden, 990 von 992 Prüfungen. Gescheitert ist nur
`stufe1` (159 von 161): Die Sprint-Strecke des Tests (z = 200, von Westen) lief in den neuen Flurzaun. Behoben mit
einem Ost- und einem Westtor auf dieser Linie; danach mit dem endgültigen Stand `stufe1` 161 von 161, `x-haeuser`
27 von 27 und `x-dorf-optik` 31 von 31.

**Ungeprüft**: alles auf dem iPad, vor allem die Bildrate im Dorf und im Gastraum; die Geräusche des Gasthauses (im
Programm erzeugt, von niemandem angehört); wie die Innenräume bei Nacht wirken.

**Grenzen**: In den Häusern wohnt noch niemand (M8). Die Apsis ist nicht betretbar. Die Rinder im Stall stehen statt
zu liegen (das Liegen kennt nur die einfache Tierform). Zu den Feiern kommen keine zusätzlichen Gäste, es wird nur
lauter. Der Zaun der Flur stellt sich als grobes Hindernis in Stücken von etwa 6 m in den Weg.
