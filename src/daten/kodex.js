// Kodex (Etappe E7): Einträge des freiwilligen Nachschlagewerks. Behandelt wird nur, was es im Experiment wirklich
// gibt. Jeder Eintrag: Kennung, Titel, Rubrik, Text (mit „abweichung“ zusammen höchstens etwa 60 Wörter, im Ton
// eines Spiels, heutiges Deutsch), Quellenstatus, wahlweise „abweichung“ (Abweichung vom Realismus) und „heute“,
// dazu ein oder mehrere Auslöser. Im Spiel stehen keine Zitate, Titel oder Seitenzahlen; die Fundstellen zu den
// Angaben stehen in experiment/notizen/kodex-quellen.md.
//
// Quellenstatus: 'gesichert' nur, wo eine seriöse Fundstelle die Angabe ausdrücklich stützt; 'umstritten', wo die
// Angaben auseinandergehen; 'rekonstruktion' für Nachbauten und begründete Annahmen; 'erfunden' für den Weiler,
// seine Bewohner und für reine Spielregeln; 'ungeprueft' für alles, was nicht an einer Quelle geprüft werden konnte.
//
// Auslöser (src/erweiterungen/kodex.js):
//   { art: 'start' }                              von Anfang an lesbar
//   { art: 'ort', haus }                          Haus betreten (Kennung, Liste oder ohne Angabe: jedes)
//   { art: 'nahe', geb | ding | baum | dorf: [x, z] | welt: [x, z], r, nurTag }   in der Nähe (Dorf: relativ zur Mitte)
//   { art: 'benutzt', was, phase }                Ablauf an einem Ziel begonnen (phase: 'ende' = sauber beendet)
//   { art: 'aufgehoben', was }, { art: 'gesprochen', wer }
//   { art: 'ereignis', name, wenn: { feld: wert } }   beliebiges Ereignis des Spiels
//   { art: 'zustand', was }                       galopp, trab, furt, schwimmt, eis, schnee, gewitter, regen, nebel,
//                                                 nacht, nachtImHaus, fackelnacht, kalt, sprint, wald, freiesFeld, teich,
//                                                 schritte, faehrte, jahreszeitwechsel
//   { art: 'traegt', was }                        Kleidungsstück oder Ausrüstungsteil angelegt
//   { art: 'tier', arten: [...], wild }           ein Tier dieser Arten in der Nähe
//   { art: 'stunde', stunde, nahe: { … } }        volle Spielstunde (außerhalb des Zeitraffers)
import { GASTHAUS_KODEX } from './gasthaus-kodex.js';
import { GESANG_KODEX } from './gesang-kodex.js';
import { STADT_KODEX } from './stadt-kodex.js';

export const RUBRIKEN = [
  { id: 'orte', name: 'Orte', wink: 'Wer sich im Weiler und an Bach und Teich umsieht, findet mehr.' },
  { id: 'bauen', name: 'Bauen und Wohnen', wink: 'Häuser betreten, Türen, Läden und Leitern ausprobieren.' },
  { id: 'alltag', name: 'Alltag', wink: 'Dinge aufheben, mit den Leuten reden, am Feuer sitzen.' },
  { id: 'kleidung', name: 'Kleidung', wink: 'Im Inventar anderes anlegen.' },
  { id: 'pferd', name: 'Pferd und Reiten', wink: 'Aufsitzen und ausreiten.' },
  { id: 'natur', name: 'Natur und Tiere', wink: 'Wald, Wiese und Ufer durchstreifen, auf Tiere achten.' },
  { id: 'zeit', name: 'Zeit und Wetter', wink: 'Das Wetter wechselt, die Jahreszeiten auch.' },
  { id: 'regeln', name: 'Spielregeln', wink: 'Rennen, schwimmen, die Nacht abwarten.' },
];

export const STATUS = {
  gesichert: { name: 'gesichert', erklaerung: 'durch Funde oder Schriftquellen belegt' },
  umstritten: { name: 'umstritten', erklaerung: 'die Angaben gehen auseinander' },
  rekonstruktion: { name: 'Rekonstruktion', erklaerung: 'begründete Annahme oder Nachbau' },
  erfunden: { name: 'erfunden', erklaerung: 'für das Spiel erdacht' },
  ungeprueft: { name: 'ungeprüft', erklaerung: 'plausibel, aber nicht an einer Quelle geprüft' },
};

