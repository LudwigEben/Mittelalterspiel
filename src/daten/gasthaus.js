// Gasthaus des Weilers (Nebenzweig gasthaus): ein erfundenes Dorfgasthaus um 1200, kein realer Ort.
// Quellenstatus: erfunden. Bauweise und Einrichtung als vorsichtige Annahme nach der historischen Linie des Auftrags
// (Erdgeschoss aus Bruchstein, darüber Ständerfachwerk mit Lehmgefachen, steiles Schindeldach ohne Gauben, Rauchabzug
// durch Öffnungen in den Giebeln, offene Herdstelle, Lehmboden mit Binsen, Bretter auf Böcken als Tische,
// Schanktisch aus Brettern auf Fässern, Fenster mit Läden und Horn oder Pergament). Die Einstufung jeder Angabe
// steht in der Abweichungstabelle (gasthaus/BERICHT-G1.md) und im Kodex (gasthaus-kodex.js).
//
// Koordinaten: Lage relativ zur Dorfmitte (x nach Osten, z nach Süden); alles andere in Gebäudekoordinaten:
// x entlang der Traufseite (Breite b), z in die Tiefe (t), +z ist die Vorderseite mit der Tür; y über dem Boden
// des Erdgeschosses. dreh: Drehung um die Hochachse (ohne Drehung zeigt die Tür nach Süden).
const P = Math.PI;

