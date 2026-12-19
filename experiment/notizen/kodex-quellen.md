# Kodex: Fundstellen und Stand der Prüfung (Etappe E7)

Stand 2026-12-17. Im Spiel selbst steht je Eintrag nur der Quellenstatus; Zitate, Titel und Seitenzahlen gibt es dort
nicht. Diese Datei nennt, was zu den Angaben gefunden wurde.

## Grenze dieser Prüfung

Die Websuche der Sitzung liefert Trefferlisten mit Zusammenfassungen und kurzen Auszügen. **Keine der Seiten ließ sich
selbst öffnen und lesen:** Der Abruf scheiterte bei allen fünf versuchten Adressen, weil die Rechner außerhalb der
Netzfreigabe der Sitzung liegen (`hls-dhs-dss.ch`, `journals.ub.uni-heidelberg.de`, `www.tu-chemnitz.de`,
`www.babs.admin.ch`, `westfalen.museum-digital.de`). Nach der Regel der Etappe („gesichert“ nur, wenn eine seriöse
Fundstelle die Angabe ausdrücklich stützt; was nur aus Trefferzusammenfassungen bekannt ist, bleibt „ungeprüft“) trägt
deshalb **kein Eintrag den Status „gesichert“**. Die Spalte „Auszug“ gibt wieder, was die Suche aus der Seite
anführte; das ist ein Hinweis, wo nachzulesen ist, kein Beleg.

Zum Nachprüfen wären freizugeben: `hls-dhs-dss.ch`, `journals.ub.uni-heidelberg.de`, `books.ub.uni-heidelberg.de`,
`www.lwl.org`, `westfalen.museum-digital.de`, `www.babs.admin.ch`, `www.tu-chemnitz.de`, `www.khm.at`,
`www.metmuseum.org`, `publikationen.ub.uni-frankfurt.de`, `uni-regensburg.de`, `static.uni-graz.at`. Danach ließe sich
für die mit ◆ markierten Zeilen der Status auf „gesichert“ heben (nur das Feld `status` in `src/daten/kodex.js`).

## Vergabe des Status

- **erfunden** (14): der Weiler, seine Bewohner und ihre Namen sowie reine Spielregeln (Ausdauer, Schwimmen, Ruf,
  geraffte Jahreszeiten, Schnee, Eis, Kälte, Nacht, Feuer und Rauch, Abspringen, Pfiff und Strick, der Kodex selbst).
- **Rekonstruktion** (4): Kapelle, Pfostenbau, Herd ohne Schornstein, Glockenzeiten (Annahmen der Etappen E1 und E5).
- **umstritten** (2): Waffenrock mit Kreuz und Nasalhelm/Topfhelm, beide so von der `CLAUDE.md` vorgegeben
  (Datierung uneinheitlich); die Suche stützt das (Angabe 1244 nur aus einer Fundstelle; Helmformen um 1180 bis 1240).
- **ungeprüft** (40): alles Übrige.

## Fundstellen (nur Trefferauszüge gelesen)

