// Stadt (Mega-Auftrag, Teil S): Grundriss einer erfundenen Stadt im Reich um 1200. Name, Bewohner und Gebäude sind
// erfunden; die Bauweise folgt der Recherche (experiment/notizen/stadt-recherche.md, stadtkirche-recherche.md), Begründung
// und Plan in experiment/etappen/S-stadt.md. Koordinaten hier örtlich (Meter, x nach Osten, z nach Süden) um die Mitte;
// src/stadt/plan.js setzt sie in die Welt und legt die Grundstücke an den Straßen an.
//
// Mauer: Ring aus Punkten [x, z] im Uhrzeigersinn; turm: Mauerturm an diesem Punkt; tor: Tor an diesem Punkt (Kennung).
// Straßen: punkte [x, z] oder [x, z, Breitenanteil], breite (m), art: 'haupt' | 'tor' | 'gasse' | 'platz'; pferd: für
// Pferd und Kamera angelegt (mindestens 3 m). Plätze: Vieleck. Bauten: feste Gebäude mit Grundriss (b quer zur Front,
// t tief; dreh: Blickrichtung der Front wie im Dorf, (sin dreh, cos dreh): 0 = Süden, PI/2 = Osten, -PI/2 = Westen) und Art; alle übrigen Häuser entstehen an den Straßen (plan.js).

