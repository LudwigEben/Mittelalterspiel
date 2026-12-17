// Inhalt der PDF und des Berichts (Etappe G1): Abweichungstabelle, Fundstellen, Prüfdurchgänge.
// Status: „gesichert“ nur, wo eine Fundstelle gelesen wurde und die Angabe ausdrücklich stützt. Gelesen sind die
// beiden Aufsätze von Beat Kümin [5] und [11] (warwick.ac.uk). Die Heidelberger Aufsätze [1] bis [4] sperrt der Server
// mit einer Abfrage gegen automatische Zugriffe (Anubis); von ihnen sind nur die Zusammenfassungen der Websuche
// gelesen, ebenso von [6] bis [10].

export const FUNDSTELLEN = [
  { nr: 1, text: 'Germania (Aufsatz zu Fachwerkbauten): Fachwerkbauten aus Esslingen und Villingen ins 12. Jh. datiert (laut Suchtreffer, Volltext nicht gelesen)', url: 'https://journals.ub.uni-heidelberg.de/index.php/germania/article/view/57501/48828' },
  { nr: 2, text: 'Mitteilungen der DGAMN: Ständerbau im ländlichen Hausbau der Mittelgebirge erst seit dem 14. Jh. durchgesetzt; Anfänge des Fachwerks im 11./12. Jh. gesucht (laut Suchtreffer)', url: 'https://journals.ub.uni-heidelberg.de/index.php/mitt-dgamn/article/view/17131/10947' },
  { nr: 3, text: 'H.-G. Stephan, Alltagskeramik der Waldglashütte Steimcke I (Bramwald), NNU 64 (1995) S. 33–92: Haushaltskeramik der ersten Hälfte des 13. Jh., rote, gelbe und graue Irdenware, Vorformen des Steinzeugs (laut Suchtreffer)', url: 'https://journals.ub.uni-heidelberg.de/index.php/nnu/article/view/48737/42080' },
  { nr: 4, text: 'Th. Küntzel, Archäologische Untersuchungen in der Stadtwüstung Celle, NNU 80 (2011): Glasfunde, darunter mehrere Rippenbecher aus Waldglas; Verlegung der Stadt 1292 (laut Suchtreffer)', url: 'https://journals.ub.uni-heidelberg.de/index.php/nnu/article/view/69558/62905' },
  { nr: 5, text: 'B. Kümin, Das Wirtshaus als sozialer Ort (gelesen; behandelt den Alpenraum um 1450–1600, nicht das 12./13. Jh.): Aus Fässern füllte das Schankpersonal geeichte Kannen und stellte sie den Gästen auf den Tisch, „Tresen kamen erst viel später auf“; getrunken wurde aus Holz-, Ton- oder Zinnbechern, aus Gläsern nur in gehobenen städtischen Häusern; Anm. 244: Straußwirtschaft, durch einen aufgehängten Strauß aus Zweigen kenntlich', url: 'https://warwick.ac.uk/fac/arts/history/people/staff_index/bkumin/essays/6_kmin_beat_das_wirtshaus_als_sozialer_ort.pdf' },
  { nr: 6, text: 'Dissertation über Wirtshausschilder (Universität Leiden): Büsche, Kränze und Sträuße aus Laub als frühe Zeichen eines Ausschanks; später Tafeln und Stangen mit Gegenständen (laut Suchtreffer)', url: 'https://scholarlypublications.universiteitleiden.nl/access/item%3A2867842/download' },
  { nr: 7, text: 'Fensterverschlüsse bis in die Neuzeit auch aus geölter Leinwand, Pergament, Blase oder Horn; Glas an Bürgerhäusern erst spät (Basler und Paderborner Arbeiten, laut Suchtreffer)', url: 'https://emono.unibas.ch/sonderpublikationen-abbs/catalog/download/105/198/1531?inline=1' },
  { nr: 8, text: 'Heizen auf Burgen: gemauerte Kamine vor dem ausgehenden 12. Jh. selten; Kamine in den Pfalzen Gelnhausen und Wimpfen, Burg Münzenberg (laut Suchtreffer)', url: 'https://www.zeitensprung.de/Wie_heizte_man_auf_Burgen.pdf' },
  { nr: 9, text: 'Romanische Türzieher an Kirchenportalen des 12. Jh. (Museumsobjekt Halle, laut Suchtreffer)', url: 'https://st.museum-digital.de/pdf/object/13315.pdf?lang=de' },
  { nr: 10, text: 'Daubengefäße als Grundausstattung an Vorrats- und Tischgeschirr, im Fundgut selten erhalten (Museumsdatensatz, laut Suchtreffer)', url: 'https://westfalen.museum-digital.de/pdf/object/26260.pdf?lang=de' },
  { nr: 11, text: 'B. Kümin, Essen und Trinken unterwegs, Wege und Geschichte 2013/1 (gelesen): Das nach dem Untergang des römischen Reiches zerfallene Gastgewerbe wurde „seit dem Hochmittelalter neu aufgebaut“ (nach Stadtrechten und Urbaren); ein „Wirtschaftsrecht“ erhielten Liegenschaften „an jedem grösseren Ort sowie entlang der Verkehrsachsen“; Schenken (nur Bier oder Wein) und Tavernen (voller Herbergsdienst); „Zur Identifikation dienten ausgehängte Zweige, Kränze und Schilder“ (ohne genaue Zeitangabe)', url: 'https://warwick.ac.uk/fac/arts/history/people/staff_index/bkumin/impact/wege_und_geschichte_et_bk_2013_published.pdf' },
];

