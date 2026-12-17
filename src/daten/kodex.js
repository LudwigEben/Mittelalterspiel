// Kodex (Etappe E7): Einträge des freiwilligen Nachschlagewerks. Behandelt wird nur, was es im Experiment wirklich
// gibt. Jeder Eintrag: Kennung, Titel, Rubrik, Text (mit „abweichung“ zusammen höchstens etwa 60 Wörter, im Ton
// eines Spiels, heutiges Deutsch), Quellenstatus, wahlweise „abweichung“ (Abweichung vom Realismus) und „heute“,
// dazu ein oder mehrere Auslöser. Im Spiel stehen keine Zitate, Titel oder Seitenzahlen; die Fundstellen zu den
// Angaben stehen in experiment/notizen/kodex-quellen.md.
//
// Quellenstatus: 'gesichert' nur, wo eine seriöse Fundstelle die Angabe ausdrücklich stützt; 'umstritten', wo die
// Angaben auseinandergehen; 'rekonstruktion' für Nachbauten und begründete Annahmen; 'erfunden' für den Weiler,
// seine Bewohner und für reine Spielregeln; 'ungeprueft' für alles, was nicht nachgeschlagen werden konnte.
//
// Auslöser (src/erweiterungen/kodex.js):
//   { art: 'start' }                              von Anfang an lesbar
//   { art: 'ort', haus }                          Haus betreten (Kennung, Liste oder ohne Angabe: jedes)
//   { art: 'nahe', geb | ding | baum | dorf: [x, z] | welt: [x, z], r, nurTag }   in der Nähe (Dorf: relativ zur Mitte)
//   { art: 'benutzt', was, phase }                Ablauf an einem Ziel begonnen (phase: 'ende' = sauber beendet)
//   { art: 'aufgehoben', was }, { art: 'gesprochen', wer }
//   { art: 'ereignis', name, wenn: { feld: wert } }   beliebiges Ereignis des Spiels
//   { art: 'zustand', was }                       galopp, trab, furt, schwimmt, eis, schnee, gewitter, regen, nebel,
//                                                 nacht, fackelnacht, kalt, sprint, wald, teich, schritte, faehrte,
//                                                 jahreszeitwechsel
//   { art: 'traegt', was }                        Kleidungsstück oder Ausrüstungsteil angelegt
//   { art: 'tier', arten: [...], wild }           ein Tier dieser Arten in der Nähe
//   { art: 'stunde', stunde, nahe: { … } }        volle Spielstunde (außerhalb des Zeitraffers)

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
  ungeprueft: { name: 'ungeprüft', erklaerung: 'plausibel, aber nicht nachgeschlagen' },
};

