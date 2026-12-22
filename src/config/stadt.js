// Stadt (Mega-Auftrag, Teil S): Stellschrauben der erfundenen Stadt. Grundriss und Inhalte: src/daten/stadt.js; Plan
// (Häuser an den Straßen): src/stadt/plan.js; Bau: src/stadt/bau.js; Erweiterung: src/erweiterungen/stadt.js.
export default {
  stadt: {
    an: true,               // Schalter: ohne Stadt bleibt nur die freie Fläche mit den Wegen (Weltdaten)
    abschnitt: 45,          // m, Kantenlänge eines Abschnitts (ein Netz je Abschnitt, nach Sicht ein- und ausgeblendet)
    mauerStueck: 4.5,       // m, Länge eines Mauerstücks (folgt dem Gelände)
    // m, so weit sind die Abschnitte je Grafikstufe sichtbar (dahinter nur Nebel; Schattenwurf nur im Nahbereich)
    sicht: { einfach: 230, niedrig: 300, mittel: 400, hoch: 520 },
    schattenBis: 120,       // m: Abschnitte, die weiter weg liegen, werfen keinen Schatten
    fernAb: 280, fernSpiel: 15,   // m von der Mitte: ab hier nur die Fernansicht (Spielraum gegen Hin- und Herwechseln) …
    fernBlende: 0.8,        // s: … mit einem Übergang dieser Dauer (Abschnitte und Fernansicht lösen sich nach einem Muster
                            // ineinander auf, ohne Umspringen; danach bleibt eine Ansicht stehen, kein Dauerraster)
    brunnenSicht: 45,       // m: bis hierhin sind Welle, Eimer und Kelle der Brunnen sichtbar
    feuerNah: 40,           // m: Herdfeuer der begehbaren Häuser zählen in dieser Nähe zu den Feuern (Licht, Wärme)
    wehrgangStufe: 0.22,    // m: größte Stufe im Wehrgang zwischen zwei Mauerstücken am Hang
    kollision: true,
    // Bohlenwege auf nassen Gassen (Mega-Auftrag S2): Gassen, Rand frei, Länge eines Stücks, Dicke, Oberkante über dem Boden
    // (über dem Band der Gasse, das 5 cm über dem Gelände liegt; die Figur steht auf dem Kollisionskörper)
    bohlen: { gassen: ['webergasse', 'mauergasse-west'], rand: 0.3, stueck: 1.6, dicke: 0.07, ueber: 0.1 },
    // Licht bei Nacht: Anteil der Häuser mit Schein aus den Fenstern bzw. durch die Türritzen; Fackeln an den Toren (Lage am
    // Torturm: seitlich der Durchfahrt, Abstand von der Wand, Höhe des Halters), Kraft im Licht des Dorfs, Sonnenhöhe, unter
    // der sie brennen (an, aus), Nähe zur Kamera, in der sie zu den Feuern zählen; fackelUnter: Ort des Feuers unter der
    // Flamme (das Licht sitzt 0,75 m darüber; ab 2,2 m über dem Boden wärmt eine Flamme nicht)
    licht: {
      fensterAnteil: 0.6, tuerAnteil: 0.4,
      fackel: { seite: 0.65, abstand: 0.18, hoehe: 2.35 }, fackelKraft: 0.6, fackelAn: 0.04, fackelAus: 0.08, fackelNah: 75, fackelUnter: 0.25,
    },
    // Wäscheleinen (ST5.5): Gassen, höchstens Leinen insgesamt und je Gasse, Mindestabstand zwischen Leinen, größter Versatz der
    // beiden Häuser entlang der Gasse (die Leine läuft dann schräg); leineMin: tiefster
    // Punkt der Leine über der Gasse (m; Reiter mit Kopf etwa 2,6 m, Schulterkamera zu Pferd bis etwa 3,3 m), stueckHoehe:
    // längstes Wäschestück (Unterkante also mindestens leineMin − stueckHoehe), Durchhang in der Mitte, Sichtweite
    waesche: {
      an: true, gassen: ['webergasse', 'suedwestgasse', 'baeckergasse', 'suedostgasse', 'ostgasse', 'nordostgasse', 'kirchgasse', 'mauergasse-ost', 'weststrasse'],
      hoechstens: 10, jeGasse: 3, abstand: 7, versatz: 4, leineMin: 4.8, stueckHoehe: 0.6, durchhang: 0.25, sicht: 45,
    },
    // Geräusche (src/stadt/ton.js): Hörweite um die Mitte; Markt (Stimmengewirr bei Tag); Einzelklänge je Art: Satz der
    // Aufnahmen, Ort (bei), Abstand zwischen zwei Klängen (s), Pegel, Weite, Tageszeit (von, bis), Tonhöhe
    ton: {
      weite: 170,
      markt: { pegel: 0.5, weite: 48, nah: 7, von: 7, bis: 17.5 },
      einzel: [
        { art: 'werkstatt', satz: 'hammer', bei: 'werkstatt', alleSek: [3, 9], pegel: 0.42, weite: 45, von: 7, bis: 18, ton: [0.85, 1.15] },
        { art: 'huhn', satz: 'huhn', bei: 'hof', alleSek: [8, 24], pegel: 0.38, weite: 32, von: 6, bis: 19.5 },
        { art: 'schwein', satz: 'schwein', bei: 'hof', alleSek: [22, 55], pegel: 0.36, weite: 32, von: 6, bis: 20 },
        { art: 'taube', satz: 'vogel_taube', bei: 'dach', alleSek: [18, 45], pegel: 0.3, weite: 40, von: 6, bis: 19 },
        { art: 'tuer', satz: 'tuer_zu', bei: 'haus', alleSek: [10, 28], pegel: 0.3, weite: 30, von: 6, bis: 21.5 },
        { art: 'winde', satz: 'winde', bei: 'brunnen', alleSek: [35, 90], pegel: 0.32, weite: 30, von: 6, bis: 20 },
        { art: 'hund', satz: 'hund', bei: 'haus', alleSek: [28, 80], pegel: 0.38, weite: 60, von: 0, bis: 24 },
      ],
    },
  },
};