| Eintrag | Angabe im Kodex | Fundstelle | Auszug der Suche |
| --- | --- | --- | --- |
| flur ◆ | Wölbäcker: lang, schmal, zur Mitte aufgewölbt; Entstehung verschieden erklärt | LWL, „Mittelalterliche Landwirtschaft“: `https://www.lwl.org/westfalen-regional-download/PDF/056n_Mittelalt_Landwirtschaft.pdf` | „eine lange schmale, zur Mitte hin aufgewölbte Ackerflur, die vor allem im Mittelalter üblich war“; die Erklärung durch den Pflug gilt dort als umstritten |
| flur ◆ | Wechsel von Sommergetreide, Wintergetreide und Brache | Nachrichtenblatt der Denkmalpflege Baden-Württemberg: `https://journals.ub.uni-heidelberg.de/index.php/nbdpfbw/article/view/80383/74415` | Dreizelgenwirtschaft als „Wechsel von Sommergetreide, Wintergetreide und Brache“ |
| pfostenbau ◆ | Pfostenbau im ländlichen Hausbau, Ständerbau setzt sich erst später durch | P. Donat in „Germania“: `https://journals.ub.uni-heidelberg.de/index.php/germania/article/view/57501/48828`; Speckmann, Ländlicher Hausbau in Westfalen: `https://books.ub.uni-heidelberg.de/propylaeum/catalog/view/1236/2116/103875` | Übergang beginnt im 11. Jh. und ist etwa im 14. Jh. abgeschlossen; in Mittel- und Süddeutschland Ständerbau auf dem Land erst ab dem 14. Jh. Zu Flechtwerk und Lehm kein Auszug |
| herdstelle | offene Herdstelle, kein Schornstein; Rauchabzug nicht erhalten | Mitt. der DGAMN: `https://journals.ub.uni-heidelberg.de/index.php/mitt-dgamn/article/view/17698/11511`, `…/17700/11513` | wie der Rauch über das Dach geführt wurde, sei „aus dem überkommenen Baubestand nicht mehr“ zu ersehen (bezieht sich auf späteren Baubestand) |
| fensterladen ◆ | Glas selten und teuer, Läden als Verschluss | Merkblatt „Fenster“ des Schweizer Bundesamts für Bevölkerungsschutz: `https://www.babs.admin.ch/dam/de/sd-web/N8s4H786EUPH/fenster_merkblatt-de.pdf`; Basler Archäologie: `https://emono.unibas.ch/sonderpublikationen-abbs/catalog/download/105/198/1531?inline=1` | Holzläden, daneben Pergament, geöltes Leinen, Tierblasen; Glas als Luxus |
| kugeltopf ◆ | Kugeltopf: Kochgefäß mit rundem Boden | Museumsdatenbank Westfalen: `https://westfalen.museum-digital.de/pdf/object/26258.pdf?lang=de`, `…/12743.pdf`; Kulturerbe Niedersachsen: `https://kulturerbe.niedersachsen.de/objekt/record_kuniweb_1335252/` | „kugelförmige Gefäßkörper mit rundem Boden“; „Kochtopf, Aufbewahrungsgefäß“; in Westfalen bis um 1200, seltener im 13. Jh. |
| kienspan | Kienspan als Licht der einfachen Leute | Universität Heidelberg: `https://books.ub.uni-heidelberg.de/heibooks/catalog/view/67/58/411`; wissenschaft.de: `https://www.wissenschaft.de/artikel/das-finstere-mittelalter` | harzreiches Kiefernholz in Spänen; Halter aus Ton („Maulaffen“) erst ab dem 13./14. Jh. belegt, erhaltene Halter meist neuzeitlich: Form im Spiel deshalb als Annahme vermerkt |
| pfennig ◆ | Pfennig als Silbermünze, regionale Pfennige | Historisches Lexikon der Schweiz, „Pfennig“: `https://hls-dhs-dss.ch/de/articles/013673/2010-09-28/`; Deutsche Bundesbank, „Münzen des europäischen Mittelalters“: `https://bundesbank.de/resource/blob/607726/8142766afebec83629d002c80b0798ee/mL/muenzen-des-europaeischen-mittelalters-data.pdf` | Pfennig (Denar) als einzige geprägte Münze; dünne einseitige Pfennige; „regionale Pfennige“ seit dem späten 12. Jh. |
| waffenrock | Ritterorden 1198/1199, weißer Mantel mit schwarzem Kreuz; Waffenrock ab 1244 | TU Chemnitz: `https://www.tu-chemnitz.de/monsax/klosterleben/kl_orden/or_deutsch.html`; `https://www.worldhistory.org/trans/de/1-17154/deutschritter/` | weißer Mantel mit schwarzem Kreuz; Ritterregel ab 1198, 1199 bestätigt; „1244“ nur in der zweiten, nicht wissenschaftlichen Fundstelle |
| helm | Nasalhelm bis etwa 1250, geschlossene Formen ab Ende 12. Jh. | Kunsthistorisches Museum Wien: `https://khm.at/de/object/372805`; Metropolitan Museum: `https://www.metmuseum.org/art/collection/search/810947`, `https://www.metmuseum.org/TOAH/hd/afas13/hd_afas13.htm` | Museumsstücke datiert Mitte 11.–12. Jh. bzw. Ende 12. bis Anfang 13. Jh.; die Laufzeit „bis etwa 1250“ und „um 1180“ nur aus Wikipedia |
| kotte | Bruche und einzelne Beinlinge | keine Fundstelle aus Museum oder Hochschule; nur Händler und ein Vortragsskript | bleibt ungeprüft |
| schuhe ◆ | Wendeschuh: auf links genäht, dann gewendet | Archäologie in Westfalen-Lippe: `https://journals.ub.uni-heidelberg.de/index.php/aiw/article/view/91429/86180` | Wendetechnik habe „ca. 1000 Jahre lang die praktisch einzige Art der Schuhherstellung“ dargestellt |
| leute ◆ | Familiennamen zuerst in Städten ab dem 12. Jh., auf dem Land viel später | Universität Frankfurt: `https://publikationen.ub.uni-frankfurt.de/opus4/files/65134/GB17.18.1.10.pdf`; Universität Regensburg: `https://uni-regensburg.de/assets/forschung/forschergruppe-namen/Beier_FamN_nach_Landschaften_Ethnien.pdf` | Ausbreitung in den Städten ab dem 12. Jh.; auf dem Land teils erst im 17./18. Jh. Die Gebräuchlichkeit der neun Namen um 1200 wurde nicht nachgeschlagen |
| brot | Roggenbrot und Getreidebrei; Bauernkost schlecht überliefert | Universität Graz (Handzettel): `https://static.uni-graz.at/fileadmin/projekte/science-ink/scienceInkFolge4HandzettelKultur.pdf`; M. Rösch, „Alles nur Roggen?“: `https://books.ub.uni-heidelberg.de/propylaeum/catalog/view/751/1237/90862` | Brei und Grütze, Hülsenfrüchte, Gemüse, selten Fleisch; kaum direkte Belege für die Bauernküche |
| bienen ◆ | Körbe und Klotzbeuten, Zeidlerei, Honig einziges Süßmittel, Wachs für Kerzen | Historisches Lexikon der Schweiz, „Bienenzucht“: `https://hls-dhs-dss.ch/de/articles/013950/2011-03-09/` | Körbe „aus Bast, Weideruten oder Stroh“ und ausgehöhlte Stämme; Honig „bis um 1400 einziger Süssstoff“. Für Strohkörbe im 12. Jh. kein eigener Beleg |
| krautgarten | Kohl, Lauch, Rüben, Erbsen; Gartenbohne erst nach 1492 | Universität Freiburg (Schweiz): `https://www.unifr.ch/news/de/2350/`; zur Gartenbohne die Fundstelle aus E5 (bmluk.gv.at) | Erbsen, Rüben, Kohl und Lauch auf dem Speiseplan |
| schmiede | Hufeisen im Hochmittelalter | Museumsdatenbank Westfalen: `https://westfalen.museum-digital.de/pdf/object/26496.pdf?lang=de`; `https://archiv.ub.uni-heidelberg.de/artdok/id/eprint/699/contents` | Wellenrandhufeisen des 11. bis 13. Jh. als Bodenfunde |
| feuerschlagen | Feuerstahl, Feuerstein, Zunder | Naturhistorisches Museum Wien (Annalen): `https://www.zobodat.at/pdf/ANNA_120A_0503-0511.pdf` | Stahl als Funkenspender, Stein, Zunder als Funkenfänger; Warnung: viele „mittelalterliche“ Feuerstähle sind jünger |
| kapelle | Saalkirche mit Apsis oder Rechteckchor | `https://books.ub.uni-heidelberg.de/propylaeum/catalog/view/587/939/87490` | Dorfkirchen als „einfache Saalkirche mit östlich anschließendem Chor“, dort bevorzugt Rechteckchor; Glockenaufsatz „später“. Glockenträger um 1200 nicht belegt gefunden |
| glocke | Läutezeiten | Historisches Lexikon der Schweiz, „Glocken“: `https://hls-dhs-dss.ch/de/articles/012814/2006-12-28/` | kein Auszug zur Frage, seit wann morgens und abends geläutet wird. Zum Abendgesang (Salve Regina) nur Trefferauszüge einer Websuche, nicht geöffnet (`https://www.newadvent.org/cathen/13409a.htm`, `https://en.wikipedia.org/wiki/Salve_Regina`): Prozessionsgesang in Cluny um 1135, bei Zisterziensern und Dominikanern erst im 13. Jh. täglich; für eine Dorfkapelle kein Beleg, im Eintrag als Annahme vermerkt |
| gangarten | Viertakt, Zweitakt, Dreitakt mit Schwebephase | Vetmeduni Wien: `https://phaidra.vetmeduni.ac.at/api/object/o:170/get`; LMU München (Dissertation): `https://edoc.ub.uni-muenchen.de/25803/1/Reitzenstein_Caroline.pdf` | Schritt im Viertakt ohne Schwebephase, Trab als Zweitakt der diagonalen Beinpaare; der schnelle Renngalopp ist ein Viertakt |
| sattel | hoher Vorder- und Hinterzwiesel um 1200 | keine passende Fundstelle (die Treffer betrafen jüngere Sättel) | bleibt ungeprüft |

