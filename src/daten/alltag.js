// Alltag der Dorfbewohner (Etappe M8): Wohnung, Tagesplan, Orte und die Sätze, mit denen Nachbarn sagen, wo jemand
// gerade ist. Erfunden wie der Weiler; als Muster dienen allgemein bekannte Abläufe eines Bauernjahrs (Feldarbeit vom
// Frühjahr bis zur Ernte, Dreschen und Holzarbeit im Winter, früh zu Bett, zwei Mahlzeiten am Tag). Quellenstatus im
// Kodex „Ein Tag im Weiler“: Rekonstruktion bzw. erfunden.
//
// Koordinaten: relativ zur Dorfmitte (wie in daten/dorf.js), Feldplätze in Weltkoordinaten (die Flur liegt südlich).
// Pläne: Liste von [ab Uhr, Tätigkeit, Zusatz]; die Tätigkeit gilt bis zum nächsten Eintrag (über Mitternacht weiter).
// Zusatz: { winter: andere Tätigkeit } (im Winter statt dieser), { nurWenn: 'feuer' } (nur wenn das Dorffeuer brennt,
// sonst die Tätigkeit „herd“ oder die unter sonst genannte).
// Tätigkeiten:
//   routine  der bisherige Ablauf des Bewohners (Wasser holen, Runde gehen, schmieden, stehen, am Feuer sitzen)
//   herd     im eigenen Haus am Herd (sitzen oder stehen; Spinnen, Kochen)
//   tisch    essen am Tisch (ohne Tisch am Herd)
//   bett     schlafen
//   arbeit   im Haus am Gerät des Hauses (Webstuhl, Werkbank, Mörser)
//   feld     Feldarbeit auf dem eigenen Streifen (nicht im Winter)
//   garten   im Krautgarten hacken
//   holz     Holz hacken am Holzstoß
//   scheune  dreschen auf der Tenne
//   backofen am Backofen
//   feuer    am Dorffeuer sitzen (nur wenn es brennt)
// Mega-Auftrag N3, nur der Pfarrer (Plätze in der Kirche, src/daten/kirche.js; Ablauf der Messe in der Erweiterung
// „dorfkirche“):
//   gebet      kniet im Chor vor dem Altar
//   laeuten    zieht im Chor am Glockenseil (am Sonntag und an Festen ruft die Glocke die Gemeinde)
//   ankleiden  legt an der Truhe im Chor die Messgewänder an; auskleiden: legt sie wieder ab
//   messe      steht am Altar und hält die Messe

// Wohnung je Bewohner (Kennung des Hauses)
export const WOHNUNG = {
  baeuerin1: 'wohnhaus1', bauer1: 'wohnhaus1',
  bauer2: 'steinhaus', baeuerin2: 'steinhaus',
  schmied: 'leiterhaus',
  magd: 'wohnhaus2',
  knecht: 'wohnhaus3',
  alte: 'wohnhaus4',
  pfarrer: 'pfarrhaus',
};

// Plätze im Haus (relativ zur Gebäudemitte): herd/tisch: Kennung eines Sitzes (daten/dorf.js) oder Standplatz
// [x, z, Blick]; arbeit: Standplatz mit Art der Bewegung; aufstieg: Fuß von Treppe oder Leiter (Bett im Obergeschoss)
export const HAUS = {
  wohnhaus1: { herd: { sitz: 'wohnhaus1-hocker-1' }, herd2: { stand: [0.3, -0.75, 0] }, tisch: { sitz: 'wohnhaus1-hocker-3' }, tisch2: { sitz: 'wohnhaus1-bank-4' } },
  steinhaus: { herd: { stand: [1.7, 1.7, 1.57], arbeit: 'ruehren' }, herd2: { stand: [2.3, 0.95, 3.14], arbeit: 'ruehren' }, tisch: { sitz: 'steinhaus-stuhl-3' }, tisch2: { sitz: 'steinhaus-bank-2' }, aufstieg: [2.4, -2.5] },
  leiterhaus: { herd: { sitz: 'leiterhaus-bank-3' }, tisch: { sitz: 'leiterhaus-hocker-2' }, aufstieg: [2.1, -1.95] },
  wohnhaus2: { herd: { sitz: 'wohnhaus2-hocker-1' }, tisch: { sitz: 'wohnhaus2-bank-6' }, arbeit: { stand: [1.45, -1.25, 3.14], arbeit: 'weben' } },
  wohnhaus3: { herd: { sitz: 'wohnhaus3-hocker-8' }, tisch: { sitz: 'wohnhaus3-hocker-8' }, arbeit: { stand: [-1.45, -1.15, 3.14], arbeit: 'beil' } },
  wohnhaus4: { herd: { sitz: 'wohnhaus4-hocker-1' }, tisch: { sitz: 'wohnhaus4-hocker-4' }, arbeit: { stand: [1.6, 0.0, 1.57], arbeit: 'ruehren' } },
  pfarrhaus: { herd: { sitz: 'pfarrhaus-hocker-1' }, tisch: { sitz: 'pfarrhaus-stuhl-4' } },
};