export const STADT = {
  id: 'stadt', name: 'Wendelsfurt', status: 'erfunden',
  hinweis: 'Erfundene Stadt nach dem Typ einer kleinen Stadt im Reich um 1200; kein realer Ort.',
  mitte: { x: 218, z: -162 },
  saat: 1197,

  mauer: {
    hoehe: 7.0, staerke: 1.6, wehrgang: 5.3, zinne: { hoehe: 1.5, breite: 1.4, luecke: 1.1, tiefe: 0.6 },
    punkte: [
      { p: [4, 71], tor: 'sued' }, { p: [34, 66] }, { p: [55, 51], turm: true }, { p: [65, 24] }, { p: [66, -8], turm: true },
      { p: [60, -40] }, { p: [45, -62], turm: true }, { p: [18, -72] }, { p: [-12, -73], tor: 'nord' }, { p: [-40, -70] },
      { p: [-60, -52], turm: true }, { p: [-66, -22] }, { p: [-65, 8], tor: 'west' }, { p: [-60, 36] }, { p: [-44, 58], turm: true },
      { p: [-20, 69] },
    ],
    // Treppen auf den Wehrgang (Mauerabschnitt nach dem Punkt mit Index, Anteil entlang des Abschnitts)
    treppen: [{ nach: 0, bei: 0.25 }, { nach: 4, bei: 0.5 }, { nach: 8, bei: 0.3 }, { nach: 11, bei: 0.55 }],
    turm: { breite: 5.4, tiefe: 4.6, hoehe: 10.5, offen: true },
  },
  tore: {
    // Torturm: Grundfläche, Höhe, Durchfahrt (Breite, Scheitelhöhe), Brücke über Graben bzw. Bach (Länge vor dem Tor)
    sued: { breite: 8.5, tiefe: 8.0, hoehe: 14, durchfahrt: [4.0, 4.9], bruecke: 0, wache: true },
    nord: { breite: 7.6, tiefe: 7.4, hoehe: 13, durchfahrt: [3.6, 4.6], bruecke: 0, wache: true },
    west: { breite: 7.6, tiefe: 7.4, hoehe: 12.5, durchfahrt: [3.6, 4.6], bruecke: 0, wache: true },
  },

  strassen: [
    // Torstraße vom Süd- zum Nordtor, in der Mitte zum Straßenmarkt geweitet (bis 14 m)
    { id: 'hauptstrasse', art: 'haupt', pferd: true, breite: 7.0, punkte: [[4, 84], [5, 58], [7, 42], [8, 30, 1.5], [9, 14, 2.0], [9, 0, 2.0], [7, -12, 1.6], [4, -24, 1.1], [-1, -40], [-7, -56], [-12, -84]] },
    { id: 'weststrasse', art: 'tor', pferd: true, breite: 5.5, punkte: [[-67, 8], [-52, 7], [-36, 4], [-20, 3], [-6, 3], [5, 3]] },
    { id: 'kirchgasse', art: 'gasse', pferd: true, breite: 4.6, punkte: [[6, -16], [-6, -22], [-16, -26]] },
    { id: 'ostgasse', art: 'gasse', pferd: true, breite: 4.0, punkte: [[13, -2], [28, -5], [44, -8], [57, -10]] },
    // Längsgassen westlich und östlich der Hauptstraße
    { id: 'webergasse', art: 'gasse', pferd: true, breite: 3.2, punkte: [[-36, 52], [-34, 36], [-33, 20], [-33, 4], [-34, -12], [-37, -24]] },
    { id: 'baeckergasse', art: 'gasse', pferd: true, breite: 3.2, punkte: [[38, 52], [36, 36], [35, 20], [36, 4], [38, -8], [37, -22], [34, -40], [28, -54]] },
    // Quergassen
    { id: 'suedwestgasse', art: 'gasse', pferd: true, breite: 3.2, punkte: [[6, 48], [-12, 46], [-34, 44], [-48, 38]] },
    { id: 'suedostgasse', art: 'gasse', pferd: true, breite: 3.2, punkte: [[7, 39], [22, 38], [36, 36], [52, 30]] },
    { id: 'nordostgasse', art: 'gasse', pferd: false, breite: 3.0, punkte: [[2, -34], [16, -40], [28, -48], [38, -57]] },
    { id: 'kirchplatzgasse', art: 'gasse', pferd: false, breite: 2.8, punkte: [[-20, 3], [-21, -12], [-20, -24]] },
    { id: 'schmiedgasse', art: 'gasse', pferd: false, breite: 2.6, punkte: [[22, 38], [23.5, 49.5]] },
    // Gasse innen an der Mauer (Zugang zu Treppen und Türmen), nur abschnittsweise
    { id: 'mauergasse-ost', art: 'gasse', pferd: true, breite: 3.2, punkte: [[52, 30], [58, 10], [59, -8], [55, -30]] },
    { id: 'mauergasse-west', art: 'gasse', pferd: false, breite: 2.8, punkte: [[-48, 38], [-56, 24], [-58, 8], [-58, -10], [-54, -26]] },
  ],
  plaetze: [
    // Kirchplatz vor dem Westturm und an der Südseite der Kirche
    { id: 'kirchplatz', punkte: [[-16, -26], [-5, -24], [-4, -36], [-26, -37], [-40, -36], [-38, -28], [-28, -24]] },
  ],

  // Feste Bauten (örtliche Mitte; die Kirche zeigt mit Turm und Portal nach Westen)
  bauten: [
    { id: 'kirche', art: 'kirche', x: -30.5, z: -46, b: 16, t: 40, dreh: -Math.PI / 2, name: 'Stadtkirche' },
    { id: 'gasthaus', art: 'gasthaus', x: 19.5, z: 58, b: 13, t: 20, dreh: -Math.PI / 2, name: 'Gasthaus' },
    { id: 'schultheiss', art: 'steinhaus', x: 22.9, z: 6, b: 9, t: 13, dreh: -Math.PI / 2, name: 'Haus des Schultheißen', geschosse: 2 },
    { id: 'wohnturm', art: 'wohnturm', x: -1.4, z: 26, b: 7, t: 7, dreh: Math.PI / 2, name: 'Wohnturm', geschosse: 4 },
    { id: 'kaufmann', art: 'steinhaus', x: -4.8, z: -8, b: 9, t: 12, dreh: Math.PI / 2, name: 'Kaufmannshaus', geschosse: 2 },
    { id: 'klosterhof', art: 'hof', x: 45.5, z: -34, b: 16, t: 14, dreh: -Math.PI / 2, name: 'Stadthof des Klosters' },
    { id: 'spital', art: 'spital', x: -43, z: -6, b: 8, t: 14, dreh: Math.PI / 2, name: 'Spital' },
    { id: 'schmiede', art: 'schmiede', x: 30.5, z: 46, b: 8, t: 8, dreh: -Math.PI / 2, name: 'Schmiede' },
  ],

  // Zufahrten (Weltkoordinaten, Wege des Geländes): vom Ostweg zum Südtor, vom Westtor am Ostufer des Bachs entlang zum
  // Ostweg (Mühle, Gerber, Badestube folgen am Bach), vom Nordtor in den Wald
  zufahrten: [
    { id: 'suedzufahrt', breite: 4.0, punkte: [[204, -24], [209, -40], [216, -58], [221, -72], [222, -80]] },
    { id: 'bachweg', breite: 3.0, punkte: [[151, -154], [146, -147], [141, -137], [137, -120], [134, -98], [136, -78], [140, -55], [146, -32], [155, -12], [166, 4]] },
    { id: 'nordstrasse', breite: 3.5, punkte: [[206, -246], [203, -262], [199, -280], [196, -300]] },
  ],

  // Begehbare Häuser (S2): Nutzung und bevorzugte Straßen; der Plan wählt dazu passende Vorderhäuser (eingeschossig,
  // 5 bis 7,6 m breit, 6,5 bis 9,5 m tief). Gebaut werden sie mit Innenraum vom Bau des Dorfs (src/stadt/innenbau.js).
  begehbar: [
    { nutzung: 'baecker', strassen: ['hauptstrasse', 'suedostgasse'] },
    { nutzung: 'wohnhaus', strassen: ['suedwestgasse', 'webergasse'] },
    { nutzung: 'weber', strassen: ['webergasse', 'suedwestgasse'] },
    { nutzung: 'boettcher', strassen: ['weststrasse', 'webergasse'] },
    { nutzung: 'schreiner', strassen: ['baeckergasse', 'suedostgasse'] },
    { nutzung: 'wohnhaus', strassen: ['ostgasse', 'baeckergasse'] },
  ],

  // Ziehbrunnen (örtlich)
  brunnen: [{ x: 8.5, z: 31 }, { x: -12, z: -30 }, { x: -27, z: 22 }, { x: 31, z: 22 }],
  // Marktstände (Bänke für Brot, Fleisch, Tuch; abends abgebaut) und Marktkreuz
  markt: { kreuz: [9, 6], staende: [[5, 24, 0.1], [12, 22, -0.1], [5, 12, 0.05], [13, 13, 0], [5, -2, 0.1], [12, -4, -0.1]] },
};