## Nicht nachgeschlagen

Steinhaus auf dem Land, Furt in Ortsnamen, Dorflinde als Versammlungs- und Gerichtsort, Leiter, Bett, Truhe, Backofen,
Mühlespiel (Alter, Name, Spielgerät), Fischarten und Fischrechte (zu den Arten siehe `src/daten/taetigkeiten.js`),
Brunnen, Fackel, Äpfel, Mantel und Kapuze, Kettenhemd und Gambeson, Tracht der Bewohner (siehe Etappe E10), Reitpferd,
Zaum, Baumarten und Waldnutzung, Teich, Fährtenbilder, Jagdrecht, Hase, Fuchs, Kaninchen und Fasan, Größe und Farbe
des Viehs, Vogelarten, Tageseinteilung ohne Uhr, Gewitter, der Stand des Knappen.

Nachtrag der Gegenprüfung (Etappe Z), jeweils nur Trefferauszüge einer Websuche, nicht geöffnet: Eis (klares, dunkles Eis
trägt besser als weißes Schneeeis: `https://www.wetterdienst.de/Deutschlandwetter/Thema_des_Tages/6442/sicher-auf-dem-eis`)
und Wald (Fichte von Natur aus vor allem in kühlen Berglagen, breiter Anbau erst seit dem 18. Jh.:
`https://www.bpb.de/apuz/260676/kleine-mitteleuropaeische-wald-und-forstgeschichte`,
`https://www.waldwissen.net/de/lebensraum-wald/baeume-und-waldpflanzen/nadelbaeume/die-fichte-baum-des-jahres-2017`).
Beide Einträge nennen die Abweichung, der Status bleibt unverändert.

