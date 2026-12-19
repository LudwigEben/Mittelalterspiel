// Dorfkirche und Pfarrer (Mega-Auftrag N3). Recherche mit Fundstellen: experiment/notizen/kirche-recherche.md.
// Der Pfarrer ist erfunden (Name, Alter, Herkunft); seine Rolle ist die eines Dorfpfarrers um 1200. Die Gewänder folgen
// den verbreiteten Formen der Zeit (Albe, Amikt, Zingulum, Stola, Manipel, Glockenkasel); Schnitt und Stickerei sind
// Rekonstruktion. Koordinaten: relativ zur Mitte der Kirche (x quer, z längs; der Altar liegt bei −z im Osten).

export const PFARRER = {
  id: 'pfarrer', name: 'Folkmar', alter: 54,
  herkunft: 'Bauernsohn aus dem Nachbardorf. Lesen und die Messe hat er bei den Mönchen gelernt; der Grundherr hat ihn eingesetzt. Seit neunzehn Jahren ist er Pfarrer im Weiler und lebt vom Zehnt und vom Pfarracker.',
  // Kleidung im Alltag: knöchellange Kotte und als Überkleid ein Mantel in gedeckten Farben (kein Rot, kein Grün), dazu
  // die Tonsur
  // (stehen in den Bewohnerdaten, src/daten/dorf.js). Zur Messe:
  messe: { albe: true, amikt: true, borte: 0xc8a24c, mantel: null },
};

// Farbe der Gewänder nach dem Kirchenjahr (Innozenz III., um 1195–1198: Weiß, Rot, Schwarz, Grün; für ein Dorf im Reich
// ungeprüft). Das Jahr läuft im Spiel gerafft (Jahreszeiten in Spielstunden); maßgeblich ist der Anteil des Jahres
// (0 = 1. Januar). Feste: Zeitfenster im Jahresanteil, nach Tagen umgerechnet; Ostern liegt im gerafften Jahr fest
// (vorläufig, bis der Kirchenkalender entschieden ist).
const tag = (monat, t) => ([0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334][monat - 1] + t - 1) / 365;
export const KIRCHENJAHR = {
  farben: { weiss: 0xe9e1cc, rot: 0x8e2420, schwarz: 0x26221e, gruen: 0x2f6b3a },
  // Zeiten [von, bis] im Jahresanteil; was in keiner Zeit liegt, ist grün
  zeiten: [
    { name: 'Weihnachtszeit', von: tag(12, 25), bis: 1, farbe: 'weiss' },
    { name: 'Weihnachtszeit', von: 0, bis: tag(1, 13), farbe: 'weiss' },
    { name: 'Advent', von: tag(11, 30), bis: tag(12, 25), farbe: 'schwarz' },
    { name: 'Fastenzeit', von: tag(2, 22), bis: tag(4, 9), farbe: 'schwarz' },
    { name: 'Osterzeit', von: tag(4, 9), bis: tag(5, 28), farbe: 'weiss' },
    { name: 'Pfingsten', von: tag(5, 28), bis: tag(6, 4), farbe: 'rot' },
  ],
  // Feste mit Messe der Gemeinde: Tag (Jahresanteil) ± fenster Tage
  feste: [
    { name: 'Weihnachten', tag: tag(12, 25), farbe: 'weiss' }, { name: 'Lichtmess', tag: tag(2, 2), farbe: 'weiss' },
    { name: 'Ostern', tag: tag(4, 9), farbe: 'weiss' }, { name: 'Pfingsten', tag: tag(5, 28), farbe: 'rot' },
    { name: 'Johannis', tag: tag(6, 24), farbe: 'weiss' }, { name: 'Peter und Paul', tag: tag(6, 29), farbe: 'rot' },
    { name: 'Mariä Himmelfahrt', tag: tag(8, 15), farbe: 'weiss' }, { name: 'Michaelis', tag: tag(9, 29), farbe: 'weiss' },
    { name: 'Allerheiligen', tag: tag(11, 1), farbe: 'weiss' }, { name: 'Martini', tag: tag(11, 11), farbe: 'weiss' },
  ],
  fensterTage: 4,
  // Sonntag: jeder siebte Spieltag, Tag 1 ist ein Sonntag (vorläufig)
  sonntagJeTage: 7,
};

// Plätze des Pfarrers in der Kirche [x, z, Blick im Raum der Kirche (0 = +z, π = Osten)]
export const PLAETZE = {
  gebet: [-0.35, -8.55, Math.PI],
  laeuten: null,                   // (Standplatz am Glockenseil, aus dem Bau der Kirche)
  truhe: [-0.95, -8.15, -Math.PI / 2],
  messe: [0, -8.98, Math.PI],
};

// Ablauf der Messe in kurzen, ruhigen Abschnitten (Sekunden). Nach dem Segen beginnt es wieder beim Gebet, bis die Zeit
// der Messe um ist. Der Pfarrer steht mit dem Rücken zur Gemeinde zum Altar; zum Segen wendet er sich um.
export const MESSE = [
  { id: 'verneigung', sek: 4 },
  { id: 'weihrauch', sek: 11 },
  { id: 'gebet', sek: 10 },
  { id: 'wandlung', sek: 7 },
  { id: 'segen', sek: 6 },
];

// Was der Pfarrer auf Wunsch sagt (Segen und Rat; Auswahlfeld der Erweiterung „auftraege“)
export const SEGEN = ['Der Herr segne Euch und behüte Euch. Geht in Frieden.', 'Gott sei mit Euch auf allen Wegen.', 'Der Segen des Herrn sei über Euch und Eurem Pferd.'];
export const RAT = [
  'Hört auf die Alten im Dorf. Sie wissen, wo der Boden nach Regen weich wird.',
  'Wer mit leeren Händen kommt, ist trotzdem willkommen. Wer Streit sucht, nicht.',
  'Im Westwald lagern Leute, die nicht von hier sind. Geht dort nicht allein.',
  'Haltet Euer Wort. Im Dorf vergisst man nichts.',
];