export const EINTRAEGE = [
  // ------------------------------------------------------------------ Orte
  {
    id: 'weiler', titel: 'Der Weiler', rubrik: 'orte', status: 'erfunden',
    text: 'Eine Handvoll Höfe um einen Brunnen, dazu Kapelle, Schmiede, Scheune und Stall. Diesen Weiler hat es nie gegeben, darum trägt er auch keinen Namen. Er zeigt, wie eine kleine ländliche Siedlung im Reich um 1200 ausgesehen haben könnte.',
    ausloeser: { art: 'nahe', dorf: [0, 0], r: 40 },
  },
  {
    id: 'kapelle', titel: 'Die Kapelle', rubrik: 'orte', status: 'ungeprueft',
    text: 'Ein schlichter Saal aus Bruchstein, im Osten eine halbrunde Apsis für den Altar, kleine Rundbogenfenster. Statt eines Turms sitzt ein offener Glockenträger auf dem Giebel. Erfunden wie der ganze Weiler.',
    ausloeser: { art: 'nahe', geb: 'kapelle', r: 10 },
  },
  {
    id: 'schmiede', titel: 'Die Schmiede', rubrik: 'orte', status: 'ungeprueft',
    text: 'Esse mit Holzkohle, Blasebalg, Amboss. Der Dorfschmied macht, was Hof und Feld brauchen: Nägel, Sicheln, Messer, Beschläge. Nach einer Seite ist die Werkstatt offen, damit Rauch und Hitze abziehen.',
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
    text: 'Eine seichte Stelle, an der man den Bach zu Fuß oder zu Pferd durchquert. Brücken sind selten und teuer; Wege laufen deshalb dorthin, wo das Wasser flach ist. Manche Stadt trägt ihre Furt bis heute im Namen.',
    ausloeser: { art: 'zustand', was: 'furt' },
  },

  // ------------------------------------------------------------------ Bauen und Wohnen
  {
    id: 'herdstelle', titel: 'Herd ohne Schornstein', rubrik: 'bauen', status: 'ungeprueft',
    text: 'Das Feuer brennt offen am Boden, mitten im Raum. Der Rauch steigt unter das Dach und zieht durch eine Öffnung am First ab. Balken und Stroh werden davon schwarz, Vorräte unter dem Dach haltbar. Einen Schornstein hat ein Bauernhaus noch lange nicht.',
    ausloeser: { art: 'ort', haus: ['wohnhaus1', 'leiterhaus'] },
  },
  {
    id: 'fensterladen', titel: 'Läden statt Glas', rubrik: 'bauen', status: 'ungeprueft',
    text: 'Fensterglas ist kostbar und gehört in Kirchen. Ein gewöhnliches Haus hat kleine Öffnungen, die ein Holzladen verschließt. Offen kommt Licht herein und die Kälte dazu, geschlossen ist es warm und dunkel.',
    ausloeser: { art: 'benutzt', was: 'laden' },
  },
  {
    id: 'brunnen', titel: 'Der Brunnen', rubrik: 'bauen', status: 'ungeprueft',
    text: 'Ein Schacht bis zum Grundwasser, oben ein Kranz, darüber Seil und Eimer. Der Brunnen gehört allen im Weiler. Wer Wasser holt, erfährt nebenbei, was es Neues gibt.',
    ausloeser: { art: 'benutzt', was: 'brunnen' },
  },

  // ------------------------------------------------------------------ Alltag
  {
    id: 'brot', titel: 'Brot', rubrik: 'alltag', status: 'ungeprueft',
    text: 'Dunkel, fest und sättigend: Brot und Getreidebrei sind die tägliche Kost auf dem Land. Gebacken wird auf Vorrat im Backofen, der wegen der Brandgefahr abseits der Häuser steht.',
    ausloeser: { art: 'aufgehoben', was: 'brot' },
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
    abweichung: 'Die Fackel brennt hier unbegrenzt und auch im Regen.',
    ausloeser: { art: 'zustand', was: 'fackelnacht' },
  },

  // ------------------------------------------------------------------ Kleidung
  {
    id: 'kotte', titel: 'Kotte und Beinlinge', rubrik: 'kleidung', status: 'ungeprueft',
    text: 'Die Kotte ist ein weit geschnittenes Gewand aus Wolle, das man über den Kopf zieht und gürtet; bei Männern reicht sie etwa bis zum Knie. An den Beinen sitzen zwei einzelne Beinlinge. Eine Hose im heutigen Sinn kennt die Zeit nicht.',
    ausloeser: { art: 'start' },
  },

  // ------------------------------------------------------------------ Pferd und Reiten
  {
    id: 'gangarten', titel: 'Schritt, Trab, Galopp', rubrik: 'pferd', status: 'ungeprueft',
    text: 'Im Schritt setzt das Pferd die vier Hufe einzeln nacheinander auf, im Trab je zwei schräg gegenüberliegende zugleich. Im Galopp folgt auf drei Hufschläge ein Augenblick, in dem es ganz in der Luft ist. Schnell, aber kein Pferd hält das lange durch.',
    ausloeser: { art: 'zustand', was: 'galopp' },
  },

  // ------------------------------------------------------------------ Natur und Tiere
  {
    id: 'faehrte', titel: 'Fährten', rubrik: 'natur', status: 'ungeprueft',
    text: 'In Schnee und Matsch bleibt stehen, wer vorbeikam. Hirsch, Schaf und Schwein treten zwei Schalen nebeneinander ab, Hund und Fuchs eine Pfote mit Ballen. Eine frische Fährte führt zu dem Tier, das sie gelegt hat.',
    ausloeser: { art: 'zustand', was: 'faehrte' },
  },

  // ------------------------------------------------------------------ Zeit und Wetter
  {
    id: 'jahreszeiten', titel: 'Das geraffte Jahr', rubrik: 'zeit', status: 'erfunden',
    text: 'Austrieb, Ernte, Laubfall, Schnee: Die Jahreszeiten sind hier in einer Sitzung zu erleben.',
    abweichung: 'Eine Jahreszeit dauert nur acht Spielstunden, ein ganzes Jahr also keine anderthalb Spieltage. Auch der Tag ist gerafft: Eine Spielstunde vergeht in vier Minuten.',
    ausloeser: { art: 'zustand', was: 'jahreszeitwechsel' },
  },
  {
    id: 'schnee', titel: 'Schnee', rubrik: 'zeit', status: 'erfunden',
    text: 'Im Schnee kostet schon das Laufen Kraft, und jeder Schritt bleibt als Abdruck stehen, bis Neuschnee ihn zudeckt. Wege verschwinden, Dächer werden weiß. Wer friert, sucht ein Feuer.',
    ausloeser: { art: 'zustand', was: 'schnee' },
  },

  // ------------------------------------------------------------------ Spielregeln
  {
    id: 'kodex', titel: 'Der Kodex', rubrik: 'regeln', status: 'erfunden',
    text: 'Was Sie unterwegs entdecken, wird hier festgehalten: Orte, Dinge, Bräuche. Lesen muss das niemand. Unter jedem Eintrag steht, wie sicher die Angabe ist. Wo das Spiel der Spielbarkeit zuliebe von der Wirklichkeit abweicht, ist es vermerkt.',
    ausloeser: { art: 'start' },
  },
];