// Abweichungstabelle: Referenz / im Spiel / Grund / Status
// Status: 'gesichert' | 'ungeprüft' | 'bewusste Abweichung vom Realismus' (wahlweise mit Zusatz)
export const TABELLE = [
  ['Zweigeschossiges, großes Haus', 'Zweigeschossig, 11 × 8 m, deutlich größer als die Wohnhäuser des Weilers (5–7 m)', 'Form der Vorlage; ein Gasthaus braucht Platz für Gäste, Vorräte und Schlafplätze', 'bewusste Abweichung vom Realismus (Größe eines Dorfgasthauses um 1200 ungeprüft)'],
  ['Erdgeschoss aus Stein', 'Bruchsteinmauer mit Eckquadern und Fenstergewänden aus Haustein, tiefe Laibungen', 'Form der Vorlage; Steinbau ist im Dorf um 1200 ungewöhnlich (wie das Steinhaus des Weilers)', 'bewusste Abweichung vom Realismus'],
  ['Fachwerk mit Zierstreben, heller Putz', 'Ständerfachwerk auf einer Schwelle: Ständer, zwei Riegel, gerade Streben nur in den Eckfeldern, Lehmgefache gekalkt; kein Schnitzwerk, keine Vorkragung', 'Fachwerk ist im 12. Jh. für Städte genannt (Esslingen, Villingen [1]), auf dem Land erst später datierbar [2]; mehrere Bauweisen bestanden nebeneinander', 'bewusste Zuspitzung (im Dorf ungeprüft)'],
  ['Steiles Schindeldach mit Gauben', 'Steiles Schindeldach (rund 50°), Traufe tief heruntergezogen bis über die Fenster des Obergeschosses, keine Gauben; Sparrenköpfe sichtbar', 'Historische Linie; Schindeln wie beim Steinhaus des Weilers', 'ungeprüft'],
  ['Gemauerter Schornstein', 'Kein Schornstein: Rauchöffnungen oben in beiden Giebeln, aus denen sichtbar Rauch zieht; innen eine Öffnung in der Decke über dem Herd', 'Offenes Feuer ohne Schornstein im ländlichen Haus bis ins Spätmittelalter (Suchtreffer zu Rauchküchen, nur spätmittelalterliche Beispiele)', 'ungeprüft'],
  ['Fenster mit Bleiglas', 'Kleine Öffnungen mit hölzernen Läden (offen, halb, zu); innen Scheiben aus Horn bzw. Pergament, die bei Tag warm durchscheinen; nachts Schein durch Scheiben und Ladenritzen', 'Glas war selten; Ersatz aus Horn, Pergament, geölter Leinwand noch lange üblich [7]', 'ungeprüft'],
  ['Hirschgeweih, Wappenbanner, Ausleger mit Bildschild', 'Kranz aus grünen Zweigen an einer Stange über dem Vordach', 'Ausgehängte Zweige, Kränze und Schilder als Wirtshauszeichen [11], Zweigstrauß der Straußwirtschaft [5], Laub und Kranz als frühe Zeichen [6]; für die Zeit um 1200 nicht ausdrücklich datiert. Geweih als Zeichen nicht belegt gefunden, Jagd weitgehend Vorrecht des Adels', 'ungeprüft (Form gesichert [11], Zeitstellung nicht)'],
  ['Vordach, Bänke und Fässer vor dem Haus', 'Vordach auf zwei Pfosten mit Kopfbändern, zwei Bänke an der Wand, fünf Fässer, Anbindebalken mit Tränke, Holzstoß am Giebel', 'Form der Vorlage; Anbindebalken für Reisende zu Pferd', 'ungeprüft'],
  ['Wandlaternen außen und innen', 'Keine Laternen. Innen Herdfeuer, Kienspäne in Eisenhaltern, Talglichter auf Dornen, eine Tonlampe auf dem Schanktisch', 'Keine Glaslaternen; eine Hornlaterne ließ sich für das 12./13. Jh. nicht belegen', 'ungeprüft'],
  ['Dielenboden im Gastraum', 'Gestampfter Lehm mit losen Binsen und Stroh (Bild „Lehmboden“ des Dorfs, Halme einzeln gestreut)', 'Historische Linie; Binsen als Streu ließen sich nicht belegen', 'ungeprüft'],
  ['Dielen im Obergeschoss', 'Bohlenboden mit sichtbaren Fugen; das Knarren folgt mit den Tönen in G2', 'Ausdrücklicher Wunsch', 'ungeprüft'],
  ['Wandkamin aus Stein mit Rauchfang', 'Offene Herdstelle in der Raummitte: gemauerter Block mit Lehmplatte, Steinkranz, Glut, Scheite, Kessel an einer Kette vom Kesselbalken, Kugeltöpfe; Balken, Decke und obere Wände rußgeschwärzt', 'Gemauerte Kamine vor dem späten 12. Jh. selten und an Burgen und Pfalzen gebunden (Gelnhausen, Münzenberg, Wimpfen [8])', 'ungeprüft (Kamin für ein Dorfgasthaus nicht vertretbar)'],
  ['Theke mit Hockern', 'Schanktisch: zwei Bohlen auf drei stehenden Fässern; dahinter Fasslager mit zwei liegenden Fässern, eines angestochen (Holzzapfen, Kübel darunter); der Wirt schenkt dort ein', 'Spielzugeständnis: Die Figur bestellt am Schanktisch. Noch um 1500 füllte das Schankpersonal aus Fässern Kannen und stellte sie auf den Tisch, „Tresen kamen erst viel später auf“ [5]', 'bewusste Abweichung vom Realismus (gesichert [5])'],
  ['Regal voller Krüge und kleiner Fässer', 'Zwei schlichte Wandbretter auf Knaggen über dem Fasslager, ein drittes an der Giebelwand: Krüge, Becher, Schalen, ein Fässchen, ein Trinkhorn', 'Historische Linie', 'ungeprüft'],
  ['Offene Treppe mit Galerie', 'Steile, offene Holztreppe (Wangen, Trittstufen) an der Giebelwand, oben eine Luke mit Geländer; keine Galerie', 'Historische Linie', 'ungeprüft'],
  ['Lange Tische und Bänke', 'Zwei Tische aus Brettern auf Böcken mit Bänken, eine Wandbank, zwei Dreibeinhocker, Truhen, Fässer', 'Historische Linie', 'ungeprüft'],
  ['Trinkgefäße', 'Krüge und Becher aus roter und grauer Irdenware, ein grauer Krug aus Faststeinzeug, Daubenbecher aus Holz, zwei Trinkhörner, Holzschalen, Holzlöffel, Brettchen', 'Irdenware und Vorformen des Steinzeugs in der ersten Hälfte des 13. Jh. [3]; Daubengefäße als Alltagsgeschirr [10]; noch um 1500 Becher aus Holz, Ton oder Zinn [5]', 'ungeprüft (für 1200 nur nach Suchtreffern)'],
  ['Gläser', 'Drei Rippenbecher aus grünem Waldglas auf dem oberen Wandbrett, als seltenes Wertstück des Wirts', 'Rippenbecher aus Waldglas in der Stadtwüstung Celle (vor 1292) [4]; noch um 1500 Gläser nur in gehobenen städtischen Wirtshäusern [5]; Wunsch des Auftraggebers', 'bewusste Abweichung vom Realismus (Seltenheit gesichert [5])'],
  ['Tür mit Beschlägen', 'Bohlentür in tiefer Laibung (schlägt nach innen auf): außen ein eiserner Zugring, innen ein hölzerner Fallriegel mit eisernem Kloben. Klinke und Ablauf folgen in G2', 'Türzieher sind an Kirchenportalen des 12. Jh. belegt [9]; die Form an einem Gasthaus ist eine Annahme', 'ungeprüft'],
  ['Großes, helles Gastzimmer mit Kamin und Lampen', 'Dunkler, warmer Raum: Licht durch Tür und Fenster, Herdfeuer, Talglichter; Rauch steigt sichtbar auf', 'Historische Linie', 'ungeprüft'],
  ['Dorfgasthaus um 1200 überhaupt', 'Erfundenes Gasthaus mit Wirt, Schankmagd, Gästen und Ausschank gegen Pfennige', 'Das Gastgewerbe wurde seit dem Hochmittelalter neu aufgebaut, Wirtschaftsrecht an größeren Orten und Verkehrsachsen [11]; ein Wirtshaus in einem kleinen Weiler um 1200 ist früh', 'bewusste Abweichung vom Realismus (Grundlage gesichert [11])'],
  ['Leute (Wirt, Magd, Gäste)', 'Bewohnergestalt des Dorfs mit Ellbogengelenk: Kotte, Kleid, Bundhaube, Kopftuch, Kapuze, Leinenschurz; Ruhehaltung (G1)', 'Tracht wie bei den Dorfbewohnern (Etappe E10, Datierung der Kopfbedeckungen dort nur teilweise geprüft)', 'ungeprüft'],
  ['Lage', 'Westrand des Weilers, Tür nach Süden (nur für die Vorschau; Vorschlag für den Einbau in G3)', 'Freier, ebener Platz mit Sicht auf die Front', 'erfunden'],
];

