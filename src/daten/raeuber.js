// Räuberlager und Wachposten (Etappe M7). Erfunden wie der Weiler: Lage, Leute und Namen sind ausgedacht (Namen
// für die Zeit gebräuchlich). Die Räuber tragen einfache, dunkle Kleidung ohne Rüstzeug; Zelte aus Leinen und Wolltuch
// über Stangen, eine Hütte aus Flechtwerk mit Strohdach, Feuerstelle mit Kessel auf dem Dreibein. Die Wächter tragen
// Nasalhelm, Speer und Schild. Lage in Weltkoordinaten; Bauteile und Leute relativ zur Mitte (gedreht mit dreh).
// Die Lichtungen sind in den Weltdaten eingeebnet und baumfrei (WELT.ebenen).
// platz: 'sitzt' (am Feuer), 'steht' (Wache am Lagerrand), 'geht' (Runde über punkte)
export const LAGER = [
  {
    id: 'westwald', name: 'Lager im Westwald', x: -240, z: -25, dreh: 0.4, anfuehrer: 'ruprecht',
    zelte: [[-4.6, -3.2, 0.35, 0xb3a37f], [4.2, -4.0, -0.5, 0x8c7656], [-5.2, 4.2, 1.9, 0xa5916c]],
    huette: [3.8, 4.4, -2.5], kiste: [-1.6, -3.6, 0.2], holz: [6.4, 1.4, 1.4], saecke: [[2.0, 5.6], [2.5, 6.1]],
    // freier Sitzstamm am Feuer (für die Figur); die Räuber am Feuer sitzen auf eigenen Stämmen
    stamm: [1.7, -0.3],
    leute: [
      { id: 'ruprecht', kleid: 0x4a3c30, haar: 0x2a1e14, kopf: 'kapuze', kapuze: 0x3a3028, bart: true, platz: 'sitzt', x: -1.7, z: 0.3, gier: 1.75, waffe: 'knueppel' },
      { id: 'kuno', kleid: 0x5a5244, haar: 0x6a4a2a, bart: true, platz: 'steht', x: 2.6, z: 1.6, gier: -2.3, waffe: 'speer' },
      { id: 'gozzo', kleid: 0x3e4438, haar: 0x3a2a1c, kopf: 'kapuze', kapuze: 0x2e3428, platz: 'geht', punkte: [[-7, 6], [6.5, 6.5], [7, -6], [-6.5, -7]] },
    ],
    // Zulauf: Je schlechter der Ruf der Figur im Dorf, desto mehr Leute sammeln sich im Lager (ab „verrufen“ der
    // erste, ab „verhasst“ der zweite)
    zulauf: [
      { id: 'ratold', kleid: 0x50463a, haar: 0x1e1a16, bart: true, platz: 'steht', x: -2.4, z: 6.2, gier: 2.6, ab: 'verrufen', waffe: 'speer' },
      { id: 'lanzo', kleid: 0x5e4e3c, haar: 0x7a5432, kopf: 'kapuze', kapuze: 0x463a2e, platz: 'steht', x: 6.2, z: -1.2, gier: -1.4, ab: 'verhasst', waffe: 'knueppel' },
    ],
  },
  {
    id: 'suedfurt', name: 'Lager an der Südfurt', x: 84, z: 262, dreh: -0.6, anfuehrer: 'wolfhart',
    zelte: [[-4.2, -3.6, 0.2, 0xa89574], [4.4, -3.2, -0.3, 0xb7a682]],
    huette: [-4.0, 4.6, 1.5], kiste: [1.2, 4.4, -0.4], holz: [5.6, 2.8, -1.2], saecke: [[-1.6, -5.2], [-1.1, -5.6]],
    stamm: [-1.7, 0.2],
    leute: [
      { id: 'wolfhart', kleid: 0x5c3a2c, haar: 0x8a6a40, bart: true, platz: 'sitzt', x: 1.7, z: -0.2, gier: -1.6, waffe: 'knueppel' },
      { id: 'hartwig', kleid: 0x44403a, haar: 0x2c2420, kopf: 'kapuze', kapuze: 0x34302a, bart: true, platz: 'steht', x: -2.4, z: 2.4, gier: 0.6, waffe: 'speer' },
      { id: 'eppo', kleid: 0x6a5a40, haar: 0xb08a50, platz: 'geht', punkte: [[-6, -6], [6, -6.5], [6.5, 6], [-6.5, 6.5]] },
    ],
    zulauf: [
      { id: 'bero', kleid: 0x4a4238, haar: 0x3c2c1e, kopf: 'kapuze', kapuze: 0x3a332a, platz: 'steht', x: 2.8, z: 5.6, gier: 3.0, ab: 'verrufen', waffe: 'knueppel' },
      { id: 'azzo', kleid: 0x6a4a34, haar: 0x2a2018, bart: true, platz: 'steht', x: -6.0, z: -1.0, gier: 1.2, ab: 'verhasst', waffe: 'speer' },
    ],
  },
];

// Wachposten an der Ostfurt: Unterstand mit Bank und Feuer am Weg westlich der Furt; Heinrich steht am Weg,
// Arnold sitzt am Unterstand
// (Lage: Der Unterstand steht nördlich des Ostwegs, die Front nach Süden zum Weg; Heinrich steht am Wegrand und
// blickt nach Osten zur Furt, Arnold sitzt auf der Bank im Unterstand)
export const WACHE = {
  id: 'ostfurt', name: 'Wachposten an der Ostfurt', x: 104, z: 6, dreh: 0.15, feuer: [0.2, 2.8],
  leute: [
    { id: 'heinrich', kleid: 0x6a3a2c, haar: 0x4a3524, bart: true, platz: 'steht', x: 0.05, z: 9.7, gier: 1.45, schild: 0x8a2a22 },
    { id: 'arnold', kleid: 0x3f4a5c, haar: 0x7a5a3a, platz: 'sitzt', x: -0.5, z: -0.45, gier: 0, schild: 0x2a4a7a },
  ],
};
