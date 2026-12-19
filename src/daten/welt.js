// Weltdaten der Stufen 1 und 1b: ein technisches Übungsgelände mit Teststrecken für Figur und Pferd.
// Kein realer Ort. Die realen Orte folgen in Stufe 5 als eigene Datendateien
// im selben Format.
// Koordinaten: x nach Osten, z nach Süden, Angaben in Metern.

import { DORF } from './dorf.js';
import { FLUR } from './dorfflur.js';
import { STADT } from './stadt.js';
import { stadtWege } from '../stadt/plan.js';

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
    // (Mega-Auftrag S1: flacher und breiter, damit die Stadt Wendelsfurt auf einer sanften Kuppe steht; vorher 190/−170,
    // Höhe 17, Radius 90, an der Westflanke bis 45 % steil)
    { x: 205, z: -165, hoehe: 7, radius: 125 },
    { x: 215, z: 190, hoehe: 12, radius: 80 },
    { x: 58, z: -74, hoehe: 15, radius: 14 },   // steile Kuppe (nicht begehbarer Hang)
    { x: 150, z: 150, hoehe: 19, radius: 46 },  // Reithang: deutliche, noch begehbare Steigung (stellenweise über 50 %)
    { x: 238, z: 72, hoehe: -9, radius: 55 },   // Senke
  ],

  // Eingeebnete Flächen
  ebenen: [{ id: 'uebungsplatz', x: 0, z: 0, radius: 27, rand: 16 }, { id: 'dorf', x: DORF.mitte.x, z: DORF.mitte.z, radius: DORF.radius, rand: DORF.rand },
    // (Etappe M7: Lichtungen der Räuberlager und der Platz des Wachpostens, siehe daten/raeuber.js)
    // (hof: Radius des festgetretenen Bodens, unregelmäßig; die eingeebnete Fläche ist größer)
    { id: 'lager-westwald', x: -240, z: -25, radius: 12, rand: 9, hof: 7.5 }, { id: 'lager-suedfurt', x: 84, z: 262, radius: 12, rand: 9, hof: 7.5 },
    { id: 'wachposten', x: 104, z: 6, radius: 6, rand: 6, hof: 4 },
    // (Mega-Auftrag S1: Fläche der Stadt als glatte Kuppe, 4 m Fall von der Mitte zum Rand; ohne Wald und Bewuchs)
    { id: 'stadt', x: STADT.mitte.x, z: STADT.mitte.z, radius: 82, rand: 45, kuppe: 4, gaerten: [0.55, 0.5] }],

  // Flächen mit eigener Untergrundart (Widerstandswerte: CONFIG.untergrund)
  // (die Flur des Dorfs zählt als weiche Erde: keine Grashalme, Spuren wie am Ufer; ihr Aussehen: Erweiterung dorfflur)
  // „senke“ (Experiment, Etappe E8): feuchte Senke links des Wegs nach Norden; im Schlamm bleibt die Fährte des
  // Auftrags „Der verlorene Beutel“ auf jeder Grafikstufe sichtbar (im hohen Gras verschwinden Tritte).
  flaechen: [{ id: 'sandbahn', art: 'sand', x: -10, z: 20, radius: 5 }, { id: 'flur', art: 'ufer', x: FLUR.x, z: FLUR.z, halb: [FLUR.breite / 2, FLUR.laenge / 2] },
    { id: 'senke', art: 'matsch', x: -21.6, z: 46.5, radius: 6.5 }],

  // baumAbstand: baumfreier Streifen neben dem Weg (ohne Angabe gilt wald.wegAbstand)
  wege: [
    // flacher Weg nach Osten durch die Furt (zum Beschleunigen)
    { id: 'ostweg', breite: 3.0, punkte: [[-22, 4], [30, 6], [80, 14], [124, 20], [170, 10], [230, -30], [296, -62]] },
    // Weg auf den großen Hügel im Nordwesten
    { id: 'huegelweg', breite: 2.4, punkte: [[2, -24], [-10, -70], [-50, -120], [-110, -150], [-168, -150]] },
    // Weg zum Teich (tiefes Wasser)
    { id: 'teichweg', breite: 2.0, punkte: [[-20, 12], [-60, 50], [-98, 76]] },
    // Springbahn mit Baumstamm und Zaun
    { id: 'springbahn', breite: 2.6, punkte: [[22, 22], [50, 23], [84, 23], [102, 17.5]] },
    // Hangweg über den Reithang und durch die zweite Furt
    { id: 'hangweg', breite: 2.4, punkte: [[170, 10], [168, 62], [158, 112], [150, 150], [140, 190], [112, 222], [60, 220], [42, 204]] },
    // enger, gewundener Waldpfad zum Lenken
    { id: 'waldpfad', breite: 1.4, baumAbstand: 1.2, punkte: [[-12, -74], [-38, -78], [-58, -92], [-44, -104], [-66, -112], [-52, -122]] },
    // Rundweg (gut 800 m) zum Leerreiten der Ausdauer im Galopp
    // Weg zum Dorf und Gasse im Dorf (erfundener Weiler, siehe daten/dorf.js)
    ...DORF.wege,
    // Straßen und Gassen der Stadt und ihre Zufahrten (src/daten/stadt.js)
    ...stadtWege(STADT),
    { id: 'rundweg', breite: 3.0, punkte: [[4, 26], [52, 100], [42, 204], [-50, 245], [-150, 232], [-216, 160], [-228, 60], [-185, -8], [-105, -22], [-40, -2], [-24, 2]] },
  ],

  baeche: [
    {
      breite: 4, tiefe: 1.5, pegelStart: 6.5, pegelEnde: 1.0,
      punkte: [[150, -340], [140, -200], [118, -90], [124, 20], [105, 120], [60, 220], [40, 340]],
      furten: [{ x: 124, z: 20, radius: 9, tiefe: 0.3 }, { x: 60, z: 220, radius: 9, tiefe: 0.35 }],
      // (Mega-Auftrag S1: an der Stadt ein schmaler Talrand, damit das Tal nicht über die Westmauer reicht)
      engstellen: [{ x: 134, z: -160, radius: 90, tal: 11 }],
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

  // Pferde: Standort zu Spielbeginn, Blickrichtung (gier) und Farben (siehe daten/pferde.js)
  pferde: [{ id: 'reitpferd', x: 2, z: 9.5, gier: 1.75, fell: 'brauner', maehne: 'schwarz' }],

  // Hindernisse des Übungsplatzes. Höhe y relativ zum Boden am Standort.
  // art: 'holz' | 'stein'. Maße: b (x), h (Höhe), t (z). dreh: Drehung um die Hochachse.
  hindernisse: [
    // Reihe nach Osten: von selbst übersteigbar, Sprung nötig, unüberwindbar
    { id: 'balken-niedrig', art: 'holz', x: 4, z: -8, b: 0.3, h: 0.25, t: 5 },
    { id: 'balken-knie', art: 'holz', x: 8, z: -8, b: 0.3, h: 0.45, t: 5 },
    { id: 'mauer-sprung', art: 'stein', x: 12, z: -8, b: 0.5, h: 0.75, t: 5 },
    { id: 'block', art: 'stein', x: 16.5, z: -8, b: 1.6, h: 0.9, t: 5 },
    { id: 'mauer-hoch', art: 'stein', x: 21, z: -8, b: 0.5, h: 1.8, t: 7 },
    // Springbahn für das Pferd: liegender Baumstamm und niedriger Zaun (quer zur Bahn)
    { id: 'baumstamm', art: 'stamm', x: 50, z: 23, b: 0.5, h: 0.5, t: 4.6 },
    { id: 'zaun', art: 'zaun', x: 74, z: 23, b: 0.14, h: 0.85, t: 5 },
  ],

  // Treppen: Stufen werden als einzelne Quader erzeugt.
  treppen: [
    // flache Treppe nach Norden auf ein Podest, dahinter steile Stufen wieder hinab
    // (Etappe M3: die steile Seite hat vier Stufen zu 0,288 m statt drei zu 0,36 m. Das Pferd steigt höchstens 0,3 m
    // hinauf und 0,32 m hinab; vorher wirkte diese Seite für das Pferd wie eine Wand.)
    { id: 'treppe-flach', art: 'stein', x: -9, z: -10, richtung: 'nord', breite: 2.6, stufen: 8, steigung: 0.18, auftritt: 0.34 },
    { id: 'podest', art: 'stein', podest: true, x: -9, z: -14.42, b: 2.6, h: 1.44, t: 3.4 },
    { id: 'treppe-steil', art: 'stein', x: -9, z: -17.92, richtung: 'sued', breite: 2.6, stufen: 4, steigung: 0.288, auftritt: 0.45 },
  ],
};
