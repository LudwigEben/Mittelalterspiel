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