## Gasthaus (Nebenzweig gasthaus)

Neun Einträge in `src/daten/gasthaus-kodex.js`. Im Volltext gelesen sind nur die beiden Aufsätze von Beat Kümin
(`warwick.ac.uk`); die übrigen Angaben stützen sich auf Trefferauszüge einer Websuche oder sind nicht nachgeschlagen.
Die vollständige Abweichungstabelle steht in `gasthaus/BERICHT-G1.md` und `gasthaus/vorschau/gasthaus-standbilder.pdf`.

| Eintrag | Angabe | Fundstelle | Auszug |
|---|---|---|---|
| gasthaus | Wirtshäuser seit dem Hochmittelalter, zuerst an größeren Orten und an Straßen | B. Kümin, Essen und Trinken unterwegs, Wege und Geschichte 2013/1 (gelesen): `https://warwick.ac.uk/fac/arts/history/people/staff_index/bkumin/impact/wege_und_geschichte_et_bk_2013_published.pdf` | Gastgewerbe „seit dem Hochmittelalter neu aufgebaut“; Wirtschaftsrecht „an jedem grösseren Ort sowie entlang der Verkehrsachsen“ |
| hauszeichen | Zweige, Kränze, Schilder als Zeichen des Ausschanks | wie oben (gelesen); Dissertation über Wirtshausschilder, Universität Leiden (nur Trefferauszug): `https://scholarlypublications.universiteitleiden.nl/access/item%3A2867842/download` | „Zur Identifikation dienten ausgehängte Zweige, Kränze und Schilder“ (ohne Zeitangabe) |
| schanktisch | keine feste Theke, Ausschank vom Fass an den Tisch | B. Kümin, Das Wirtshaus als sozialer Ort (gelesen; Alpenraum 1450 bis 1600): `https://warwick.ac.uk/fac/arts/history/people/staff_index/bkumin/essays/6_kmin_beat_das_wirtshaus_als_sozialer_ort.pdf` | Das Schankpersonal füllte aus Fässern Kannen und stellte sie auf den Tisch, „Tresen kamen erst viel später auf“ (für 1200 erst recht) |
| gefaesse | Becher aus Holz und Ton, Glas selten | wie oben (gelesen); Th. Küntzel, Stadtwüstung Celle, NNU 80 (2011), nur Trefferauszug: `https://journals.ub.uni-heidelberg.de/index.php/nnu/article/view/69558/62905` | Holz-, Ton- oder Zinnbecher, Gläser nur in gehobenen städtischen Häusern; in Celle mehrere Rippenbecher aus Waldglas |
| hornfenster | Horn, Pergament, geöltes Leinen statt Glas | Universität Basel (nur Trefferauszug): `https://emono.unibas.ch/sonderpublikationen-abbs/catalog/download/105/198/1531?inline=1` | Fensterverschlüsse bis in die Neuzeit auch aus geölter Leinwand, Pergament, Blase oder Horn |
| herdfeuer | offener Herd ohne Schornstein | Heizen auf Burgen (nur Trefferauszug): `https://www.zeitensprung.de/Wie_heizte_man_auf_Burgen.pdf` | gemauerte Kamine vor dem ausgehenden 12. Jh. selten |
| riegel | Zugring außen, Fallriegel innen | Romanischer Türzieher, Museum Halle (nur Trefferauszug): `https://st.museum-digital.de/pdf/object/13315.pdf?lang=de` | Türzieher an Kirchenportalen des 12. Jh.; die Form an einem Wirtshaus ist eine Annahme |
| getraenke, preise | Bier, Met und Wein; Preise | nicht nachgeschlagen | ungeprüft bzw. Spielwerte |

## Etappe M6: Kirche, Hausrat, Scheune und Stall