export const GASTHAUS = {
  id: 'gasthaus', name: 'Gasthaus', status: 'erfunden',
  hinweis: 'Erfundenes Gasthaus am Rand des Weilers. Kein realer Ort.',
  // Lage für die Vorschau am Westrand des Dorfs, Tür nach Süden (der Vorschlag für den Einbau folgt in EINBAU.md)
  lage: { x: -27, z: 4, dreh: 0 },
  b: 11, t: 8,
  // Erdgeschoss aus Bruchstein: hoehe = Oberkante der Dielen im Obergeschoss, wand = Mauerstärke,
  // balken = Höhe der Deckenbalken (darüber 5 cm Dielen)
  eg: { hoehe: 2.85, wand: 0.5, balken: 0.26, dielen: 0.06 },
  // Obergeschoss: Ständerfachwerk auf einer Schwelle über der Mauer; hoehe = Schwelle bis Oberkante Rähm
  og: { hoehe: 2.4, wand: 0.2, holz: 0.2, pfostenVorn: 1.35, pfostenGiebel: 1.3 },
  // Satteldach mit Holzschindeln, First entlang x: Steigung (Höhe je halbe Spannweite), Dicke, Überstand (die Traufe
  // reicht tief herunter, bis unter die Oberkante der Fenster im Obergeschoss)
  dach: { steil: 1.2, dicke: 0.12, traufe: 0.95, giebel: 0.44, first: 0.26, rauchloch: 0.9 },
  tuer: { x: -0.2, breite: 1.0, hoehe: 2.2 },        // (Mega-Auftrag 4.1: 2,2 statt 2,1)
  // Fenster: seite, pos (Mitte entlang der Wand), stock (0 Stein, 1 Fachwerk), laden ('offen' | 'zu' | 'halb')
  fenster: [
    { seite: 'vorn', pos: -3.4, stock: 0, laden: 'offen' },
    { seite: 'vorn', pos: 2.6, stock: 0, laden: 'offen' },
    { seite: 'hinten', pos: 1.2, stock: 0, laden: 'zu' },
    { seite: 'hinten', pos: 4.0, stock: 0, laden: 'halb' },
    { seite: 'links', pos: -2.4, stock: 0, laden: 'zu' },
    { seite: 'rechts', pos: 1.25, stock: 0, laden: 'offen' },
    { seite: 'vorn', pos: -3.375, stock: 1, laden: 'zu' },
    { seite: 'vorn', pos: 0.675, stock: 1, laden: 'halb' },
    { seite: 'vorn', pos: 3.375, stock: 1, laden: 'offen' },
    { seite: 'hinten', pos: -2.025, stock: 1, laden: 'zu' },
    { seite: 'hinten', pos: 2.025, stock: 1, laden: 'offen' },
    { seite: 'links', pos: 0.65, stock: 1, laden: 'zu' },
    { seite: 'rechts', pos: -0.65, stock: 1, laden: 'offen' },
  ],
  // Steile Holztreppe an der linken Giebelwand: Fuß vorn bei z, steigt nach hinten; Luke darüber
  treppe: { x0: -5.0, x1: -4.12, z: 2.95, stufen: 14, auftritt: 0.25 },
  // Öffnung in der Decke über dem Herd (der Rauch zieht ins Obergeschoss und durch die Giebel ab)
  rauchloch: { x0: 1.55, x1: 3.25, z0: -1.3, z1: 0.4 },
  // Offene Herdstelle: gemauerter Block mit Lehmplatte
  herd: { x: 2.4, z: -0.45, b: 1.5, t: 1.3, h: 0.26 },
  // Schanktisch: Bretter auf drei stehenden Fässern; der Wirt steht dahinter (kleineres z)
  schanktisch: { x: -1.9, z: -1.55, l: 2.4, t: 0.56, h: 1.0 },
  // Fasslager an der Rückwand hinter dem Schanktisch: zwei liegende Fässer auf einem hohen Lagergestell (Fassbock,
  // hoch = Oberkante der Lagerbalken; so liegt der Zapfhahn in Griffhöhe); das Fass mit zapf: true ist angestochen (Zapfhahn vorn)
  fasslager: { x: -2.85, z: -3.0, l: 1.75, hoch: 0.9, faesser: [{ dx: -0.4 }, { dx: 0.4, zapf: true }] },
  // Tische (Bretter auf Böcken) mit Bänken; laengs: Platte entlang x
  tische: [
    { id: 't1', x: -2.25, z: 1.0, l: 2.2, t: 0.76, baenke: [-1, 1], gedeck: 'voll',
      // Plätze (px: Lage entlang des Tischs, s: Bankseite); becher: false, wenn der Gast seinen Becher in der Hand hält
      plaetze: [{ px: -0.22, s: -1, becher: false }, { px: -0.95, s: -1, becher: true }, { px: 0.15, s: 1, becher: false, ohneLoeffel: true }] },
    { id: 't2', x: 2.55, z: 2.35, l: 2.1, t: 0.74, baenke: [-1, 1], gedeck: 'halb' },
  ],
  // weitere Einrichtung des Erdgeschosses
  moebel: [
    { art: 'hocker', x: 2.4, z: 0.95, dreh: P },            // am Herd (Blick zum Feuer)
    { art: 'hocker', x: 3.85, z: -0.5, dreh: -P / 2 },
    { art: 'bank', x: 3.7, z: -3.15, l: 2.0, dreh: 0 },     // Wandbank an der Rückwand
    { art: 'truhe', x: -0.1, z: -3.12, dreh: 0 },
    // Wandbretter neben dem Fasslager (erreichbar für den Wirt): unten Becher und Krüge, oben Waldglas und Vorräte;
    // ausgabe: Lage der Gefäße, die der Wirt für Bestellungen nimmt (Abstand vom linken Ende)
    { art: 'regal', x: -1.2, z: -3.45, l: 1.7, hoehen: [1.45, 1.85],
      // feste Dinge [art, Lage entlang des Bretts (Mitte = 0), Brett (0 unten, 1 oben)]
      dinge: [['krug', -0.7, 0], ['becherGrau', 0.0, 0], ['brot', 0.74, 0],
        ['glas', -0.72, 1], ['glas', -0.42, 1], ['becher', -0.12, 1], ['krug', 0.16, 1], ['faesschen', 0.48, 1], ['horn', 0.74, 1]],
      // Gefäße, die der Wirt für Bestellungen nimmt (beweglich, gasthaus/modul/gasthaus/schank.js)
      ausgabe: [{ art: 'becher', a: -0.5 }, { art: 'becher', a: -0.37 }, { art: 'daube', a: -0.22 }, { art: 'metkrug', a: 0.16 }, { art: 'weinkrug', a: 0.37 }, { art: 'brett', a: 0.56 }, { art: 'glas', a: -0.57, brett: 1 }] },
    { art: 'regal', x: 4.95, z: 2.2, l: 1.2, hoehen: [1.55], dreh: -P / 2 },
    { art: 'kienspan', x: 4.5, z: 1.4 },
    { art: 'kienspan', x: -3.85, z: -0.6 },
    { art: 'holzvorrat', x: 4.55, z: 0.15 },
    { art: 'besen', x: -4.85, z: -3.3 },
    { art: 'eimer', x: -4.25, z: -2.6 },
    { art: 'saecke', x: -4.55, z: 0.55 },                    // unter der Treppe
    { art: 'zapfen', x: 4.98, z: -2.2, dreh: -P / 2 },       // Holzzapfen mit Mantel und Hut
  ],
  // Obergeschoss: Schlaf- und Vorratsraum mit Strohlagern
  oben: [
    { art: 'stroh', x: 3.9, z: 2.9, dreh: P / 2 },
    { art: 'stroh', x: 2.3, z: 2.9, dreh: P / 2 },
    { art: 'stroh', x: 4.6, z: -1.6, dreh: 0 },
    { art: 'stroh', x: 0.6, z: 2.9, dreh: P / 2 },
    { art: 'truhe', x: -1.2, z: -3.4, dreh: 0 },
    { art: 'saecke', x: -3.2, z: -3.2 },
    { art: 'saecke', x: -0.2, z: -3.3 },
    { art: 'faesser', x: -4.7, z: -3.0 },
    { art: 'korb', x: -2.6, z: -2.9 },
    { art: 'stange', x: 2.4, z: -0.45 },                     // Räucherstange über dem Rauchloch (Schinken, Würste)
  ],
  // Außenanlagen (Gebäudekoordinaten)
  aussen: [
    { art: 'vordach', x: -0.2, tief: 1.55, breite: 2.3 },
    { art: 'bank', x: -2.75, z: 4.28, l: 1.9, dreh: P },
    { art: 'bank', x: 2.45, z: 4.28, l: 1.9, dreh: P },
    { art: 'fass', x: 4.75, z: 4.6 }, { art: 'fass', x: 5.25, z: 5.25, kipp: 0.1 }, { art: 'fass', x: 4.45, z: 5.4, liegt: true },
    { art: 'fass', x: -4.5, z: 4.55 }, { art: 'fass', x: -5.05, z: 5.15 },
    { art: 'anbinde', x: 3.2, z: 7.4 },
    { art: 'troege', x: 5.0, z: 7.0 },
    { art: 'holzstoss', x: 6.0, z: -1.0, l: 4.0 },
    { art: 'zeichen', x: 1.6 },                              // Hauszeichen: Kranz an einer Stange über der Tür
  ],
  // Leute im Gastraum (Gebäudekoordinaten). Tracht wie die Dorfbewohner (src/daten/dorf.js); haltung: Grundhaltung
  // (steht | sitzt, sitz = Höhe der Sitzfläche). haende: Ruhelage der Hände [links, rechts] relativ zur Figur als
  // [seitlich (+ links), Höhe über dem Boden, vorwärts] oder null (hängt); halten: Gegenstand je Hand [links, rechts].
  // ablauf: Tagesablauf im Gasthaus (gasthaus/modul/gasthaus/leute.js)
  leute: [
    { id: 'wirt', rolle: 'wirt', frau: false, kleid: 0x7a4b34, haar: 0x4a3524, bart: true, kopf: 'bundhaube', schurz: 0xd6cfbd, massstab: 1.05,
      haltung: 'steht', x: -2.0, z: -2.15, gier: 0, neigung: 0.14, haende: [[0.2, 1.03, 0.36], [-0.24, 1.035, 0.38]], halten: [null, 'tuch'], ablauf: 'wirt' },
    { id: 'magd', rolle: 'magd', frau: true, kleid: 0x5d6878, haar: 0xe2dccb, aermel: 'kurz',
      haltung: 'steht', x: -0.45, z: -1.3, gier: -P / 2, neigung: 0.04, haende: null, halten: [null, null], ablauf: 'magd' },
    { id: 'herdgast', rolle: 'gast', frau: false, kleid: 0x6b6450, haar: 0x8a8070, bart: true, kopf: 'kapuze', kapuze: 0x4f4a3a,
      haltung: 'sitzt', x: 2.4, z: 0.95, sitz: 0.46, gier: P, neigung: 0.22, haende: [[0.15, 0.88, 0.52], [-0.17, 0.66, 0.36]], halten: [null, 'becher'], ablauf: 'herdgast' },
    { id: 'gast1', rolle: 'gast', frau: false, kleid: 0x58683f, haar: 0x6b4a2c,
      haltung: 'sitzt', x: -2.55, z: 0.42, sitz: 0.46, gier: 0, neigung: 0.12, haende: [[0.2, 0.83, 0.4], [-0.16, 0.8, 0.38]], halten: ['becher', null], ablauf: 'gast1' },
    { id: 'gast2', rolle: 'gast', frau: false, kleid: 0x8a5a3c, haar: 0xb8955a, bart: true,
      haltung: 'sitzt', x: -2.0, z: 1.58, sitz: 0.46, gier: P, neigung: 0.18, haende: [[0.22, 0.83, 0.42], [-0.13, 0.84, 0.43]], halten: ['becher', 'loeffel'], ablauf: 'gast2' },
    { id: 'reisender', rolle: 'reisender', frau: false, kleid: 0x4a4b55, haar: 0x3a2a1c, kopf: 'kapuze', kapuze: 0x3f3a30, bart: true,
      haltung: 'steht', x: -1.2, z: -0.98, gier: P, neigung: 0.08, haende: [[0.24, 1.03, 0.43], [-0.12, 1.08, 0.36]], halten: [null, 'becher'], ablauf: 'reisender' },
  ],
  // Freie Sitzplätze für die Spielfigur (Gebäudekoordinaten): Sitzpunkt, Blickrichtung, Möbel (Mitte, halbe Länge),
  // tisch: Höhe der Tischplatte oder null
  sitze: [
    { id: 't2-n1', x: 2.05, z: 1.77, gier: 0, tisch: 0.76, mx: 2.55, mz: 1.77, halb: 0.95 },
    { id: 't2-n2', x: 3.05, z: 1.77, gier: 0, tisch: 0.76, mx: 2.55, mz: 1.77, halb: 0.95 },
    { id: 't2-s1', x: 2.05, z: 2.93, gier: P, tisch: 0.76, mx: 2.55, mz: 2.93, halb: 0.95 },
    { id: 't2-s2', x: 3.05, z: 2.93, gier: P, tisch: 0.76, mx: 2.55, mz: 2.93, halb: 0.95 },
    { id: 't1-n', x: -1.6, z: 0.42, gier: 0, tisch: 0.76, mx: -2.25, mz: 0.42, halb: 1.0 },
    { id: 't1-s', x: -2.95, z: 1.58, gier: P, tisch: 0.76, mx: -2.25, mz: 1.58, halb: 1.0 },
    { id: 'hocker', x: 3.85, z: -0.5, gier: -P / 2, tisch: null, mx: 3.85, mz: -0.5, halb: 0.2 },
    { id: 'wand1', x: 3.35, z: -3.15, gier: 0, tisch: null, mx: 3.7, mz: -3.15, halb: 1.0 },
    { id: 'wand2', x: 4.15, z: -3.15, gier: 0, tisch: null, mx: 3.7, mz: -3.15, halb: 1.0 },
  ],
  // Feste Punkte der Abläufe (Gebäudekoordinaten; y über dem Boden des Erdgeschosses; gier: Blickrichtung)
  orte: {
    ausgabe: { x: -2.45, y: 1.0, z: -1.55 },           // hier stellt der Wirt das Bestellte ab
    gastStand: { x: -2.45, z: -0.98, gier: P },         // hier steht die Spielfigur beim Bestellen und Trinken
    wirt: { x: -2.0, z: -2.15, gier: 0 },               // Platz des Wirts hinter dem Schanktisch
    wirtAusgabe: { x: -2.45, z: -2.08, gier: 0 },
    wirtReisender: { x: -1.3, z: -2.08, gier: 0 },
    wirtRegal: { x: -1.32, z: -2.92, gier: P },         // vor den Wandbrettern
    wirtZapf: { x: -2.45, z: -2.12, gier: P },          // vor dem angestochenen Fass
    wirtFass2: { x: -3.25, z: -2.12, gier: P },         // vor dem zweiten Fass (zum Anstechen)
    muenzen: { x: -1.62, y: 1.0, z: -1.66 },            // Geldbeutel und Münzen des Wirts auf dem Schanktisch
    reisenderBecher: { x: -1.05, y: 1.0, z: -1.5 },    // hier stellt der Reisende seinen Becher zum Nachfüllen ab
    magdKrug: { x: -0.88, y: 1.0, z: -1.42 },             // Krug der Magd am rechten Ende des Schanktischs
    magdSchale: { x: -0.86, y: 1.0, z: -1.7 },         // Schale mit Löffel (für den Eintopf)
    putzBecher: { x: -1.78, y: 1.0, z: -1.74 },           // Becher, den der Wirt mit dem Tuch reibt
    schlaegel: { x: -2.04, y: 0.91, z: -2.62 },         // Holzschlägel auf dem Lagerbalken (zum Anstechen)
    kelle: { x: 1.74, y: 0.28, z: -0.18 },              // Schöpfkelle auf dem Rand des Herds
    magdSchank: { x: -0.45, z: -1.3, gier: -P / 2 },
    magdTisch1: { x: -0.95, z: 1.05, gier: -P / 2 },    // am Ende von Tisch t1
    krugTisch1: { x: -1.32, y: 0.76, z: 1.05 },
    magdTisch2: { x: 1.25, z: 2.35, gier: P / 2 },      // am Ende von Tisch t2 (wischen)
    magdHerd: { x: 1.42, z: -0.32, gier: P / 2 },       // am Herd (Eintopf rühren und schöpfen)
    magdAusgabe: { x: -1.75, z: -0.95, gier: P },       // vor dem Schanktisch (bringt den Eintopf)
    ausgabeMagd: { x: -2.15, y: 1.0, z: -1.42 },        // dort stellt die Magd die Schale mit dem Eintopf ab
    // Wege im Raum (frei von Möbeln): Knoten, zwischen denen die Leute gehen
    wege: {
      schank: [-0.45, -1.3], mitte: [-0.3, 0.15], t1: [-0.95, 1.05], t2: [1.25, 2.35], gang: [0.9, 1.5],
      herd: [1.42, -0.32], vorSchank: [-1.6, -0.75], ausgabe: [-1.75, -0.95],
      wirt: [-2.0, -2.15], wirtAusgabe: [-2.45, -2.08], wirtReisender: [-1.3, -2.08], wirtRegal: [-1.32, -2.92], wirtZapf: [-2.45, -2.12], wirtFass2: [-3.25, -2.12], hinten: [-1.6, -2.4],
    },
  },
};