// Plätze im Freien (relativ zur Dorfmitte, Feld in Weltkoordinaten): [x, z, Blick]
export const ORTE = {
  feld: { bauer1: [-18, 186, 3.14], bauer2: [4, 192, 3.14], baeuerin2: [8, 196, 3.14], knecht: [20, 189, 3.14] },
  garten: { baeuerin1: [-18.4, -15.2, 0], baeuerin2: [-19.6, -17.4, 1.2] },
  holz: { bauer1: [-8.15, -18.4, 3.14], knecht: [8.1, -20.3, 3.14], bauer2: [-10.6, 20.9, 3.14] },
  // (Tenne der Scheune, relativ zur Gebäudemitte)
  scheune: { bauer2: [-0.5, 0.6, 1.57], knecht: [0.6, -0.2, -1.57], bauer1: [0.2, 1.4, 3.14] },
  backofen: { baeuerin2: [15.6, -24.5, 1.57] },
  // Sitze an den Dorffeuern (feuer1: sitz1 … sitz3, feuer2: bank2)
  feuer: { bauer1: 'sitz3', alte: 'sitz1', knecht: 'sitz2', schmied: 'bank2', bauer2: 'bank2-b' },
};

// Wegenetz im Freien (relativ zur Dorfmitte); dazu kommen die Punkte vor den Türen. Verbunden wird, was freie Sicht
// hat (beim ersten Gebrauch geprüft). Der letzte Punkt liegt am Nordtor der Flur.
export const NETZ = [
  [0, 0], [3.5, 7], [-2, 10], [0, -10], [0, -20], [-4, -25], [5, -25], [-18, 0], [-4, 24], [0, 30], [8, -8], [-8, -8],
  [5, 16], [-6, 16], [-17, -11], [20, 0], [-14, -22], [14, -11], [14, -27], [-16, -6], [12, 15.5], [-18, 12], [0, 50], [0, 75.8],
  // (zur Weide: zwischen Garten und Stall hindurch bis vor das Gatter)
  [-20, -22.5], [-25.5, -23.5],
];