| Eintrag | Angabe | Fundstelle | Stand |
|---|---|---|---|
| kapelle (Die Kirche) | Chorturmkirchen: Turm über dem Chor; Verbreitungsschwerpunkte u. a. Mittelhessen, Thüringen/Südsachsen-Anhalt, südlich von München (nach E. Bachmann) | `https://dewiki.de/Lexikon/Chorturm`; Saarland-Studie (Trefferauszug): `https://digital.sulb.uni-saarland.de/viewer/fullscreen/1655724975/166/` | nur Trefferauszüge einer Websuche |
| kapelle (Die Kirche) | Saalkirchen mit Apsis, Westturm oder Chorturm; Rundbogenfenster, Lisenen | `https://wikiwand.com/de/articles/Chorturmkirche_(Sylbitz)`, `https://wikiwand.com/de/articles/Dorfkirche_Wusterwitz` | Trefferauszüge; Beispiele, keine Übersicht für 1200 |
| kapelle (Die Kirche) | festes Gemeindegestühl erst gegen Ende des 15. Jh. verbreitet (in der Forschung als verallgemeinernd eingeschätzt), Wandbank als eigene Form | Leseprobe „Das Kirchengestühl im Wandel der Zeit“: `https://medialibrary.reichert-verlag.de/media/pdf/9783752003291_sample.pdf`; `https://www.wikipedia.org/wiki/Bench_table` | Trefferauszüge |
| hausrat | Webgewichte in Siedlungen des 6. bis 12. Jh. häufig, nach 1200 verschwunden (liegender Webstuhl); Trittwebstuhl im 11. Jh. genannt, Braunschweiger Funde 1. Hälfte 13. Jh. | Archäologische Informationen (Trefferauszüge): `https://journals.ub.uni-heidelberg.de/index.php/arch-inf/article/view/19790/13585`, `https://journals.ub.uni-heidelberg.de/index.php/nbdpfbw/article/view/11661/5514` | Trefferauszüge |
| hausrat | Spinnrad in Speyer bezeugt (Jahr im Auszug nicht sichtbar), stärkere Verbreitung erst im 16. Jh. | Schwäbische Heimat (Trefferauszug): `https://journals.wlb-stuttgart.de/index.php/sh/article/download/7063/6948/13101` | Jahreszahl ungeprüft; im Kodex nur „spätes 13. Jahrhundert“ |
| scheune | gemeinsamer Stall für Rinder, Schweine, Schafe und Hühner | nicht nachgeschlagen | ungeprüft (Abweichung im Kodex) |
| gasthaus (Auftrag 4.8) | Taverne im bayerischen Recht: herrschaftlich verliehenes Gast-, Schank- und Herbergsrecht; „tauernari“ in Regensburg im 12. Jh. | Bayerisches Wörterbuch (Trefferauszug): `https://publikationen.badw.de/de/bwb/a/3.1405.pdf` | Trefferauszug; Wortbeleg, kein Dorfgasthaus |
| gasthaus (Auftrag 4.8) | in frühen Freisinger und Klosterquellen des Münchner Westens Mühlen, aber keine Tafernen oder Schänken | Mooseder/Laturell, Amperland 22 (1986) (Trefferauszug): `https://www.zeitschrift-amperland.de/wp-content/uploads/2025/08/1986-22_229_Mooseder_Laturell__rechtliche_allgemeine_Entwicklung_Tafernwirtschaften.pdf` | Trefferauszug; regionale Ortsstudie |
| feier | Zutrinken und gemeinsames Zechen | nicht nachgeschlagen | allgemein angenommen; Anlässe und Regel erfunden |

## Etappe M7: Geld, Räuber, Wache

| Eintrag | Angabe | Fundstelle | Stand |
| --- | --- | --- | --- |
| pfennig | um 1200 der Pfennig (Denar) als einzige deutsche Silbermünze | `https://de.wikipedia.org/wiki/Pfennig` (Trefferauszug, 18.12.2026) | ungeprüft (Seite nicht geöffnet) |
| pfennig | Brakteaten der Stauferzeit (1138–1254), dünn, einseitig, regional begrenzter Umlauf (Hessen, Thüringen) | Deutsche Bundesbank, Geldmuseum, „Brakteaten der Stauferzeit“ (bundesbank.de, Trefferauszug, 18.12.2026) | ungeprüft (Seite nicht geöffnet) |
| pfennig | Kaufkraft um 1000: zwei Hühner, ein Pfund Wachs oder 30 Pfund Roggenbrot je Pfennig; Pflugschar 4, Jungrind 12, Ochse 60, Pferd 156 Pfennige | Historisches Museum Frankfurt, Sammlungseintrag Denar 983–1002, `https://www.historisches-museum-frankfurt.de/iart/os-download-object/28333` (Trefferauszug, 18.12.2026) | ungeprüft (Seite nicht geöffnet; gilt für die Zeit um 1000) |
| pfennig | Preise im Spiel (Brot 1–2, Axt 12 Pfennige) | Spielwerte | Abweichung im Kodex |
| raeuber | Landfriede Friedrichs I. 1152 für das ganze Reich | `https://en.wikipedia.org/wiki/Landfriede`; Avalon Project, „Peace of the Land Established by Frederick Barbarossa Between 1152 and 1157 A.D.“, `https://avalon.law.yale.edu/medieval/peace.asp` (Trefferauszug, 18.12.2026) | ungeprüft (Seite nicht geöffnet) |
| raeuber | Lager, Räuber, Namen, Wegzoll als Spielregel | – | erfunden |
| wache | Nasalhelm, Speer, Mandelschild um 1200 | Vorgabe der `CLAUDE.md` (Nasalhelm bis etwa 1250 gebräuchlich) | angenommen |
| wache | Wachposten und Wächter | – | erfunden |

## Etappe M8: Alltag, Storch, Bogenschießen, Kinderspiele

