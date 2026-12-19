// Tiere des Übungsgeländes (Experiment, Etappe E6): Arten, Gestalt, Verhalten und Orte.
// Alle Arten sind für Mitteleuropa um 1200 unstrittig: Haushuhn, Schaf, Rind, Schwein, Hund; Rothirsch, Reh, Feldhase,
// Rotfuchs, Stockente; Krähe, Mäusebussard, Rauchschwalbe, Star. Bewusst nicht dabei: Fasan und Wildkaninchen (im
// hohen Mittelalter nördlich der Alpen höchstens in Gehegen), Truthuhn (Amerika). Größe und Farbe der Haustiere
// folgen den kleinen, dunklen Landschlägen der Zeit (Rekonstruktion, im Einzelnen ungeprüft).
// Koordinaten: Welt (x nach Osten, z nach Süden). Maße der Gestalt in Metern.

// Stall des Weilers: Tor an der Südseite (dorthin gehen die Stalltiere am Abend und bei starkem Regen).
// Etappe M6: Der Stall ist begehbar; nachts liegen die Tiere dort auf ihren Plätzen (je Gruppe in der Reihenfolge der
// Tiere: x, z, Blickrichtung, Höhe über dem Boden): die Rinder an der Krippe, die Schweine im Koben, die Schafe auf
// der Streu, die Hühner auf der Stange.
export const STALL = {
  tor: [-35, 75.3], innen: [-35, 73.9],
  plaetze: {
    rinder: [[-37.1, 71.45, Math.PI, 0], [-35.9, 71.45, Math.PI, 0]],
    schweine: [[-33.5, 70.6, 0.6, 0], [-32.8, 71.0, -2.3, 0]],
    schafe: [[-34.75, 70.6, 1.57, 0], [-34.6, 71.25, -1.3, 0], [-34.0, 72.1, 0.4, 0], [-33.1, 72.0, -1.2, 0], [-32.8, 72.9, 2.0, 0], [-34.55, 72.85, 1.57, 0]],
    huehner: [[-33.5, 73.08, 0, 1.15], [-33.1, 73.08, 0, 1.15], [-32.7, 73.08, 0, 1.15], [-33.7, 73.32, Math.PI, 1.38], [-33.3, 73.32, Math.PI, 1.38], [-32.9, 73.32, Math.PI, 1.38], [-32.5, 73.32, Math.PI, 1.38]],
  },
};

// Weide am Nordwestrand des Dorfs (erfunden wie der Weiler): Stangenzaun mit Gatter an der Südseite
export const WEIDE = {
  x0: -64, x1: -46, z0: 61, z1: 75,
  gatter: { x: -48.6, breite: 2.2 },      // Lücke in der Südseite (Mitte, Breite)
  zaunHoehe: 1.05, pfostenAbstand: 2.25,
};

// Weg von der Weide zum Stall: durch das Gatter, zwischen Heuhaufen und Zaun hindurch, an der Stallecke vorbei
const HEIMWEG = [[WEIDE.gatter.x, WEIDE.z1 - 1.2], [WEIDE.gatter.x, WEIDE.z1 + 1.5], [-44.6, 75.8], [-40.6, 73.4], [-37.6, 75.7]];