export const EINTRAEGE = [
  // ------------------------------------------------------------------ Orte
  {
    id: 'weiler', titel: 'Der Weiler', rubrik: 'orte', status: 'erfunden',
    text: 'Eine Handvoll Höfe um einen Brunnen, dazu Kirche, Schmiede, Scheune und Stall. Diesen Weiler hat es nie gegeben, darum trägt er auch keinen Namen. Er zeigt, wie eine kleine ländliche Siedlung im Reich um 1200 ausgesehen haben könnte. Seine Wege sind nicht angelegt, sondern ausgetreten: Sie schwingen um Brunnen, Linde und Feuerstelle und werden vor den Türen breiter.',
    ausloeser: { art: 'nahe', dorf: [0, 0], r: 40 },
  },
  {
    // (Etappe M6: aus der kleinen Kapelle wird die Dorfkirche; die Kennung bleibt „kapelle“ wegen der Spielstände)
    id: 'kapelle', titel: 'Die Kirche', rubrik: 'orte', status: 'rekonstruktion',
    text: 'Ein Saal aus Bruchstein mit flacher Holzdecke, im Osten der Chorturm mit der Glockenstube und die halbrunde Apsis. Innen ist alles gekalkt und bemalt. Bänke gibt es nicht: Man steht, und wer nicht mehr kann, setzt sich auf die Mauerbank.',
    abweichung: 'Chorturmkirchen gab es etwa in Hessen und Thüringen. Größe und Ausstattung sind nach verbreiteten Formen zusammengestellt.',
    ausloeser: { art: 'nahe', geb: 'kapelle', r: 12 },
  },
  {
    id: 'schmiede', titel: 'Die Schmiede', rubrik: 'orte', status: 'ungeprueft',
    text: 'Esse mit Holzkohle, Blasebalg, Amboss. Der Dorfschmied macht, was Hof und Feld brauchen: Nägel, Sicheln, Messer, Beschläge, Hufeisen. Nach einer Seite ist die Werkstatt offen, damit Rauch und Hitze abziehen. Die Form von Esse und Blasebalg ist eine Annahme.',
    ausloeser: { art: 'nahe', geb: 'schmiede', r: 7 },
  },
  {
    id: 'steinhaus', titel: 'Das Steinhaus', rubrik: 'orte', status: 'ungeprueft',
    text: 'Zwei Geschosse aus Stein, innen eine Treppe. So bauen um 1200 Herren auf ihren Sitzen und reiche Leute in den Städten, Bauern kaum.',
    abweichung: 'In einem Weiler wäre ein solches Haus sehr ungewöhnlich. Es steht hier, damit es Treppe und Obergeschoss zu begehen gibt.',
    ausloeser: { art: 'ort', haus: 'steinhaus' },
  },
  {
    id: 'furt', titel: 'Die Furt', rubrik: 'orte', status: 'ungeprueft',
    text: 'Eine seichte Stelle, an der man den Bach zu Fuß oder zu Pferd durchquert. Brücken sind selten und teuer; Wege laufen deshalb dorthin, wo das Wasser flach ist. Im Kiesbett liegen einzelne Steine; an ihnen staut sich das Wasser und schäumt, gequert wird zwischen ihnen. Manche Stadt trägt ihre Furt bis heute im Namen.',
    ausloeser: { art: 'zustand', was: 'furt' },
  },
  {
    id: 'linde', titel: 'Die Linde am Dorfplatz', rubrik: 'orte', status: 'ungeprueft',
    text: 'Der größte Baum des Weilers steht mitten im Dorf. In seinem Schatten trifft man sich, tags spielen dort die Kinder Fangen. Dass unter Dorflinden auch beraten und Gericht gehalten wurde, wird oft berichtet; für diese Zeit ist es hier nicht geprüft.',
    ausloeser: { art: 'nahe', baum: 'dorflinde', r: 7 },
  },
  {
    id: 'flur', titel: 'Die Flur', rubrik: 'orte', status: 'ungeprueft',
    text: 'Lange, schmale Ackerstreifen, zur Mitte hin aufgewölbt, dazwischen Grasraine. Auf einem Teil steht Wintergetreide, auf einem Sommergetreide, ein Teil liegt brach und erholt sich. Wie die Wölbung entstand, wird verschieden erklärt, meist mit dem Pflug.',
    abweichung: 'Die Streifen sind hier viel kürzer und schmaler als in Wirklichkeit.',
    ausloeser: { art: 'nahe', welt: [-30, 177], r: 34 },
  },

  // ------------------------------------------------------------------ Bauen und Wohnen
  {
    id: 'pfostenbau', titel: 'Pfosten, Flechtwerk, Lehm', rubrik: 'bauen', status: 'rekonstruktion',
    text: 'Die Wohnhäuser stehen auf Pfosten, die in die Erde eingegraben sind. Dazwischen ein Geflecht aus Ruten, mit Lehm beworfen, darüber Stroh oder Holzschindeln. Vom ländlichen Hausbau der Zeit ist kaum etwas erhalten; das Bild beruht auf Grabungen und Nachbauten.',
    ausloeser: [{ art: 'nahe', geb: 'wohnhaus2', r: 8 }, { art: 'nahe', geb: 'wohnhaus4', r: 8 }, { art: 'nahe', geb: 'wohnhaus3', r: 8 }],
  },
  {
    id: 'herdstelle', titel: 'Herd ohne Schornstein', rubrik: 'bauen', status: 'rekonstruktion',
    text: 'Das Feuer brennt offen am Boden, mitten im Raum. Der Rauch steigt unter das Dach und zieht durch eine Öffnung am First ab. Balken und Stroh werden davon schwarz. Wie der Rauchabzug solcher Häuser genau aussah, ist nicht erhalten; die Haube über dem Loch ist eine Annahme.',
    ausloeser: { art: 'ort', haus: ['wohnhaus1', 'leiterhaus'] },
  },
  {
    id: 'fensterladen', titel: 'Läden statt Glas', rubrik: 'bauen', status: 'ungeprueft',
    text: 'Fensterglas ist kostbar und gehört in Kirchen. Ein gewöhnliches Haus hat kleine Öffnungen, die ein Holzladen verschließt. Offen kommt Licht herein und die Kälte dazu, geschlossen ist es warm und dunkel.',
    ausloeser: { art: 'benutzt', was: 'laden' },
  },
  {
    id: 'brunnen', titel: 'Der Brunnen', rubrik: 'bauen', status: 'ungeprueft',
    text: 'Ein Schacht bis zum Grundwasser, oben ein Kranz, darüber eine Welle mit Kurbel, Seil und Eimer. Am Pfosten hängt eine Kelle für alle. Wer Wasser holt, erfährt nebenbei, was es Neues gibt.',
    abweichung: 'Das Seil läuft nahe der Kurbel, damit eine Hand kurbeln und die andere den Eimer greifen kann. Trinken erfrischt, Durst gibt es nicht.',
    ausloeser: { art: 'benutzt', was: 'brunnen' },
  },
  {
    id: 'leiter', titel: 'Leiter und Luke', rubrik: 'bauen', status: 'ungeprueft',
    text: 'Ins Obergeschoss führt eine Leiter durch eine Luke im Boden. Das spart Platz und Holz. Eine feste Treppe wie im Steinhaus ist ein Zeichen von Wohlstand.',
    ausloeser: { art: 'benutzt', was: 'leiter' },
  },
  {
    id: 'bett', titel: 'Strohsack und Decke', rubrik: 'bauen', status: 'ungeprueft',
    text: 'Geschlafen wird auf einem Sack voll Stroh in einem Bettkasten aus Brettern, oft zu mehreren. Ein eigenes Bett für jeden ist Luxus.',
    abweichung: 'Schlafen überspringt hier die Zeit bis zum Morgen; Wetter und Jahreszeit laufen dabei weiter.',
    ausloeser: { art: 'benutzt', was: 'bett' },
  },
  {
    id: 'truhe', titel: 'Die Truhe', rubrik: 'bauen', status: 'ungeprueft',
    text: 'Einen Schrank hat das Bauernhaus nicht. Was Wert hat, liegt in der Truhe: Kleider, Leinen, Vorräte, ein paar Münzen. Sie ist Stauraum, Sitzbank und notfalls Tisch.',
    ausloeser: { art: 'ereignis', name: 'truhe', wenn: { auf: true } },
  },
  {
    // (Etappe M6)
    id: 'hausrat', titel: 'Webstuhl, Spindel, Handmühle', rubrik: 'bauen', status: 'rekonstruktion',
    text: 'Im Weberhaus lehnt ein Gewichtswebstuhl an der Wand: Die Kettfäden hängen senkrecht, Ringe aus Ton halten sie straff. Gesponnen wird mit Rocken und Spindel, gemahlen auf der Handmühle.',
    abweichung: 'Webgewichte werden nach 1200 selten, als der Trittwebstuhl aufkommt. Das Spinnrad wird erst im späten 13. Jahrhundert fassbar.',
    ausloeser: { art: 'nahe', geb: 'wohnhaus2', r: 3 },
  },
  {
    // (Etappe M6)
    id: 'scheune', titel: 'Scheune und Stall', rubrik: 'bauen', status: 'ungeprueft',
    text: 'In der Scheune liegen die Garben links und rechts; auf der Tenne wird im Winter mit dem Flegel gedroschen. Im Stall stehen die Rinder an der Krippe, die Schweine im Koben, die Hühner schlafen auf der Stange.',
    abweichung: 'Ob alles Vieh eines Weilers unter einem Dach stand, ist nicht geprüft; hier teilen sie sich einen Stall.',
    ausloeser: [{ art: 'nahe', geb: 'scheune', r: 3 }, { art: 'nahe', geb: 'stall', r: 3 }],
  },

  // ------------------------------------------------------------------ Alltag
  {
    // (Mega-Auftrag 5.2: Bewegungen der Dorfbewohner)
    id: 'feldarbeit', titel: 'Arbeit auf Feld und Tenne', rubrik: 'alltag', status: 'ungeprueft',
    text: 'Gehackt wird mit der Breithacke, gedroschen auf der Tenne mit dem Flegel aus Stiel und Klöppel. Holz spaltet man mit beiden Händen am Beil, Wasser trägt man im Eimer an der Seite. Der Schmied hält das Eisen mit der Zange und schlägt mit dem Hammer.',
    abweichung: 'Die Geräte sind belegt, etwa auf Monatsbildern; die Bewegungen im Spiel sind nachgestellt.',
    ausloeser: { art: 'nahe', geb: 'scheune', r: 9 },
  },
  {
    id: 'knappe', titel: 'Der Knappe', rubrik: 'alltag', status: 'ungeprueft',
    text: 'Sie sind Knappe: Sohn aus ritterbürtigem Haus oder aus einer Familie von Dienstleuten, im Dienst eines Herrn. Dort lernt man reiten, die Waffen führen, das Pferd versorgen und sich zu benehmen. Die Figur selbst ist erfunden.',
    abweichung: 'Dass ein Knappe im Weiler gegen Pfennige Holz und Wasser trägt, dient dem Spiel; für seinen Stand wäre das ungewöhnlich.',
    ausloeser: { art: 'start' },
  },
  {
    id: 'brot', titel: 'Brot und Brei', rubrik: 'alltag', status: 'ungeprueft',
    text: 'Dunkles Brot aus Roggen, dazu Brei aus Hafer, Hirse oder Gerste, Erbsen und Kraut; Fleisch selten. Gebacken wird im Lehmofen abseits der Strohdächer. Was Bauern wirklich aßen, ist schlecht überliefert: Aufgeschrieben wurde vor allem die Küche der Herren.',
    abweichung: 'Essen lässt hier die Ausdauer schneller zurückkehren. Hunger gibt es nicht.',
    ausloeser: [{ art: 'aufgehoben', was: 'brot' }, { art: 'ereignis', name: 'gegessen' }, { art: 'nahe', ding: 'backofen', r: 5 }],
  },
  {
    id: 'kugeltopf', titel: 'Töpfe und Krüge', rubrik: 'alltag', status: 'ungeprueft',
    text: 'Gekocht wird im Kugeltopf: ein Tongefäß mit rundem Boden, das man in die Glut oder an den Rand des Feuers setzt. Auf dem Tisch stehen Krüge aus Ton, Schalen und Becher aus Holz. Metall ist für Kessel und Messer da, nicht für Teller.',
    ausloeser: { art: 'aufgehoben', was: 'krug' },
  },
  {
    id: 'leute', titel: 'Die Leute im Weiler', rubrik: 'alltag', status: 'erfunden',
    text: 'Wernher der Schmied, Gertrud, Berthold, Dietrich, Mechthild, Irmgard, Konrad, Adelheid und der Hirte Ulrich sind erfunden, ebenso alles, was sie sagen. Einen Familiennamen führt auf dem Land noch kaum jemand: Man heißt nach Hof, Herkunft oder Handwerk.',
    ausloeser: { art: 'gesprochen' },
  },
  {
    id: 'fackel', titel: 'Licht in der Nacht', rubrik: 'alltag', status: 'ungeprueft',
    text: 'Nachts ist es draußen wirklich finster: Mond, Sterne und sonst nur, was man selbst trägt. Eine Fackel leuchtet ein paar Schritte weit und macht den, der sie hält, von Weitem sichtbar.',
    abweichung: 'Die Fackel brennt hier unbegrenzt und auch im Regen; nur im Wasser geht sie aus.',
    ausloeser: { art: 'zustand', was: 'fackelnacht' },
  },
  {
    id: 'kienspan', titel: 'Der Kienspan', rubrik: 'alltag', status: 'ungeprueft',
    text: 'Ein Span aus harzigem Kiefernholz, in einen Halter geklemmt und angezündet: das Licht der einfachen Leute. Er brennt hell, rußt und ist bald herunter. Kerzen aus Wachs sind teuer und gehören auf den Altar. Die Form des Halters ist eine Annahme.',
    ausloeser: { art: 'zustand', was: 'nachtImHaus' },
  },
  {
    id: 'apfel', titel: 'Äpfel', rubrik: 'alltag', status: 'ungeprueft',
    text: 'Die Bäume am Dorfrand tragen im Herbst kleine, feste Äpfel. Kühl gelagert halten sie bis in den Winter. Süßes ist rar: Obst und Honig, sonst nichts; Zucker kennt im Weiler niemand.',
    ausloeser: [{ art: 'aufgehoben', was: 'apfel' }, { art: 'nahe', baum: 'apfelbaum1', r: 5 }, { art: 'nahe', baum: 'apfelbaum2', r: 5 }],
  },
  {
    id: 'feuerschlagen', titel: 'Feuer schlagen', rubrik: 'alltag', status: 'ungeprueft',
    text: 'Ein Stück Stahl, ein Feuerstein, Zunder. Der Schlag reißt Funken vom Stahl, der Zunder fängt sie und glimmt, Blasen macht daraus eine Flamme. Wer kann, holt sich lieber Glut vom Nachbarn.',
    abweichung: 'Hier genügen vier Schläge, und das Feuer brennt bei jedem Wetter.',
    ausloeser: { art: 'ereignis', name: 'lagerfeuer', wenn: { art: 'entzuendet' } },
  },
  {
    id: 'krautgarten', titel: 'Der Krautgarten', rubrik: 'alltag', status: 'ungeprueft',
    text: 'Kohl, Lauch, Rüben und Erbsen an Reisern, eingezäunt gegen Hühner und Schweine. Kartoffeln, Mais und Gartenbohnen wachsen hier nicht: Sie kommen erst Jahrhunderte später aus Amerika.',
    abweichung: 'Die Beete stehen auch im Winter voll.',
    ausloeser: { art: 'nahe', ding: 'garten', r: 7 },
  },
  {
    id: 'bienen', titel: 'Bienenkörbe', rubrik: 'alltag', status: 'ungeprueft',
    text: 'Honig ist das einzige Süßmittel, Wachs braucht die Kirche für ihre Kerzen. Bienen hält man in geflochtenen Körben am Haus oder in ausgehöhlten Stammstücken; im Wald ernten Zeidler die Völker wilder Bienen. Ob Körbe aus Stroh um 1200 schon üblich waren, ist nicht geprüft.',
    ausloeser: { art: 'nahe', ding: 'bienen', r: 5 },
  },
  {
    // (Etappe M7: Währung geprüft, Fundstellen in experiment/notizen/kodex-quellen.md)
    id: 'pfennig', titel: 'Der Pfennig', rubrik: 'alltag', status: 'ungeprueft',
    text: 'Um 1200 ist der Pfennig (lateinisch Denar) die einzige Münze, die im Reich geprägt wird: Silber, dünn, oft einseitig geschlagen (Brakteat). Jeder Münzherr prägt seinen eigenen, und er gilt vor allem in dessen Gebiet. Ein Pfennig ist viel Geld; Kleines zahlt man in Naturalien.',
    abweichung: 'Im Spiel kosten Brot und Bier ein oder zwei Pfennige, damit es etwas zu kaufen gibt.',
    ausloeser: [{ art: 'ereignis', name: 'handel' }, { art: 'ereignis', name: 'auftrag', wenn: { art: 'erledigt' } }],
  },
  {
    // (Etappe M6)
    id: 'feier', titel: 'Feiern im Gasthaus', rubrik: 'alltag', status: 'erfunden',
    text: 'An manchen Abenden ist das Gasthaus voller Lärm: Hochzeit, Taufe, ein guter Handel, das Ende der Ernte. Wer dann eine Runde ausgibt, dem trinkt man zu, und im Dorf spricht es sich herum.',
    abweichung: 'Gemeinsames Zechen und Zutrinken sind für die Zeit allgemein bezeugt; Anlässe, Tage und die Runde als Spielregel sind erfunden.',
    ausloeser: { art: 'ereignis', name: 'gasthaus', wenn: { art: 'feier' } },
  },
  {
    id: 'glocke', titel: 'Die Glocke', rubrik: 'alltag', status: 'rekonstruktion',
    text: 'Morgens und abends läutet die Glocke der Kirche über Weiler und Flur. Nach dem Abendläuten singt drinnen eine Männerstimme das Salve Regina, einen Mariengesang der Klöster.',
    abweichung: 'Feste Läutezeiten sind für ein Dorf um 1200 nicht gesichert; das Abendläuten zum Gebet ist erst später belegt. Der tägliche Abendgesang in einer Dorfkirche ist ebenfalls eine Annahme, das Alter der Melodie ungeprüft.',
    ausloeser: [{ art: 'stunde', stunde: [6, 18], nahe: { geb: 'kapelle', r: 160 } }, { art: 'benutzt', was: 'gelaeut' }],
  },
  {
    id: 'muehle', titel: 'Mühle', rubrik: 'alltag', status: 'ungeprueft',
    text: 'Jeder setzt neun Steine; wer drei in eine Reihe bringt, nimmt dem anderen einen weg. Das Brett ist schnell in ein Stück Holz geritzt, als Steine genügen helle und dunkle Kiesel. Wie alt das Spiel ist und wie man es um 1200 nannte, ist hier nicht geprüft.',
    ausloeser: { art: 'ereignis', name: 'muehle', wenn: { art: 'beginn' } },
  },

  // ------------------------------------------------------------------ Kleidung
  {
    id: 'kotte', titel: 'Kotte und Beinlinge', rubrik: 'kleidung', status: 'ungeprueft',
    text: 'Die Kotte ist ein weit geschnittenes Gewand aus Wolle, das man über den Kopf zieht und gürtet; bei Männern reicht sie etwa bis zum Knie. An den Beinen sitzen zwei einzelne Beinlinge, oben an der Bruche festgebunden, einer weiten Unterhose aus Leinen.',
    ausloeser: { art: 'start' },
  },
  {
    id: 'schuhe', titel: 'Wendeschuhe', rubrik: 'kleidung', status: 'ungeprueft',
    text: 'Der Schuh wird auf links genäht und dann umgestülpt, so liegen die Nähte innen. Die Sohle ist ein einziges Stück dünnes Leder: leise und leicht, aber auf nassem Gras glatt und bald durchgelaufen.',
    abweichung: 'Schuhe nutzen sich hier nicht ab.',
    ausloeser: { art: 'zustand', was: 'schritte' },
  },
  {
    id: 'waffenrock', titel: 'Waffenrock mit Kreuz', rubrik: 'kleidung', status: 'umstritten',
    text: 'Weiß mit schwarzem Kreuz: die Farben des Deutschen Ordens, der seit 1198 ein Ritterorden ist und zum weißen Mantel das schwarze Kreuz trägt.',
    abweichung: 'Spielzugeständnis: Als Waffenrock ist das Kreuz erst im 13. Jahrhundert genannt (eine Angabe: ab 1244). Vorn und hinten bis zum Gürtel geschlitzt, damit Beine und Ritt frei bleiben; dieser Schnitt ist ungeprüft.',
    ausloeser: { art: 'traegt', was: 'waffenrock' },
  },
  {
    id: 'mantel', titel: 'Mantel und Kapuze', rubrik: 'kleidung', status: 'ungeprueft',
    text: 'Ein halbrunder Umhang aus dicker Wolle, an der rechten Schulter von einer Fibel gehalten, und eine Kapuze mit Kragen. Wolle wärmt auch feucht. Der weiße Mantel trägt ein kleines schwarzes Kreuz auf der linken Brust.',
    abweichung: 'Spielzugeständnis: Lage und Größe des kleinen Kreuzes sind eine Entscheidung des Spiels, nicht belegt.',
    ausloeser: [{ art: 'traegt', was: 'mantel' }, { art: 'traegt', was: 'kapuze' }],
  },
  {
    id: 'kettenhemd', titel: 'Kettenhemd und Gambeson', rubrik: 'kleidung', status: 'ungeprueft',
    text: 'Tausende Eisenringe, jeder durch vier Nachbarn geführt, knielang, mit langen Ärmeln und angearbeiteter Kapuze, die man zurückschlägt. Darunter oder allein ein gestepptes Polstergewand, das Schläge dämpft. Im Wasser zieht das Gewicht nach unten.',
    abweichung: 'Das Gewicht wirkt hier nur beim Schwimmen, nicht beim Laufen oder Reiten.',
    ausloeser: [{ art: 'traegt', was: 'kettenhemd' }, { art: 'traegt', was: 'gambeson' }, { art: 'traegt', was: 'kettenhaube' }],
  },
  {
    id: 'helm', titel: 'Der Nasalhelm', rubrik: 'kleidung', status: 'umstritten',
    text: 'Eine Haube aus Eisen mit einem Steg, der die Nase deckt; das Gesicht bleibt sonst frei. Er ist bis etwa 1250 in Gebrauch. Geschlossene Helme, die Vorläufer des Topfhelms, kommen erst gegen Ende des 12. Jahrhunderts auf. Wann genau, wird unterschiedlich angegeben.',
    ausloeser: { art: 'traegt', was: 'helm' },
  },
  {
    id: 'tracht', titel: 'Tracht im Weiler', rubrik: 'kleidung', status: 'ungeprueft',
    text: 'Männer tragen die Kotte knielang, Frauen ein Kleid bis zum Knöchel und das Haar unter einem Tuch. Dazu Bundhaube, Strohhut oder Kapuze, der Schmied einen Schurz aus Leder. Die Kopfbedeckungen sind für diese Zeit nur zum Teil geprüft.',
    ausloeser: { art: 'gesprochen', wer: ['baeuerin1', 'alte', 'magd', 'baeuerin2', 'knecht'] },
  },
  {
    // (Mega-Auftrag 9.2: Kopfbedeckungen der Frauen und Zöpfe der Mädchen, wie sie die Figuren im Weiler tragen)
    id: 'kopftuch', titel: 'Tuch, Rise und Zöpfe', rubrik: 'kleidung', status: 'ungeprueft',
    text: 'Verheiratete Frauen tragen das Haar bedeckt: Ein Leinentuch liegt über Scheitel, Ohren und Nacken. Ältere schlagen es auch um Kinn und Hals, die Rise. Vornehmere binden das Gebende, ein Band um Kinn und Wangen. Mädchen flechten Zöpfe; Kinder tragen dieselbe Kleidung wie die Großen.',
    abweichung: 'Schnitt und Farbe der Tücher sind angenommen.',
    ausloeser: { art: 'gesprochen', wer: ['alte', 'baeuerin2', 'kind2'] },
  },

  // ------------------------------------------------------------------ Pferd und Reiten
  {
    id: 'pferd', titel: 'Das Reitpferd', rubrik: 'pferd', status: 'ungeprueft',
    text: 'Ein Pferd ist teuer in Kauf und Futter und zeigt, wer man ist. Lässt man es stehen, grast es, sucht Wasser und bleibt in der Nähe.',
    abweichung: 'Dieses Pferd läuft nie davon und braucht weder Futter noch Pflege. Rüstung und Waffen des Reiters machen es nicht langsamer.',
    ausloeser: { art: 'ereignis', name: 'reiten', wenn: { art: 'aufgesessen' } },
  },
  {
    id: 'sattel', titel: 'Sattel und Steigbügel', rubrik: 'pferd', status: 'ungeprueft',
    text: 'Der Sattel hat vorn und hinten einen hohen Zwiesel: Der Reiter sitzt wie in einem Stuhl und bleibt auch bei einem Stoß oben. Aufgesessen wird von links, den Fuß im Steigbügel. Die Einzelheiten des Sattels sind nicht geprüft.',
    ausloeser: { art: 'ereignis', name: 'reiten', wenn: { art: 'abgestiegen' } },
  },
  {
    id: 'zaum', titel: 'Zaum und Zügel', rubrik: 'pferd', status: 'ungeprueft',
    text: 'Das Gebiss liegt im Maul des Pferdes, die Zügel laufen von dort zu den Händen des Reiters. Gelenkt wird mit wenig Zug und viel Gewicht: Ein Pferd dreht nicht auf der Stelle, es läuft einen Bogen.',
    ausloeser: { art: 'zustand', was: 'trab' },
  },
  {
    id: 'gangarten', titel: 'Schritt, Trab, Galopp', rubrik: 'pferd', status: 'ungeprueft',
    text: 'Im Schritt setzt das Pferd die vier Hufe einzeln nacheinander auf, im Trab je zwei schräg gegenüberliegende zugleich. Im Galopp folgt auf drei Hufschläge ein Augenblick, in dem es ganz in der Luft ist. Schnell, aber kein Pferd hält das lange durch. Rückwärts tritt es in denselben schrägen Paaren, ohne Schwebe.',
    ausloeser: { art: 'zustand', was: 'galopp' },
  },
  {
    id: 'fuehren', titel: 'Am Zügel führen', rubrik: 'pferd', status: 'ungeprueft',
    text: 'Geführt wird von links, neben dem Kopf des Pferdes. Die rechte Hand hält die Zügel kurz unter dem Kinn: So bleibt es nah, geht im gleichen Takt und man sieht, wohin es tritt.',
    abweichung: 'Dass man von links führt und aufsitzt, wird oft mit dem Schwert an der linken Hüfte erklärt; belegt ist das nicht.',
    ausloeser: { art: 'ereignis', name: 'pferd', wenn: { art: 'gefuehrt' } },
  },
  {
    id: 'absprung', titel: 'Abspringen', rubrik: 'pferd', status: 'erfunden',
    text: 'Wer vom laufenden Pferd springt, rollt über Schulter, Arm und Rücken ab und steht wieder auf. Das Pferd läuft aus und bleibt stehen.',
    abweichung: 'Die Figur nimmt dabei nie Schaden. In Wirklichkeit ist ein Sturz im Galopp lebensgefährlich.',
    ausloeser: { art: 'ereignis', name: 'reiten', wenn: { art: 'absprung' } },
  },
  {
    id: 'pferdruf', titel: 'Pfiff und Strick', rubrik: 'pferd', status: 'erfunden',
    text: 'Auf einen Pfiff kommt das Pferd im Trab heran, wenn es ihn hört und der Weg frei ist. Am Anbindebalken im Weiler lässt es sich mit einem Strick festmachen; wer aufsitzt, bindet es dabei los.',
    ausloeser: { art: 'ereignis', name: 'pferd' },
  },

  // ------------------------------------------------------------------ Natur und Tiere
  {
    id: 'wald', titel: 'Der Wald', rubrik: 'natur', status: 'ungeprueft',
    text: 'Eichen und Buchen im Inneren, Birken am Rand, Erlen am Wasser, dazwischen Fichten, auf den Höhen Kiefern; darunter Hasel, Holunder und Farn. Der Wald ist Vorrat: Bauholz, Brennholz, Laubstreu, im Herbst Eicheln für die Schweine.',
    abweichung: 'Welche Bäume wo wuchsen, hing von der Gegend ab. Fichten standen damals vor allem im Bergland; die Mischung hier ist eine Annahme.',
    ausloeser: { art: 'zustand', was: 'wald' },
  },
  {
    id: 'teich', titel: 'Der Teich', rubrik: 'natur', status: 'ungeprueft',
    text: 'Schilf, Rohrkolben und Binsen am Ufer, im Sommer Seerosen, darüber Libellen. In der Dämmerung springen Fische, auf dem Wasser treiben Enten. Der Grund ist weicher Schlamm, der zur Mitte hin im trüben Wasser verschwindet. Im Winter friert der Teich vom Ufer her zu.',
    ausloeser: { art: 'zustand', was: 'teich' },
  },
  {
    id: 'faehrte', titel: 'Fährten', rubrik: 'natur', status: 'ungeprueft',
    text: 'In Schnee und Matsch bleibt stehen, wer vorbeikam. Hirsch, Schaf und Schwein treten zwei Schalen nebeneinander ab, Hund und Fuchs eine Pfote mit Ballen. Eine frische Fährte führt zu dem Tier, das sie gelegt hat.',
    ausloeser: { art: 'zustand', was: 'faehrte' },
  },
  {
    id: 'rotwild', titel: 'Rotwild', rubrik: 'natur', status: 'ungeprueft',
    text: 'Der Hirsch und seine Kühe stehen tags in der Deckung und treten in der Dämmerung auf die Wiese. Wer schleicht, kommt näher heran. Die Jagd auf solches Wild behalten sich die Herren vor.',
    abweichung: 'Gejagt wird in dieser Fassung nicht.',
    ausloeser: { art: 'tier', arten: ['hirsch', 'hirschkuh'], wild: true },
  },
  {
    id: 'hasefuchs', titel: 'Hase und Fuchs', rubrik: 'natur', status: 'ungeprueft',
    text: 'Der Feldhase drückt sich ins Gras und flieht im letzten Augenblick in Haken. Der Fuchs liegt tags im Bau und ist in der Dämmerung unterwegs. Wildkaninchen und Fasane fehlen mit Absicht: Sie sollen sich hier erst später verbreitet haben.',
    ausloeser: { art: 'tier', arten: ['hase', 'fuchs'], wild: true },
  },
  {
    // (Etappe M9)
    id: 'reh', titel: 'Das Reh', rubrik: 'natur', status: 'ungeprueft',
    text: 'Das Reh ist in Europa das am weitesten verbreitete Schalenwild. Es lebt im Wald und am Waldrand, äst gern auf Lichtungen und flieht bei Gefahr in dichtes Unterholz; sein schmaler Körper ist dafür gebaut.',
    abweichung: 'Gejagt wird in dieser Fassung nicht.',
    ausloeser: { art: 'tier', arten: ['reh'], wild: true },
  },
  {
    id: 'dickicht', titel: 'Dickicht und Niederwald', rubrik: 'natur', status: 'ungeprueft',
    text: 'Wo Licht auf den Waldboden fällt, wachsen Hasel, Schlehe, Holunder und Brombeere zu einem Dickicht zusammen; durch kommt man nur mit der Axt. Abgehauene Sträucher treiben aus dem Stock wieder aus. So nutzen Dörfer ihren Niederwald für Brennholz.',
    abweichung: 'Im Spiel ist ein Strauch nach einem Spieljahr wieder dicht.',
    ausloeser: { art: 'ereignis', name: 'dickicht', wenn: { art: 'nahe' } },
  },
  {
    id: 'hoftiere', titel: 'Vieh im Weiler', rubrik: 'natur', status: 'ungeprueft',
    text: 'Rinder, Schafe, Schweine und Hühner sind tags auf Weide und Hof und gehen abends in den Stall. Rinder ziehen Pflug und Karren, Schafe geben Wolle. Der Hofhund meldet Fremde; mit einem Stück Brot ist man keiner mehr.',
    abweichung: 'Größe und Farbe der Tiere sind Annahmen: kleine, dunkle Landschläge, das Rind rotbraun.',
    ausloeser: { art: 'tier', arten: ['rind', 'schaf', 'schwein', 'huhn', 'hahn', 'hund'] },
  },
  {
    id: 'voegel', titel: 'Vögel am Himmel', rubrik: 'natur', status: 'ungeprueft',
    text: 'Krähen das ganze Jahr, ein Bussard, der über der Wiese kreist, Schwalben im Sommer über den Dächern, im Herbst Schwärme von Staren. Bei Tagesanbruch kräht der Hahn, nachts ruft der Waldkauz.',
    ausloeser: { art: 'zustand', was: 'freiesFeld' },
  },
  {
    id: 'angeln', titel: 'Angeln', rubrik: 'natur', status: 'ungeprueft',
    text: 'Rute, Schnur, Haken und Geduld. Im Teich stehen Rotauge, Barsch, Schleie und Hecht, im Bach Forelle, Gründling und Döbel; der Aal beißt fast nur nachts. In der Dämmerung und bei Regen geht es schneller. Über dem Feuer gebraten, ist der Fang eine Mahlzeit.',
    abweichung: 'Wem das Wasser gehört und wer darin fischen darf, spielt hier keine Rolle.',
    ausloeser: [{ art: 'ereignis', name: 'fang' }, { art: 'ereignis', name: 'gebraten' }],
  },

  // ------------------------------------------------------------------ Zeit und Wetter
  {
    id: 'jahreszeiten', titel: 'Das geraffte Jahr', rubrik: 'zeit', status: 'erfunden',
    text: 'Austrieb, Ernte, Laubfall, Schnee: Die Jahreszeiten sind hier in einer Sitzung zu erleben.',
    abweichung: 'Eine Jahreszeit dauert nur acht Spielstunden, ein ganzes Jahr also keine anderthalb Spieltage. Auch der Tag ist gerafft: Eine Spielstunde vergeht in vier Minuten.',
    ausloeser: { art: 'zustand', was: 'jahreszeitwechsel' },
  },
  {
    id: 'tageslauf', titel: 'Der Tag ohne Uhr', rubrik: 'zeit', status: 'ungeprueft',
    text: 'Im Weiler besitzt niemand eine Uhr. Der Tag beginnt mit dem Hahn und dem ersten Licht und endet, wenn es dunkel wird: im Sommer lang, im Winter kurz. Dazwischen zählen Sonne, Hunger und die Glocke.',
    abweichung: 'Die Anzeige oben links nennt trotzdem Tag und Uhrzeit.',
    ausloeser: [{ art: 'stunde', stunde: [5, 6, 7] }, { art: 'benutzt', was: 'bett', phase: 'ende' }],
  },
  {
    id: 'schnee', titel: 'Schnee', rubrik: 'zeit', status: 'erfunden',
    text: 'Im Schnee kostet schon das Laufen Kraft, und jeder Schritt bleibt als Abdruck stehen, bis Neuschnee ihn zudeckt. Wege verschwinden, Dächer werden weiß. Wer friert, sucht ein Feuer.',
    ausloeser: { art: 'zustand', was: 'schnee' },
  },
  {
    id: 'eis', titel: 'Eis', rubrik: 'zeit', status: 'erfunden',
    text: 'Bleibt es kalt, friert das Wasser vom Ufer her zu. Dünnes Eis trägt nicht. Erst wenn es dick genug geworden ist, hält es Mensch und Pferd.',
    abweichung: 'Hier bricht niemand ein: Das Eis trägt entweder ganz oder gar nicht. Dunkel heißt hier dünn, hell tragfähig; in Wirklichkeit trägt gerade klares, dunkles Eis am besten.',
    ausloeser: { art: 'zustand', was: 'eis' },
  },
  {
    id: 'gewitter', titel: 'Gewitter', rubrik: 'zeit', status: 'ungeprueft',
    text: 'Erst türmen sich die Wolken, dann frischt der Wind auf, dann kommt der Regen. Wie nah der Blitz war, verrät die Zeit bis zum Donner. Im Haus ist davon nur ein Grollen zu hören.',
    abweichung: 'Blitze schlagen hier nirgends ein.',
    ausloeser: { art: 'zustand', was: 'gewitter' },
  },
  {
    id: 'nacht', titel: 'Nacht und Sterne', rubrik: 'zeit', status: 'erfunden',
    text: 'Ohne Licht sind nachts nur Umrisse zu erkennen. Dafür steht über dem Land ein dichter Sternenhimmel mit Milchstraße und Großem Wagen, dann und wann fällt eine Sternschnuppe.',
    abweichung: 'Der Himmel dreht sich stimmig mit der Tageszeit, aber nicht astronomisch genau.',
    ausloeser: { art: 'zustand', was: 'nacht' },
  },
  {
    id: 'kaelte', titel: 'Kälte und Nässe', rubrik: 'zeit', status: 'erfunden',
    text: 'Kälte, Regen und Wind kühlen aus, und wer auskühlt, erholt sich langsamer. Kleidung hält dagegen, ein Feuer wärmt und trocknet am schnellsten. Im Haus ist es windstill und trocken, aber ohne Feuer kaum wärmer als draußen.',
    abweichung: 'Hitze macht der Figur nichts aus.',
    ausloeser: { art: 'zustand', was: 'kalt' },
  },
  {
    id: 'rauch', titel: 'Feuer und Rauch', rubrik: 'zeit', status: 'erfunden',
    text: 'An jeder Feuerstelle kann man sich wärmen, die Kleider trocknen und die Fackel entzünden. Der Rauch steigt bei Windstille gerade auf und legt sich sonst in die Richtung, in die der Wind weht.',
    abweichung: 'Regen löscht hier kein Feuer.',
    ausloeser: [{ art: 'benutzt', was: 'feuer' }, { art: 'ereignis', name: 'lagerfeuer', wenn: { art: 'genaehrt' } }],
  },

  // ------------------------------------------------------------------ Spielregeln
  {
    id: 'kodex', titel: 'Der Kodex', rubrik: 'regeln', status: 'erfunden',
    text: 'Was Sie unterwegs entdecken, wird hier festgehalten: Orte, Dinge, Bräuche. Lesen muss das niemand. Unter jedem Eintrag steht, wie sicher die Angabe ist. Wo das Spiel der Spielbarkeit zuliebe von der Wirklichkeit abweicht, ist es vermerkt.',
    ausloeser: { art: 'start' },
  },
  {
    id: 'ausdauer', titel: 'Ausdauer', rubrik: 'regeln', status: 'erfunden',
    text: 'Laufen kostet auf festem Boden nichts, nur der Sprint zehrt, bergauf mehr. Ist die Ausdauer leer, fällt die Figur ins Lauftempo zurück und muss sich erst erholen. In Schnee, Matsch und flachem Wasser strengt schon das Laufen an.',
    ausloeser: { art: 'zustand', was: 'sprint' },
  },
  {
    id: 'schwimmen', titel: 'Schwimmen', rubrik: 'regeln', status: 'erfunden',
    text: 'Im tiefen Wasser schwimmt die Figur von selbst. Ohne Rüstung reicht die Kraft für einen Fluss, im Kettenhemd nur für wenige Züge.',
    abweichung: 'Wem die Kraft ausgeht, der ertrinkt nicht, sondern findet sich am letzten sicheren Ufer wieder.',
    ausloeser: { art: 'zustand', was: 'schwimmt' },
  },
  {
    id: 'ruf', titel: 'Ruf im Dorf', rubrik: 'regeln', status: 'erfunden',
    text: 'Im Weiler kennt jeder jeden. Wer hilft oder etwas schenkt, gilt bald etwas; wer vor Zeugen stiehlt oder Hilfe ausschlägt, über den wird geredet. Der Ruf reicht von −10 bis +10. Davon hängen Arbeit, Handel, offene Türen und die Hunde im Dorf ab, aber auch, wie Räuber und Wache der Figur begegnen.',
    ausloeser: { art: 'ereignis', name: 'ruf' },
  },
  {
    // (Etappe M7)
    id: 'raeuber', titel: 'Räuber und Wegzoll', rubrik: 'alltag', status: 'erfunden',
    text: 'Im Westwald und an der Südfurt lagern Räuber in Zelten und einer Hütte. Wer im Dorf geachtet ist, dem laufen sie nach und verlangen Wegzoll; wer zu ihnen hält, findet Arbeit, einen Hehler und Gaben. Straßenraub war eine echte Gefahr: Friedrich Barbarossa verkündete 1152 einen Landfrieden für das Reich.',
    abweichung: 'Lager, Leute und Namen sind erfunden.',
    ausloeser: { art: 'ereignis', name: 'raeuber', wenn: { art: 'lager' } },
  },
  {
    id: 'wache', titel: 'Die Wache an der Ostfurt', rubrik: 'orte', status: 'erfunden',
    text: 'Zwei Wächter halten den Weg an der Ostfurt im Auge, mit Nasalhelm, Speer und Mandelschild, wie um 1200 üblich. Fremde sprechen sie an, Verrufene weisen sie zurück; wer einen guten Namen hat, dem sagen sie, was sie wissen.',
    abweichung: 'Posten und Wächter sind erfunden; verhaften dürfen sie im Spiel bisher nicht.',
    ausloeser: { art: 'ereignis', name: 'wache', wenn: { art: 'gesehen' } },
  },
  {
    // (Etappe M8)
    id: 'tagesablauf', titel: 'Ein Tag im Weiler', rubrik: 'alltag', status: 'ungeprueft',
    text: 'Der Tag richtet sich nach der Sonne: Gearbeitet wird von Sonnenaufgang bis Sonnenuntergang, außer an Sonn- und Feiertagen, auf Flur und Garten, in Haus und Werkstatt, im Winter auf der Tenne. Mit der Dunkelheit geht man zu Bett.',
    abweichung: 'Pläne und Uhrzeiten der Bewohner sind erfunden; die Feuer im Freien brennen als Spielregel nur abends und im Winter.',
    ausloeser: { art: 'ereignis', name: 'alltag', wenn: { art: 'da', was: 'tisch' } },
  },
  {
    id: 'storch', titel: 'Der Weißstorch', rubrik: 'natur', status: 'ungeprueft',
    text: 'Der Weißstorch baut sein Nest gern auf Dächern und Türmen und nimmt es jedes Jahr wieder. Im März kommt er aus dem Süden zurück, zieht im Sommer die Jungen auf und fliegt im August wieder fort.',
    abweichung: 'Im Spiel brütet ein Paar auf dem First der Scheune; die Zugzeiten folgen den Jahreszeiten des Spiels.',
    ausloeser: { art: 'nahe', geb: 'scheune', r: 40, nurTag: true },
  },
  {
    id: 'bogenschiessen', titel: 'Bogenschießen', rubrik: 'alltag', status: 'ungeprueft',
    text: 'Bogen und Armbrust dienen um 1200 zur Jagd und im Krieg; das Zweite Laterankonzil verbot 1139, sie gegen Christen einzusetzen. Wie auf dem Land geübt wurde, ist kaum überliefert. Am Stand lässt sich für einen Pfennig ein Bogen leihen.',
    abweichung: 'Ringscheiben und Lohn sind Spielregeln; Schießstände mit Erdwällen kennt man vor allem aus dem späteren England.',
    ausloeser: { art: 'ereignis', name: 'bogen', wenn: { art: 'start' } },
  },
  {
    // (Mega-Auftrag N1)
    id: 'laubfall', titel: 'Laubfall', rubrik: 'natur', status: 'ungeprueft',
    text: 'Im Herbst zieht der Baum Nährstoffe aus den Blättern zurück: Das Grün weicht, Gelb und Rot treten hervor, dann löst sich das Blatt. Buchen werden kupfern, Eichen gelbbraun, Apfelbäume gelb bis rötlich. Das Laub deckt den Boden, so weit die Krone reicht, und vergeht im Frühjahr.',
    abweichung: 'Im Spiel dauert der Laubfall Stunden statt Wochen.',
    ausloeser: { art: 'zustand', was: 'laub' },
  },
  {
    id: 'wege-im-regen', titel: 'Wege im Regen', rubrik: 'alltag', status: 'ungeprueft',
    text: 'Wege und Höfe waren meist festgetretene Erde. Nach Regen wurden sie zu Matsch, in Spuren, Mulden und unter den Traufen stand das Wasser. Fuhrwerke blieben stecken, wer konnte, ging am Rand. Gepflastert waren vor allem Straßen und Plätze in Städten, und auch dort nicht überall.',
    abweichung: 'Nässe und Trocknen gehen im Spiel schneller.',
    ausloeser: { art: 'zustand', was: 'matschweg' },
  },
  {
    id: 'kinderspiele', titel: 'Kinderspiele', rubrik: 'alltag', status: 'ungeprueft',
    text: 'Aus mittelalterlichen Siedlungen kennt man Spielzeug aus Holz, Ton und Knochen, etwa Kreisel und Puppen. Laufspiele wie Fangen, Verstecken und Wettlauf sind kaum überliefert, liegen aber nahe. Im Weiler helfen Kinder früh mit: Tiere hüten, Wasser tragen, Holz sammeln.',
    abweichung: 'Hanno, Jutta und Kuno, ihre Spiele und der Dank der Eltern sind erfunden.',
    ausloeser: { art: 'ereignis', name: 'kinderspiel', wenn: { art: 'start' } },
  },
  {
    // (Etappe M10)
    id: 'axt', titel: 'Die Axt', rubrik: 'alltag', status: 'ungeprueft',
    text: 'Mit der Axt fällt man Bäume, schlägt Gestrüpp und spaltet Holz; zum Behauen von Balken dienen Beil und Dechsel. Eine Axt kann auch eine Waffe sein, hier bleibt sie Werkzeug.',
    abweichung: 'Gefällt werden im Spiel nur Sträucher im Dickicht.',
    ausloeser: { art: 'ereignis', name: 'dickicht', wenn: { art: 'start' } },
  },
  // Mega-Auftrag N3: Dorfkirche, Pfarrer und Messgewänder (Fundstellen: experiment/notizen/kirche-recherche.md)
  {
    id: 'dorfkirche', titel: 'Dorfkirche', rubrik: 'orte', status: 'rekonstruktion',
    text: 'Kalkweiße Wände voller Bilder: Heilige in Feldern, unter der Decke ein Mäanderband, im Chor die Apostel, in der Apsis die thronende Gestalt. Davor die geschnitzte Chorschranke, am Altar Kerzen und Messbuch, an der Tür das Weihwasser.',
    abweichung: 'Wandmalerei und Reliquien im Altar sind für Dorfkirchen belegt, das Bildprogramm ist erfunden; Nische, Schranke, Leuchter, Becken und Wachsgaben sind ungeprüft.',
    ausloeser: { art: 'ort', haus: 'kapelle' },
  },
  {
    id: 'pfarrer', titel: 'Der Pfarrer', rubrik: 'alltag', status: 'erfunden',
    text: 'Folkmar, vierundfünfzig, ist ein Bauernsohn aus dem Nachbardorf. Lesen und die Messe hat er bei Mönchen gelernt, der Grundherr hat ihn eingesetzt. Er lebt vom Zehnt und vom Pfarracker, trägt die Tonsur, betet, hält die Messe und hört zu.',
    abweichung: 'Die Person ist erfunden, die Rolle eines Dorfpfarrers ist es nicht. Die tägliche Messe ist vereinfacht.',
    ausloeser: { art: 'gesprochen', wer: 'pfarrer' },
  },
  {
    id: 'messgewaender', titel: 'Messgewänder', rubrik: 'kleidung', status: 'rekonstruktion',
    text: 'Zur Messe legt der Pfarrer die weiße Albe mit Gürtel an, dazu Schultertuch, Stola und Manipel am linken Arm, darüber die Glockenkasel mit gestickten Borten. Die Farbe folgt dem Kirchenjahr: Weiß, Rot, Schwarz oder Grün.',
    abweichung: 'Die Farbregel stammt aus Rom um 1200, für ein Dorf im Reich ist sie ungeprüft. Die seitlich geraffte Kasel ist eine feste Spielform.',
    ausloeser: [{ art: 'ereignis', name: 'pfarrer', wenn: { art: 'messe' } }, { art: 'ereignis', name: 'pfarrer', wenn: { tracht: 'messe' } }],
  },
  // Mega-Auftrag N5: Gesang in den Kirchen
  {
    id: 'choral', titel: 'Choral', rubrik: 'alltag', status: 'rekonstruktion',
    text: 'Die lateinische Kirche singt einstimmig und ohne Instrumente, in acht Kirchentonarten. Die Melodien wurden in Klöstern aufgeschrieben, seit dem 11. Jahrhundert auch auf Linien. Ein Vorsänger stimmt an, die übrigen setzen ein.',
    abweichung: 'Die Melodien folgen Choralbüchern des 20. Jahrhunderts; ob man sie um 1180 genau so sang, ist ungeprüft. Die Stimme erzeugt das Spiel.',
    ausloeser: { art: 'ereignis', name: 'musik', wenn: { art: 'beginn' } },
  },
  {
    id: 'messe', titel: 'Die Messe', rubrik: 'alltag', status: 'rekonstruktion',
    text: 'Am Sonntag und an Festen feiert der Pfarrer die Messe mit der Gemeinde, auf Latein. Vorher besprengt er die Leute mit Weihwasser, dann folgen Kyrie und Gloria; im Advent und in der Fastenzeit entfällt das Gloria.',
    abweichung: 'Stark verkürzt. Alleluia und Gesang zur Gabenbereitung singt das Dorf nur in der Osterzeit, und zwar die des Ostertags.',
    ausloeser: { art: 'ereignis', name: 'pfarrer', wenn: { art: 'messe' } },
  },
  {
    id: 'kirchenjahr', titel: 'Das Kirchenjahr', rubrik: 'zeit', status: 'rekonstruktion',
    text: 'Das Jahr der Kirche beginnt mit dem Advent. Weihnachten, Ostern und Pfingsten gliedern es, dazwischen liegen Fastenzeit, Osterzeit und viele Heiligenfeste. Mit ihm wechseln Farbe der Gewänder und Gesänge.',
    abweichung: 'Im Spiel ist das Jahr gerafft; Ostern liegt fest am 9. April, jeder siebte Tag ist Sonntag (vorläufig).',
    ausloeser: { art: 'ereignis', name: 'kirchenjahr' },
  },
  // Mega-Auftrag N5.4: je Gesang ein Eintrag (Daten in src/daten/gesang-kodex.js)
  ...GESANG_KODEX,
  // Mega-Auftrag, Teil S: die Stadt (Daten in src/daten/stadt-kodex.js)
  ...STADT_KODEX,
  // Mega-Auftrag N4: Getreide und Schneise
  {
    id: 'korn', titel: 'Stehendes Korn', rubrik: 'alltag', status: 'ungeprueft',
    text: 'Wer durch stehendes Getreide geht oder reitet, tritt eine Gasse: Die Halme knicken und legen sich in die Laufrichtung. Schaden an der Saat ärgerte den, dem der Acker gehörte.',
    abweichung: 'Im Spiel bleibt die Gasse bis zur Ernte; ob und wie weit sich Halme wieder aufrichten, ist ungeprüft. Halmhöhe und Dichte sind vereinfacht.',
    ausloeser: { art: 'ereignis', name: 'flur', wenn: { art: 'schneise' } },
  },
  // Gasthaus (Nebenzweig gasthaus, eingebaut in Etappe M6): neun Einträge, Daten in src/daten/gasthaus-kodex.js
  ...GASTHAUS_KODEX,
];