| Eintrag | Angabe | Fundstelle | Stand |
| --- | --- | --- | --- |
| tagesablauf | Arbeit von Sonnenaufgang bis Sonnenuntergang, außer an Sonn- und Feiertagen | Universität Graz, Handzettel „Kultur“ (Trefferauszug): `https://static.uni-graz.at/fileadmin/projekte/science-ink/scienceInkFolge4HandzettelKultur.pdf` (18.12.2026) | Trefferauszug, ungeprüft |
| tagesablauf | Pläne, Essenszeiten, Uhrzeiten der Bewohner; Feuer im Freien nur abends und im Winter | – | erfunden bzw. Spielregel (Abweichung im Kodex) |
| storch | Nest auf Dächern und Türmen, Rückkehr im März/April, Wegzug im August | NABU, Porträt Weißstorch: `https://www.nabu.de/tiere-und-pflanzen/voegel/portraets/weissstorch/`; Land Hessen, Natureg-Steckbrief Weißstorch (natureg.hessen.de) (Trefferauszug, 18.12.2026) | ungeprüft (Seite nicht geöffnet) |
| bogenschiessen | Zweites Laterankonzil 1139, Kanon 29: Verbot, Armbrust- und Bogenschützen gegen Christen einzusetzen | `https://dewiki.de/Lexikon/Zweites_Laterankonzil`; Fordham Medieval Sourcebook, Lateran II: `https://sourcebooks.web.fordham.edu/halsall/basis/lateran2.asp` (Trefferauszug, 18.12.2026) | ungeprüft (Seite nicht geöffnet); Deutung von „ballista“ umstritten |
| bogenschiessen | Schießstände mit Erdwällen („butts“) vor allem im späteren Mittelalter in England | `https://en.wikipedia.org/wiki/Archery_butt` (18.12.2026) | Trefferauszug, ungeprüft; für das Reich um 1200 nichts gefunden |
| bogenschiessen | Scheiben mit Ringen, Leihgebühr, Preise | – | Spielregel |
| kinderspiele | Spielzeug aus Holz, Ton, Leder und Knochen; Kreisel, Puppe, Steckenpferd | Trefferauszüge: `https://ausgraeberei.de/wordpress/wp-content/uploads/2017/07/zillo_mittelalterspielzeug.pdf`, `https://www.hausarbeiten.de/document/53995` (18.12.2026) | Trefferauszüge, ungeprüft |
| kinderspiele | Verstecken, Fangen, Wettlauf im Hochmittelalter | – | kein Beleg gefunden (so im Kodex) |
| (ohne Eintrag) | Weidegatter, Dorfkatze, Hebelblasebalg in der Schmiede | nicht nachgeschlagen | allgemein angenommen |

## Etappe M9: Dickicht, Reh

| Eintrag | Angabe | Fundstelle | Stand |
| --- | --- | --- | --- |
| dickicht | Niederwälder seit dem Mittelalter genutzt; nach dem Hieb Verjüngung durch Stockausschlag | Spektrum der Wissenschaft, „Niederwälder: Die Wiederkehr der alten Wälder“: `https://www.spektrum.de/news/niederwaelder-die-wiederkehr-der-alten-waelder/1976446` (Trefferauszug, 18.12.2026) | ungeprüft (Seite nicht geöffnet) |
| dickicht | Hasel mit hoher Ausschlagkraft, im Niederwald gefördert | LWL, Westfalen Regional, „Waldnutzung“: `https://www.lwl.org/westfalen-regional-download/PDF/279_Waldnutzung.pdf` (Trefferauszug, 18.12.2026) | ungeprüft (Seite nicht geöffnet) |
| dickicht | Hasel, Schlehe, Holunder, Brombeere als heimische Sträucher | nicht nachgeschlagen | allgemein angenommen |
| dickicht | Lage, Größe, Nachwachsen nach einem Spieljahr | – | erfunden bzw. Spielregel (Abweichung im Kodex) |
| reh | in Europa das am weitesten verbreitete Schalenwild; vom Flachland bis zur Baumgrenze | Schutzgemeinschaft Deutscher Wald, Tierfaltblatt Reh: `https://www.sdw.de/fileadmin/Bundesverband/01_Dateien/Infobl%C3%A4tter/Tierfaltblatt_Reh.pdf` (Trefferauszug, 18.12.2026) | ungeprüft (Seite nicht geöffnet) |
| reh | ursprünglich in dichten Wäldern, Körperbau dazu passend | NABU, „Das Reh im Porträt“: `https://www.nabu.de/natur-und-artenwissen/saeugetiere/portraets-saeugetiere/das-reh-im-portraet` (Trefferauszug, 18.12.2026) | ungeprüft (Seite nicht geöffnet) |

## Öffnungsversuch vom 18.12.2026 (Etappe M9)

