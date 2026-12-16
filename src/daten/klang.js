// Klang (Experiment, Etappe E1): welche Aufnahme zu welchem Ereignis gehört. Die Dateien stehen im Medien-Verzeichnis
// (src/daten/medien/klang.js, erzeugt aus werkzeuge/klang/rezept.json); Pegel und Weiten in src/config/klang.js.
// Ein Satz ist eine Gruppe von Varianten desselben Klangs. Dateien mit Nummer am Ende („schritt_gras_1“ …) bilden
// von selbst einen Satz gleichen Namens („schritt_gras“); hier stehen nur die Sätze, die Dateien anders zuordnen.

export const SAETZE = {
  // Holztür: Knarren und Riegel beim Öffnen; beim Schließen ein Schlag (mit quietschender Angel)
  tuer_auf: ['tuer_auf_1', 'tuer_auf_2'], tuer_zu: ['tuer_zu_1', 'tuer_zu_2'],
  // Truhe: der Deckel knarrt und fällt dumpf zu
  truhe_auf: ['knarren_1', 'knarren_2'], truhe_zu: ['tuer_zu_3', 'tuer_zu_4'],
  // Fensterladen: kurzes Knarren, leichter Schlag
  laden_auf: ['knarren_3', 'knarren_1'], laden_zu: ['tuer_zu_4', 'tuer_zu_3'],
};

// Dauergeräusche. ebene 2: zweite Schleifenebene (entfällt auf der Stufe „einfach“); raeumlich: mit Ort in der Welt
export const SCHLEIFEN = {
  voegel: {}, grillen: {}, wind: {}, laub: { ebene: 2 }, aeste: { ebene: 2 }, regen_leicht: {}, regen_stark: {},
  bach: { raeumlich: true }, teich: { raeumlich: true }, feuer: { raeumlich: true },
};

// Schritte der Figur je Klangart (die Arten vergibt src/ton/umweltton.js nach dem Untergrund).
// pegel, ton: Abweichung von Grundpegel und Tonhöhe (die Pegel sind am Tonausgang gemessen und so abgestimmt, dass
// die Spitzen aller Untergründe ähnlich hoch liegen). Wasser bleibt prozedural.
export const SCHRITTE = {
  gras: { satz: 'schritt_gras', pegel: 0.9 }, laub: { satz: 'schritt_laub', pegel: 1.3 }, erde: { satz: 'schritt_erde' },
  stein: { satz: 'schritt_stein', pegel: 0.7 }, kies: { satz: 'schritt_kies', pegel: 0.6 }, holz: { satz: 'schritt_holz', pegel: 0.55 },
  sand: { satz: 'schritt_sand', pegel: 1.2 }, matsch: { satz: 'schritt_matsch' }, schnee: { satz: 'schritt_schnee', pegel: 0.65 },
  wasser: null,
};
// Untergründe, deren Schritt von der Klangart abweicht: Fels und Geröll knirschen, Eis klingt hart
export const SCHRITT_UNTERGRUND = { fels: 'kies', eis: 'stein' };

// Hufschlag je Untergrund. tiefpass: dumpfer (Hz). Im Wasser bleibt der prozedurale Klang.
export const HUFE = {
  gras: { satz: 'huf_weich', ton: 0.95, pegel: 0.8 }, waldboden: { satz: 'huf_weich', ton: 0.9, pegel: 0.75 }, ufer: { satz: 'huf_weich', ton: 0.92, pegel: 0.8 },
  weg: { satz: 'huf_hart' }, hof: { satz: 'huf_hart', ton: 1.04 },
  fels: { satz: 'huf_hart', ton: 1.14 }, hindernis: { satz: 'huf_hart', ton: 1.1 }, eis: { satz: 'huf_hart', ton: 1.16 },
  sand: { satz: 'huf_weich', ton: 0.88, pegel: 0.75 }, matsch: { satz: 'huf_weich', ton: 0.82, tiefpass: 1800 },
  schnee: { satz: 'huf_weich', ton: 0.9, pegel: 0.7, tiefpass: 900 },
  wasser: null, flachwasser: null,
};