const P = Math.PI;
// wesen: Verhaltensmuster. tempo: [gehen, fliehen] in m/s. flucht: ab diesem Abstand zur Figur weicht das Tier,
// wach: ab diesem Abstand hebt es den Kopf und sichert. spur: [Art, Maßstab, Schrittlänge in m].
// laut: [Satz der Klang-Erweiterung, Pegel, Pause in s von … bis]. radius: Platzbedarf (Hindernisse).
export const ARTEN = {
  huhn: {
    name: 'Huhn', wesen: 'huhn', tempo: [0.45, 2.7], flucht: 1.9, wach: 3.5, radius: 0.16, schrittLaenge: 0.16, beinAusschlag: 0.6,
    laut: ['huhn', 0.5, [9, 30]], wasserMax: 0.03,
    gestalt: { bau: 'huhn', groesse: 1, farben: { fell: 0x8a5a34, bauch: 0x9a6c44, kopf: 0x7a4a2a, schwanz: 0x3a2c22, fluegel: 0x70482a, schnabel: 0xc8a050, kamm: 0xb03020, bein: 0xb89a50 } },
    toene: [0xffffff, 0xd8c8b0, 0x9a8a80, 0xf0e4d0, 0xb89a78, 0x77706c],
  },
  hahn: {
    name: 'Hahn', wesen: 'huhn', tempo: [0.5, 2.7], flucht: 1.6, wach: 4, radius: 0.18, schrittLaenge: 0.19, beinAusschlag: 0.6, wasserMax: 0.03,
    gestalt: { bau: 'huhn', groesse: 1.22, kamm: 1.9, schwanz: 0.26, farben: { fell: 0x8a4420, bauch: 0x2a2620, kopf: 0xb8742c, schwanz: 0x1c2a24, fluegel: 0x5a2c18, schnabel: 0xc8a050, kamm: 0xb82a1c, bein: 0xb89a50 } },
  },
  schaf: {
    name: 'Schaf', wesen: 'weide', tempo: [0.4, 2.4], flucht: 1.5, wach: 6, radius: 0.34, schrittLaenge: 0.34, beinAusschlag: 0.42, frisst: 1.05,
    spur: ['paarhufer', 0.7, 0.32], laut: ['schaf', 0.46, [22, 70]], wasserMax: 0.12,
    gestalt: { bau: 'vierbeiner', schulter: 0.6, laenge: 0.86, breite: 0.34, tiefe: 0.34, wolle: 0.055, hals: [0.2, 0.7, 0.07], kopf: [0.21, 0.12, 0.13], kopfWinkel: -0.5, schnauze: 0.7,
      ohr: [0.09, 0.05, 0.1], bein: [0.034, 0.022], schwanz: [0.13, 0.03, -1.25], farben: { fell: 0xcfc6b0, kopf: 0x3c342e, bein: 0x3a322c, huf: 0x231f1c, ohr: 0x3c342e, schwanz: 0xc6bca6 } },
    toene: [0xffffff, 0xe6dcc8, 0xf4eee0, 0xa89880, 0xd8d0c0, 0x8a7a68],
  },
  rind: {
    name: 'Rind', wesen: 'weide', tempo: [0.45, 1.3], flucht: 1.2, wach: 7, radius: 0.6, schrittLaenge: 0.62, beinAusschlag: 0.34, frisst: 0.95, modell: 'rind', modellHoehe: 1.42, bewegungen: { steht: 'Idle', geht: 'Walk', frisst: 'Eating', rennt: 'Gallop' },
    spur: ['paarhufer', 1.25, 0.6], laut: ['rind', 0.55, [35, 95]], wasserMax: 0.3,
    gestalt: { bau: 'vierbeiner', schulter: 1.14, laenge: 1.7, breite: 0.56, tiefe: 0.62, hals: [0.46, 0.3, 0.17], kopf: [0.44, 0.24, 0.26], kopfWinkel: -0.75, schnauze: 0.8,
      ohr: [0.15, 0.09, 0.05], horn: [0.24, 0.03, 0.2], bein: [0.07, 0.045], schwanz: [0.72, 0.024, -1.45, true],
      farben: { fell: 0x8a4a28, bauch: 0x9a6038, kopf: 0x7c4224, nase: 0x4a3a34, bein: 0x74401f, huf: 0x2a2420, horn: 0xd8cfb8, quaste: 0x3a2a20 } },
    toene: [0xffffff, 0xc8b8a0, 0x8a7a70],
  },
  schwein: {
    name: 'Schwein', wesen: 'weide', tempo: [0.5, 2.6], flucht: 1.3, wach: 3.5, radius: 0.36, schrittLaenge: 0.36, beinAusschlag: 0.4, frisst: 0.55,
    spur: ['paarhufer', 0.8, 0.34], laut: ['schwein', 0.42, [26, 70]], wasserMax: 0.2,
    gestalt: { bau: 'vierbeiner', schulter: 0.6, laenge: 1.02, breite: 0.33, tiefe: 0.38, kruppe: -0.04, hals: [0.16, 0.08, 0.15], kopf: [0.3, 0.2, 0.2], kopfWinkel: -0.3, schnauze: 0.6,
      ohr: [0.11, 0.09, 0.35], bein: [0.045, 0.028], schwanz: [0.16, 0.014, 0.2], farben: { fell: 0x5c4a40, bauch: 0x6a564a, kopf: 0x54443a, nase: 0x8a6a60, bein: 0x44362e, huf: 0x231f1c } },
    toene: [0xffffff, 0xc0b0a4, 0xe8d0c0],
  },
  hund: {
    name: 'Hofhund', wesen: 'hund', tempo: [1.1, 4.2], flucht: 0, wach: 14, radius: 0.28, schrittLaenge: 0.4, beinAusschlag: 0.55,
    spur: ['pfote', 1.0, 0.36], wasserMax: 0.35,
    gestalt: { bau: 'vierbeiner', schulter: 0.54, laenge: 0.74, breite: 0.22, tiefe: 0.25, hals: [0.2, 0.85, 0.075], kopf: [0.19, 0.14, 0.14], kopfWinkel: -0.15, schnauze: 0.5,
      ohr: [0.08, 0.07, 1.15], bein: [0.036, 0.024], schwanz: [0.3, 0.035, 0.55], farben: { fell: 0x86705a, bauch: 0xb8a488, kopf: 0x7c6650, nase: 0x2a2420, bein: 0x9a866c, schwanz: 0x7a6650 } },
  },
  // Rothirsch: ein Hirsch mit Geweih und Hirschkühe (dasselbe Verhalten, eigenes Netz ohne Geweih)
  // (deckung: flieht ins nächste Dickicht, Etappe M9)
  hirsch: {
    name: 'Rothirsch', wesen: 'wild', deckung: true, tempo: [0.7, 8.5], flucht: 26, wach: 42, radius: 0.5, schrittLaenge: 0.7, beinAusschlag: 0.42, frisst: 0.9, modell: 'hirsch', modellHoehe: 1.62, bewegungen: { steht: 'Idle', geht: 'Walk', frisst: 'Eating', rennt: 'Gallop' },
    spur: ['paarhufer', 1.0, 0.65], wasserMax: 0.5, ruheNach: 14,
    gestalt: { bau: 'vierbeiner', schulter: 1.2, laenge: 1.55, breite: 0.42, tiefe: 0.5, hals: [0.6, 0.95, 0.11], kopf: [0.34, 0.15, 0.17], kopfWinkel: -0.3, schnauze: 0.55, geweih: 0.7,
      ohr: [0.16, 0.08, 0.55], bein: [0.05, 0.027], schwanz: [0.14, 0.035, -1.0], farben: { fell: 0x8e5e3a, bauch: 0xb89a74, hals: 0x7a5234, kopf: 0x86583a, nase: 0x2e2622, bein: 0x74502f, huf: 0x231f1c, horn: 0x8a7458, schwanz: 0xc8b490 } },
  },
  hirschkuh: {
    name: 'Hirschkuh', wesen: 'wild', deckung: true, tempo: [0.7, 8.5], flucht: 28, wach: 44, radius: 0.45, schrittLaenge: 0.65, beinAusschlag: 0.42, frisst: 0.9, modell: 'hirsch', modellHoehe: 1.62, bewegungen: { steht: 'Idle', geht: 'Walk', frisst: 'Eating', rennt: 'Gallop' }, ohneGeweih: true, mass: 0.88,
    spur: ['paarhufer', 0.9, 0.6], wasserMax: 0.5, ruheNach: 14,
    gestalt: { bau: 'vierbeiner', schulter: 1.08, laenge: 1.42, breite: 0.38, tiefe: 0.45, hals: [0.55, 0.95, 0.09], kopf: [0.32, 0.14, 0.16], kopfWinkel: -0.3, schnauze: 0.55,
      ohr: [0.16, 0.08, 0.55], bein: [0.045, 0.025], schwanz: [0.13, 0.03, -1.0], farben: { fell: 0x96663e, bauch: 0xbc9e78, kopf: 0x8c5e3c, nase: 0x2e2622, bein: 0x7a5432, huf: 0x231f1c, schwanz: 0xc8b490 } },
  },
  // Reh (Etappe M9): deutlich kleiner als die Hirschkuh, ohne Geweih (Ricken; die Böcke werfen es im Spätherbst ab),
  // dasselbe Modell, wärmer getönt; ein Schlüpfer, der bei Gefahr ins Dickicht flieht
  reh: {
    name: 'Reh', wesen: 'wild', deckung: true, tempo: [0.7, 8.8], flucht: 24, wach: 40, radius: 0.3, schrittLaenge: 0.5, beinAusschlag: 0.45, frisst: 0.85, modell: 'hirsch', modellHoehe: 1.05, bewegungen: { steht: 'Idle', geht: 'Walk', frisst: 'Eating', rennt: 'Gallop' }, ohneGeweih: true, toene: [0xffe2c4, 0xf4d4b8],
    spur: ['paarhufer', 0.62, 0.48], wasserMax: 0.4, ruheNach: 12,
    gestalt: { bau: 'vierbeiner', schulter: 0.72, laenge: 1.0, breite: 0.27, tiefe: 0.32, hals: [0.38, 0.95, 0.065], kopf: [0.22, 0.1, 0.11], kopfWinkel: -0.3, schnauze: 0.5,
      ohr: [0.12, 0.06, 0.55], bein: [0.032, 0.018], schwanz: [0.05, 0.03, -1.0], farben: { fell: 0xa0603a, bauch: 0xc8a07a, kopf: 0x94583a, nase: 0x2e2622, bein: 0x86502f, huf: 0x231f1c, schwanz: 0xe8e0d0 } },
  },
  hase: {
    name: 'Feldhase', wesen: 'wild', tempo: [0.8, 9.5], flucht: 9, wach: 20, radius: 0.15, schrittLaenge: 0.5, beinAusschlag: 0.7,
    spur: ['pfote', 0.6, 0.55], wasserMax: 0.05, ruheNach: 8,
    gestalt: { bau: 'vierbeiner', schulter: 0.25, laenge: 0.5, breite: 0.16, tiefe: 0.17, kruppe: 0.16, hals: [0.07, 1.0, 0.055], kopf: [0.12, 0.085, 0.09], kopfWinkel: -0.2, schnauze: 0.75,
      ohr: [0.15, 0.045, 1.42], bein: [0.022, 0.015], hinterbein: 1.7, gangfolge: [0, 0.3, P, P + 0.3], schwanz: [0.05, 0.03, 0.7],
      farben: { fell: 0x957650, bauch: 0xc8b494, kopf: 0x8e7048, bein: 0x9a7c56, ohr: 0x7a6040, schwanz: 0xe8e0d0 } },
  },
  fuchs: {
    name: 'Rotfuchs', wesen: 'wild', tempo: [1.3, 7.5], flucht: 16, wach: 30, radius: 0.22, schrittLaenge: 0.34, beinAusschlag: 0.5, frisst: 0.5, modell: 'fuchs', modellHoehe: 0.5, bewegungen: { steht: 'Survey', geht: 'Walk', frisst: 'Survey', rennt: 'Run' },
    spur: ['pfote', 0.75, 0.32], wasserMax: 0.15, ruheNach: 10,
    gestalt: { bau: 'vierbeiner', schulter: 0.38, laenge: 0.68, breite: 0.17, tiefe: 0.19, hals: [0.16, 0.6, 0.055], kopf: [0.17, 0.115, 0.1], kopfWinkel: -0.2, schnauze: 0.36,
      ohr: [0.085, 0.06, 1.25], bein: [0.025, 0.017], schwanz: [0.4, 0.055, -0.22, true],
      farben: { fell: 0xb45a22, bauch: 0xe0d4c0, kopf: 0xb86026, nase: 0x2a2420, bein: 0x2e2622, ohr: 0x2e2622, schwanz: 0xb05a24, quaste: 0xe8e0d0 } },
  },
  ente: {
    name: 'Stockente', wesen: 'ente', tempo: [0.35, 1.9], flucht: 12, wach: 20, radius: 0.2, laut: null,
    gestalt: { bau: 'ente', farben: { fell: 0x7a5e40, brust: 0x8a6a48, kopf: 0x6a5038, hals: 0x745a3e, schnabel: 0xb88a30, fluegel: 0x5e4830, schwanz: 0x54402c } },
  },
  erpel: {
    name: 'Erpel', wesen: 'ente', tempo: [0.35, 1.9], flucht: 12, wach: 20, radius: 0.2,
    gestalt: { bau: 'ente', farben: { fell: 0xb0aca4, brust: 0x5a3426, kopf: 0x1e5236, hals: 0x1e5236, schnabel: 0xc8b040, fluegel: 0x8a8680, schwanz: 0x2a2826 } },
  },
};