Die Fundstellen der Einträge „Der Weißstorch“, „Das Reh“, „Dickicht und Niederwald“ und „Bogenschießen“ sollten im
Volltext geprüft werden. Keine Seite ließ sich öffnen (Namensauflösung scheitert, die Rechner liegen außerhalb der
Netzfreigabe der Sitzung): `www.nabu.de`, `www.sdw.de`, `www.spektrum.de`, `www.lwl.org`, `dewiki.de`. Nach der Regel
oben tragen deshalb die Einträge der Etappen M7 bis M9, die sich nur auf Trefferauszüge stützen, den Status
„ungeprüft“: „Der Pfennig“ (vorher „gesichert“), „Der Weißstorch“ (vorher „gesichert“), „Das Reh“, „Dickicht und
Niederwald“ (beide in M9 zuerst „gesichert“), „Ein Tag im Weiler“, „Bogenschießen“ und „Kinderspiele“ (vorher
„Rekonstruktion“). Die Angaben selbst bleiben; nach einer Freigabe der Rechner lässt sich der Status anheben.

## Etappe M10: Axt

| Eintrag | Angabe | Fundstelle | Stand |
| --- | --- | --- | --- |
| axt | Beile und Äxte zum Behauen von Werkstücken, für Balken, Pfosten und Holzverbindungen | `https://dewiki.de/Lexikon/Axt` (Trefferauszug, 18.12.2026) | ungeprüft (Seite nicht geöffnet) |
| axt | Beile im mittelalterlichen Werkzeugkasten neben Sägen, Hobeln, Dechseln und Bohrern | Universitätsbibliothek Heidelberg, Propylaeum: `https://books.ub.uni-heidelberg.de/propylaeum/catalog/view/492/751/85875` (Trefferauszug, 18.12.2026) | ungeprüft (Seite nicht geöffnet) |
| axt | Beile als Werkzeug, Waffe und Hoheitssymbol | res montanarum (Trefferauszug): `https://opac.geologie.ac.at/ais312/dokumente/res-montanarum-Band-60_63_69.pdf` (18.12.2026) | ungeprüft (Seite nicht geöffnet) |
| axt | Sträucher fällen statt Bäume | – | Spielregel (Abweichung im Kodex) |

## Mega-Auftrag N3: Dorfkirche, Pfarrer, Messgewänder

Fundstellen und Status je Gegenstand: `experiment/notizen/kirche-recherche.md` (Websuche 19.12.2026, nur Trefferauszüge).

| Eintrag | Angabe im Kodex | Fundstelle | Stand |
| --- | --- | --- | --- |
| dorfkirche | Wandmalerei in Apsis, Chor und Langhaus; Reliquien im Altar (Sepulcrum); Weihekreuze | Dissertation zur Dorfkirche (Inhaltsverzeichnis): `https://macau.uni-kiel.de/servlets/MCRFileNodeServlet/dissertation_derivate_00003690//Dissertation_Brugmann.pdf`; Sepulcrum: `https://cistopedia.org/fileadmin/user_upload/lexicon/S/Sepulcrum/Definition-Sepulcrum-1.pdf` | Gattung belegt (Trefferauszug), Bildprogramm erfunden; Nische, Schranke, Leuchter, Becken, Wachsgaben ungeprüft |
| pfarrer | Person erfunden; Rolle eines Dorfpfarrers (Zehnt, Pfarracker, Einsetzung durch den Grundherrn) | keine Fundstelle in dieser Suche | erfunden (Person), Rolle allgemein bekannt, Einzelheiten ungeprüft |
| messgewaender | Albe, Amikt, Zingulum, Stola, Manipel, Kasel; Glockenkasel | Merkblatt Paramente (Kanton Aargau): `https://www.ag.ch/media/kanton-aargau/bks/kultur/denkmalpflege/bksdp-merkblatt-paramente1-babs.pdf`; Willigiskasel: `https://rlp.museum-digital.de/pdf/object/221.pdf?lang=en`; Manipel: `https://digital.ub.uni-paderborn.de/download/pdf/7338722.pdf` | Bestand belegt (Trefferauszug), Schnitt Rekonstruktion |
| messgewaender | Farben Weiß, Rot, Schwarz, Grün nach dem Kirchenjahr (Innozenz III., um 1195–1198) | `https://www.newadvent.org/cathen/04134a.htm`, `https://www.liturgicalartsjournal.com/2024/05/a-brief-history-of-liturgical-colours.html` | für Rom belegt, für ein Dorf im Reich ungeprüft |

## Mega-Auftrag N5: Choral, Messe, Kirchenjahr und die Gesänge

Fundstellen und Status je Stück: `experiment/notizen/choral-recherche.md` (Websuche 19.12.2026, nur Trefferauszüge und
Dateiköpfe der Notenquellen). Die lateinischen Texte stehen vollständig in `src/daten/musik.js` (aus den gabc-Dateien der
Quellen); die Übersetzungen im Kodex sind eigene, kurze Wiedergaben.