// Prüfdurchgänge (was an den Bildern auffiel und was geändert wurde)
export const DURCHGAENGE = [
  { titel: '1. Durchgang', punkte: [
    'Erster Standort am Ostrand: Vor der Front stand das Steinhaus, die Frontansicht lag im Haus. Neuer Standort am Westrand mit freier Sicht nach Süden.',
    'Beine der (ausgeblendeten) Spielfigur im Bild: in den Aufnahmen ausgeblendet.',
    'Herdflammen als weiße, feste Kegel; jetzt sechs schlanke, durchscheinende Flammen in Orange und Gelb ohne Tonwertabstimmung.',
    'Innenwände gleichmäßig hell und orange, kaum Ruß: Ruß an Decke, Balken und oberen Wänden verstärkt, Kalkputz dunkler, Feuerlicht und Augenanpassung gesenkt.',
    'Scheiben aus Horn reinweiß: jetzt bernsteinfarben und gedämpft.',
    'Bruchstein bläulich grau: wärmer getönt (später noch etwas heller).',
  ] },
  { titel: '2. Durchgang', punkte: [
    'Fenster mit geschlossenem Laden leuchteten innen: Scheibe dort jetzt dunkel, halb offene Läden geben halbes Licht.',
    'Sonnenlicht fiel durch die Giebel ins Obergeschoss (einseitige Flächen werfen keinen Schatten): Giebelflächen außen geschlossen.',
    'Schanktisch, Treppe und Tür von innen waren von Figuren im Vordergrund verdeckt: Kameras neu gesetzt, der Reisende steht am rechten Ende des Schanktischs.',
    'Dach wirkte kurz: Traufe tiefer heruntergezogen (0,95 m Überstand), wie in der historischen Linie verlangt.',
    'Abendbilder zu dunkel, Schein kaum sichtbar: Aufnahme kurz vor Sonnenuntergang, Schein beginnt im Gasthaus früher als in den Häusern des Dorfs.',
    'Schrägansicht rechts von der Schmiede verdeckt, Nachbarhaus zu nah: Haus für die Vorschau 4 m nach Westen gerückt.',
  ] },
  { titel: '3. Durchgang', punkte: [
    'Tür von innen: Gast am Herdfeuer und Schankmagd standen im Bild, ein Gesicht ganz nah: Kamera an den Schanktisch gesetzt, die Schankmagd geht jetzt zwischen den Tischen.',
    'Obergeschoss bei Tag fast schwarz: Dort gilt mehr Himmelslicht als im Gastraum (größere Fensterfläche, kein Feuer).',
    'Geprüft gegen die historische Linie: kein Schornstein, keine Gauben, keine Bleiverglasung, keine Laternen, keine Galerie, kein Bildschild, Schanktisch aus Brettern auf Fässern, Lehmboden mit Binsen; übrig bleiben die vermerkten Abweichungen der Tabelle.',
    'Geprüft gegen die Vorlage: Gliederung, Steinsockel, Fachwerk, steiles Dach, Vordach, Fässer und Bänke vor dem Haus, lange Tische, Regal mit Krügen und Treppe sind übernommen; Kamin, Theke, Galerie, Laternen, Gauben, Schornstein und Hirschzeichen bewusst nicht.',
  ] },
];
