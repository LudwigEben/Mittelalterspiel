// Weltdaten der Stufe 1: ein technisches Übungsgelände.
// Kein realer Ort. Die realen Orte folgen in Stufe 5 als eigene Datendateien
// im selben Format.
// Koordinaten: x nach Osten, z nach Süden, Angaben in Metern.

export const WELT = {
  id: 'uebungsgelaende',
  name: 'Übungsgelände',
  hinweis: 'Technisches Testgelände, kein realer Ort.',
  seed: 1180,
  groesse: 720,        // Kantenlänge des Geländenetzes
  zellen: 360,         // Zellen je Kante (2 m)
  begehbar: 300,       // begehbarer Bereich: ±300 m um die Mitte

  relief: { grundhoehe: 4, amplitude: 7, wellenlaenge: 170, oktaven: 5 },

  huegel: [
    { x: -170, z: -150, hoehe: 26, radius: 110 },
    { x: 190, z: -170, hoehe: 17, radius: 90 },
    { x: 215, z: 190, hoehe: 12, radius: 80 },
    { x: 58, z: -74, hoehe: 15, radius: 14 },   // steile Kuppe (nicht begehbarer Hang)
  ],

  // Eingeebnete Flächen
  ebenen: [{ id: 'uebungsplatz', x: 0, z: 0, radius: 27, rand: 16 }],

  // Flächen mit eigener Untergrundart (Widerstandswerte: CONFIG.untergrund)
  flaechen: [{ id: 'sandbahn', art: 'sand', x: -10, z: 20, radius: 5 }],

  wege: [
    { breite: 3.0, punkte: [[-22, 4], [30, 6], [80, 14], [124, 20], [170, 10], [230, -30], [296, -62]] },
    { breite: 2.4, punkte: [[2, -24], [-10, -70], [-50, -120], [-110, -150], [-168, -150]] },
    { breite: 2.0, punkte: [[-20, 12], [-60, 50], [-98, 76]] },
  ],

  baeche: [
    {
      breite: 4, tiefe: 1.5, pegelStart: 6.5, pegelEnde: 1.0,
      punkte: [[150, -340], [140, -200], [118, -90], [124, 20], [105, 120], [60, 220], [40, 340]],
      furten: [{ x: 124, z: 20, radius: 9, tiefe: 0.3 }],
    },
  ],

  teiche: [{ x: -125, z: 98, radius: 30, tiefe: 2.6 }],

  wald: {
    raster: 7,             // m, ein möglicher Baum je Rasterzelle
    wellenlaenge: 120,     // Größe der Waldflächen
    schwelle: 0.05,        // höher = weniger Wald
    wegAbstand: 4.5,       // m, baumfreier Streifen an Wegen
    wasserAbstand: 3,
    nadelAnteil: 0.3,
  },

  start: { x: -8, z: 6, blick: 1.9 },   // blick: Kamerawinkel in Bogenmaß

  // Hindernisse des Übungsplatzes. Höhe y relativ zum Boden am Standort.
  // art: 'holz' | 'stein'. Maße: b (x), h (Höhe), t (z). dreh: Drehung um die Hochachse.
  hindernisse: [
    // Reihe nach Osten: von selbst übersteigbar, Sprung nötig, unüberwindbar
    { id: 'balken-niedrig', art: 'holz', x: 4, z: -8, b: 0.3, h: 0.25, t: 5 },
    { id: 'balken-knie', art: 'holz', x: 8, z: -8, b: 0.3, h: 0.45, t: 5 },
    { id: 'mauer-sprung', art: 'stein', x: 12, z: -8, b: 0.5, h: 0.75, t: 5 },
    { id: 'block', art: 'stein', x: 16.5, z: -8, b: 1.6, h: 0.9, t: 5 },
    { id: 'mauer-hoch', art: 'stein', x: 21, z: -8, b: 0.5, h: 1.8, t: 7 },
  ],

  // Treppen: Stufen werden als einzelne Quader erzeugt.
  treppen: [
    // flache Treppe nach Norden auf ein Podest, dahinter steile Stufen wieder hinab
    { id: 'treppe-flach', art: 'stein', x: -9, z: -10, richtung: 'nord', breite: 2.6, stufen: 8, steigung: 0.18, auftritt: 0.34 },
    { id: 'podest', art: 'stein', podest: true, x: -9, z: -14.42, b: 2.6, h: 1.44, t: 3.4 },
    { id: 'treppe-steil', art: 'stein', x: -9, z: -17.56, richtung: 'sued', breite: 2.6, stufen: 3, steigung: 0.36, auftritt: 0.48 },
  ],
};