| Eintrag | Angabe im Kodex | Fundstelle | Stand |
| --- | --- | --- | --- |
| choral | einstimmig, acht Kirchentonarten, Vorsänger und Chor; Melodien nach Choralbüchern des 20. Jh. | allgemeiner Kenntnisstand; Quellen der Noten in `quellen/musik/LIESMICH.md` | Rekonstruktion |
| messe | Besprengung, Kyrie, Gloria, im Advent und in der Fastenzeit ohne Gloria; Osterzeit mit Alleluia und Offertorium | `choral-recherche.md` (Zuordnung nach Kyriale 1905 und Graduale) | Rekonstruktion (für das Dorf ungeprüft) |
| kirchenjahr | Advent als Beginn, Fest- und Bußzeiten; gerafftes Jahr des Spiels | `src/daten/kirche.js` (N3) | Rekonstruktion (Kalender des Spiels vorläufig) |
| gesang-asperges, gesang-vidi, gesang-kyrie, gesang-gloria, gesang-sanctus, gesang-agnus | Alter der Melodien nach der Angabe des Graduale (10. bis 12. Jh.) | Dateiköpfe der Quelle (`commentary`) | ungeprüft (nicht an Handschriften geprüft) |
| gesang-alleluia, gesang-terra | Ostermesse; eigentlich Ostertag | Graduale Straßburg 1277–1298 als späterer Beleg | ungeprüft |
| gesang-salve | wohl 11. Jh. | allgemeiner Kenntnisstand (Etappe E11) | ungeprüft |
| gesang-alma | Hartker-Antiphonar (spätes 11. Jh.), Hermann von Reichenau als Verfasser bezweifelt | Wikipedia (en) „Alma Redemptoris Mater“ | umstritten |
| gesang-ave-regina | Text in einer Handschrift des 12. Jh., Verfasser unbekannt | Catholic Encyclopedia (1907), ChoralWiki | gesichert (Text), Melodie ungeprüft |
| gesang-regina-caeli | früheste Fassung um 1200; Angabe 1030 nicht bestätigt | New Catholic Encyclopedia (encyclopedia.com); Aleteia | umstritten |
| gesang-veni | Handschriften ab dem 10. Jh.; Hrabanus Maurus unsicher | Wikipedia (en) „Veni Creator Spiritus“, encyclopedia.com | gesichert (Text), Verfasser umstritten, Melodie ungeprüft |
| gesang-ave-maris | Nachtrag des 10. Jh. in Handschriften des 9. Jh. | Wikipedia (en) „Ave maris stella“, encyclopedia.com | gesichert (Text), Melodie ungeprüft |

## Mega-Auftrag S1: Stadt Wendelsfurt

Fundstellen: `experiment/notizen/stadt-recherche.md` (Abschnitte 1 bis 21, nur Trefferauszüge) und
`experiment/notizen/stadtkirche-recherche.md`.

| Eintrag | Angabe im Kodex | Fundstelle | Stand |
| --- | --- | --- | --- |
| stadt | Stadt mit Mauer, drei Toren, Straßenmarkt, Pfarrkirche; Schultheiß und Vogt für den Stadtherrn; reale Städte um 1200 oft 1500 bis 2500 Einwohner | `stadt-recherche.md` Abschnitte 1, 9, 14 (Ableitung aus spätmittelalterlichen Zahlen) | erfunden (Ort), Größe ungeprüft |
| stadtmauer | Bruchstein, Zinnen, hölzerner überdachter Wehrgang innen auf Streben, zur Stadt offene Mauertürme, viereckige Tortürme mit Rundbogen-Durchfahrt; vielerorts um 1200 noch Wall und Palisade | `stadt-recherche.md` Abschnitte 4 und 5 | ungeprüft (Trefferauszug), meist spätere Belege |
| gassen | kein Pflaster, Lehm und Kies, offene Rinne in breiteren Gassen, Bohlen an nassen Stellen, Hühner, Schweine, Misthaufen; Pflaster erst später, Bohlenweg in Lübeck im späten 12. Jh. | `stadt-recherche.md` Abschnitte 15 (Freiburger Bächle als offene Rinne) und 16 | ungeprüft (Trefferauszug), Pflaster umstritten |
| stadtbrunnen | Ziehbrunnen zum Grundwasser mit Haspel und Kurbel, kleines Dach, Sorge der Gemeinde, Waschen am Brunnen oft verboten | `stadt-recherche.md` Abschnitte 15 und 17 | ungeprüft (Trefferauszug), regional |
| waesche | Waschen mit Aschenlauge am Bach; Leinen über Gassen erst auf Bildern des 16. Jh., um 1200 Trocknen auf Hecken, Zäunen, Wiesen, Stangen | `stadt-recherche.md` Abschnitt 17 (nur Blogs, keine Fachquelle) | umstritten; Leinen als Abweichung (ST2.1, ST5.5) |
| nachtlicht | keine Straßenbeleuchtung, Fackeln an Toren, Licht aus Läden und Türritzen, eigenes Licht unterwegs; Belege meist spätmittelalterlich | `stadt-recherche.md` Abschnitt 18 | ungeprüft (Trefferauszug), spätere Belege |