// Hoftiere: gelegentliche Rufe an Stall und Scheune, nur am Tag. bei: Kennung des Gebäudes (src/daten/dorf.js),
// versatz: Lage vor dem Gebäude (Gebäudekoordinaten, m), alleSek: Abstand zwischen zwei Rufen (von, bis).
// Hühner, Schafe, Rinder und Schweine gehören zur üblichen Viehhaltung eines Dorfs der Zeit.
export const HOFTIERE = [
  { art: 'huhn', satz: 'huhn', bei: 'scheune', versatz: [2.5, 4.6], alleSek: [9, 26], pegel: 0.5 },
  { art: 'huhn', satz: 'huhn', bei: 'stall', versatz: [-3.2, 3.6], alleSek: [13, 34], pegel: 0.5 },
  { art: 'schaf', satz: 'schaf', bei: 'scheune', versatz: [-1.5, 1], alleSek: [22, 60], pegel: 0.46 },
  { art: 'rind', satz: 'rind', bei: 'stall', versatz: [1.2, 0], alleSek: [35, 95], pegel: 0.55 },
  { art: 'schwein', satz: 'schwein', bei: 'stall', versatz: [-1.6, -0.5], alleSek: [26, 70], pegel: 0.42 },
];
// Der Hahn kräht bei Tagesanbruch: rufe (von, bis), abstandSek zwischen den Rufen
export const HAHN = { satz: 'hahn', bei: 'scheune', versatz: [3.2, 5.2], rufe: [1, 3], abstandSek: [7, 13] };

// Einzelne Vogelrufe am Tag. gewicht je Jahreszeit; wald: Vorliebe von −1 (offenes Land) bis 1 (Wald);
// hoehe: m über dem Hörer (die Lerche singt hoch in der Luft). Alles heimische Arten:
// Mönchsgrasmücke, Nachtigall, Rotkehlchen und Buchfink (vogel_wald), Ringeltaube, Feldlerche, Rauchschwalbe, Krähe.
export const VOGELRUFE = [
  { satz: 'vogel_wald', gewicht: { fruehling: 1, sommer: 0.8, herbst: 0.25, winter: 0.05 }, wald: 1, hoehe: 5 },
  { satz: 'vogel_taube', gewicht: { fruehling: 0.35, sommer: 0.4, herbst: 0.2, winter: 0.05 }, wald: 0.6, hoehe: 8 },
  { satz: 'vogel_lerche', gewicht: { fruehling: 1, sommer: 0.8, herbst: 0.1, winter: 0 }, wald: -1, hoehe: 28 },
  { satz: 'vogel_schwalbe', gewicht: { fruehling: 0.3, sommer: 0.8, herbst: 0.15, winter: 0 }, wald: -0.6, hoehe: 9 },
  { satz: 'vogel_kraehe', gewicht: { fruehling: 0.25, sommer: 0.2, herbst: 0.7, winter: 1 }, wald: 0, hoehe: 10 },
];
// Rufe in der Nacht: der Waldkauz
export const NACHTRUFE = [{ satz: 'kauz', hoehe: 9 }];

// Reihenfolge des Ladens im Hintergrund: zuerst, was sofort gebraucht wird. Die Schleifen werden nur vorab geholt
// und erst entschlüsselt, wenn sie zum ersten Mal erklingen (das spart Arbeitsspeicher).
export const LADEFOLGE = [
  'schritt_gras', 'schritt_erde', 'schritt_holz', 'huf_weich', 'huf_hart', 'voegel', 'wind', 'feuer',
  'schritt_laub', 'schritt_stein', 'schritt_kies', 'schritt_sand', 'tuer_auf', 'tuer_zu', 'knarren', 'schnauben', 'wiehern',
  'vogel_wald', 'vogel_lerche', 'vogel_schwalbe', 'vogel_taube', 'vogel_kraehe', 'hammer', 'huhn', 'schaf', 'rind', 'schwein', 'hahn',
  'bach', 'regen_leicht', 'regen_stark', 'laub', 'teich', 'winde', 'platsch', 'donner_nah', 'donner_fern',
  'schritt_matsch', 'schritt_schnee', 'kauz', 'grillen', 'aeste',
];