// Gruppen: art (bzw. arten im Wechsel), anzahl (Schlüssel in CONFIG.tiere.anzahl), Areal als Kreis [x, z, Radius]
// oder Rechteck [x0, x1, z0, z1]; stall: geht bei Nacht in den Stall (weg: Punkte vom Areal zum Stalltor);
// regenscheu: sucht bei starkem Regen den Stall auf.
export const GRUPPEN = [
  { id: 'huehner', arten: ['huhn', 'hahn', 'huhn', 'huhn', 'huhn', 'huhn', 'huhn'], anzahl: 'huhn', kreis: [-31, 77.6, 5.2], stall: true, regenscheu: true, weg: [] },
  { id: 'schafe', arten: ['schaf'], anzahl: 'schaf', rechteck: [WEIDE.x0 + 1, WEIDE.x1 - 1, WEIDE.z0 + 1, WEIDE.z1 - 1], stall: true, weg: HEIMWEG },
  { id: 'rinder', arten: ['rind'], anzahl: 'rind', rechteck: [WEIDE.x0 + 1.5, WEIDE.x1 - 1.5, WEIDE.z0 + 1.5, WEIDE.z1 - 1.5], stall: true, weg: HEIMWEG },
  { id: 'schweine', arten: ['schwein'], anzahl: 'schwein', kreis: [-29.6, 75.6, 3.2], stall: true, weg: [] },
  // Hofhunde (Etappe M5: je einer an den drei Häusern, die man betreten kann; sie bewachen die Tür). Der Liegeplatz
  // ergibt sich aus der Tür des Hauses (seitlich davor); heim ist nur der Ausweichwert ohne Haus
  { id: 'hund', arten: ['hund'], anzahl: 'hund', heim: [-31.2, 89.6, 2.4], haus: 'wohnhaus1' },
  { id: 'hund2', arten: ['hund'], anzahl: 'hund', heim: [-31.2, 89.6, 2.4], haus: 'steinhaus' },
  { id: 'hund3', arten: ['hund'], anzahl: 'hund', heim: [-31.2, 89.6, 2.4], haus: 'leiterhaus' },
  // Wild: Reviere am Waldrand; nach einer Flucht kehrt es erst nach einer Weile zurück
  { id: 'rotwild', arten: ['hirsch', 'hirschkuh', 'hirschkuh', 'hirschkuh'], anzahl: 'hirsch', kreis: [-58, -37, 20], wild: true },
  // (Etappe M9: Rehe am Waldrand im Südwesten, beim Dickicht; siehe daten/dickicht.js)
  { id: 'rehe', arten: ['reh'], anzahl: 'reh', kreis: [-103, 165, 20], wild: true },
  { id: 'hasen', arten: ['hase'], anzahl: 'hase', kreis: [-78, 12, 34], wild: true },
  { id: 'fuchs', arten: ['fuchs'], anzahl: 'fuchs', kreis: [-84, -34, 22], wild: true, daemmerung: true, bau: [-88, -52] },
  { id: 'enten', arten: ['erpel', 'ente'], anzahl: 'ente', teich: 0 },
];