// Tagespläne
export const PLAENE = {
  // Gertrud: Wasser holen am Morgen und am Nachmittag (ihr bisheriger Weg), dazwischen der Garten
  baeuerin1: [[5.5, 'herd'], [6.5, 'routine'], [11.5, 'tisch'], [12.5, 'garten', { winter: 'herd' }], [16, 'routine'], [18, 'tisch'], [19, 'herd'], [21, 'bett']],
  // Berthold: Feld, im Winter Holz; abends am Feuer (nur wenn es brennt, sonst daheim); sein Platz am Feuer ist sitz3
  bauer1: [[5.5, 'herd'], [6.5, 'feld', { winter: 'holz' }], [11.5, 'tisch'], [12.5, 'feld', { winter: 'scheune' }], [17.5, 'tisch'], [18.5, 'routine', { nurWenn: 'feuer' }], [21.5, 'bett']],
  // Konrad führt morgens und abends die Tiere (Erweiterung „alltag“, nach dem Bedarf der Herde), sonst Feld und Scheune
  bauer2: [[5.5, 'herd'], [7, 'feld', { winter: 'scheune' }], [11.5, 'tisch'], [12.5, 'routine'], [14, 'feld', { winter: 'holz' }], [17.5, 'tisch'], [18.5, 'feuer', { nurWenn: 'feuer' }], [21, 'bett']],
  // Adelheid: Backofen am Morgen, ihr bisheriger Platz am Feuer bei der Scheune (nur wenn es brennt, sonst Backofen
  // bzw. Garten), Garten, Herd
  baeuerin2: [[5.5, 'herd'], [6.5, 'backofen'], [9, 'routine', { nurWenn: 'feuer', sonst: 'backofen' }], [11.5, 'tisch'], [12.5, 'garten', { winter: 'herd' }], [15.5, 'routine', { nurWenn: 'feuer', sonst: 'garten' }], [18, 'tisch'], [19, 'herd'], [21, 'bett']],
  // Wernher: in der Schmiede; abends am Feuer bei der Kirche, wenn es brennt
  schmied: [[5.5, 'herd'], [6.5, 'routine'], [12, 'tisch'], [13, 'routine'], [18, 'tisch'], [19, 'feuer', { nurWenn: 'feuer' }], [21.5, 'bett']],
  // Irmgard: ihre Runde durchs Dorf am Vormittag, am Nachmittag am Webstuhl
  magd: [[5.5, 'herd'], [7, 'routine'], [11.5, 'tisch'], [12.5, 'arbeit'], [16, 'routine'], [18, 'tisch'], [19, 'arbeit'], [21, 'bett']],
  // Dietrich: seine Runde zwischen Stall und Kirche, Feld oder Holz, am Abend in der Werkstatt
  knecht: [[5, 'herd'], [6, 'routine'], [10, 'feld', { winter: 'holz' }], [11.5, 'tisch'], [12.5, 'routine'], [15, 'scheune'], [17.5, 'tisch'], [18.5, 'arbeit'], [20, 'feuer', { nurWenn: 'feuer' }], [21.5, 'bett']],
  // Mechthild: steht gern bei der Kirche und sieht den Leuten zu; daheim Kräuter und Mörser
  alte: [[6, 'herd'], [7.5, 'arbeit'], [9, 'routine'], [11.5, 'tisch'], [13, 'routine'], [16, 'arbeit'], [18, 'tisch'], [19, 'feuer', { nurWenn: 'feuer' }], [20.5, 'bett']],
  // Pfarrer (Mega-Auftrag N3): Gebet am Morgen, am Nachmittag und zur Vesper, Messe am Vormittag (die Gemeinde kommt am
  // Sonntag und an Festen), dazwischen Gang durchs Dorf und daheim
  pfarrer: [[5, 'gebet'], [6, 'tisch'], [6.5, 'routine'], [8.4, 'laeuten'], [8.55, 'ankleiden'], [8.7, 'messe'], [9.75, 'auskleiden'], [9.9, 'herd'], [11.5, 'tisch'], [12.5, 'routine'], [15, 'gebet'], [16, 'herd'], [17.8, 'gebet'], [18.8, 'tisch'], [19.5, 'herd'], [21, 'bett']],
};

// Wo jemand gerade ist: Satz für „Ich suche den Weg.“ und für Nachbarn ({n}: Name)
export const WO = {
  herd: '{n} ist daheim am Herd.',
  tisch: '{n} sitzt daheim beim Essen.',
  bett: '{n} schläft schon. Morgen früh ist {n} wieder auf.',
  arbeit: '{n} arbeitet daheim.',
  feld: '{n} ist draußen auf der Flur, südlich des Dorfs.',
  garten: '{n} ist im Krautgarten beim Wohnhaus im Norden.',
  holz: '{n} hackt Holz am Holzstoß.',
  scheune: '{n} drischt in der Scheune.',
  backofen: '{n} steht am Backofen im Osten.',
  feuer: '{n} sitzt am Feuer.',
  kirche: '{n} ist in der Kirche.',
  gebet: '{n} betet in der Kirche.',
  laeuten: '{n} läutet in der Kirche die Glocke.',
  ankleiden: '{n} ist in der Kirche und bereitet die Messe vor.',
  messe: '{n} hält in der Kirche die Messe.',
  auskleiden: '{n} ist in der Kirche, die Messe ist gerade vorbei.',
  herde: '{n} ist bei den Tieren, zwischen Weide und Stall.',
  routine: {
    baeuerin1: '{n} holt Wasser, zwischen Brunnen und Wohnhaus.',
    bauer1: '{n} sitzt am Feuer im Norden des Dorfplatzes.',
    bauer2: '{n} steht unten am Holzstoß beim Stall.',
    baeuerin2: '{n} steht bei der Scheune am Feuer.',
    schmied: '{n} steht in der Schmiede am Amboss.',
    magd: '{n} läuft im Dorf herum, mal hier, mal da.',
    knecht: '{n} läuft zwischen Stall und Kirche hin und her.',
    alte: '{n} steht vor der Kirche.',
    pfarrer: '{n} geht durchs Dorf und sieht nach den Leuten.',
  },
};

// Sätze beim Ansprechen eines Schlafenden
export const SCHLAF = ['Mmh … Es ist mitten in der Nacht. Morgen.', 'Lasst mich schlafen.', 'Wer ist da? … Morgen früh.'];