// Vögel am Himmel: Farbe und Spannweite (m). Krähe und Bussard ganzjährig, Schwalben im Sommerhalbjahr am Dorf,
// Schwärme (Stare) im Herbst.
export const VOEGEL = {
  kraehe: { name: 'Krähe', farbe: 0x1c1c20, spanne: 0.95, schlag: 3.4, ausschlag: 0.6 },
  greif: { name: 'Mäusebussard', farbe: 0x5a4632, spanne: 1.25, schlag: 0, ausschlag: 0, vStellung: 0.14 },
  schwalbe: { name: 'Rauchschwalbe', farbe: 0x1e222e, spanne: 0.38, schlag: 7.5, ausschlag: 0.75, jahreszeiten: ['fruehling', 'sommer'] },
  schwarm: { name: 'Star', farbe: 0x24221f, spanne: 0.46, schlag: 9, ausschlag: 0.7, jahreszeiten: ['herbst'] },
};

// Meldungen der Wachhunde (Etappe M5)
export const HUNDETEXTE = {
  schnuppert: 'Der Hund schnuppert an Ihrer Hand und hört auf zu bellen.',
  frisst: 'Der Hund frisst und wedelt.',
  laesstVorbei: 'Der Hund wedelt und lässt Sie zur Tür.',
  bleibtVorTuer: 'Der Hund ist ruhig, bleibt aber vor der Tür stehen. Im Dorf hat man von Ihnen nichts Gutes gehört.',
  tuer: 'Der Hund steht vor der Tür und lässt Sie nicht vorbei.',
};
