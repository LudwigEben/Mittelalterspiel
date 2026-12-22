// Körperbewegung der Spielfigur (Figurenwerkstatt, Schritt W3): Gewichtsverlagerung, Sprung, Aufkommen, Kurve, Hang,
// Armhaltung. Ausgerichtet an frei nutzbaren Aufnahmen laufender Menschen (CMU Motion Capture, Reihen 09, 16 und 35;
// nur als Vergleichsmaß, es werden keine Aufnahmen abgespielt). Längen in m oder als Anteil der Körpergröße, Winkel in rad.
export default {
  koerperbewegung: {
    spurLauf: 0.062,              // m, Abstand der Füße von der Mitte im Lauf (im Gehen und Stand: beine.standbreite)
    auswaerts: [0.13, 0.05],      // rad, Fußspitzen nach außen (Stand und Gehen, Lauf)
    gang: { seit: [0.022, 0.011], kipp: [0.018, 0.026] },   // Becken zum tragenden Bein (m), Neigung des Rumpfs dorthin; je [Gehen, Lauf]
    stand: { seit: 0.026, kipp: 0.022, rate: 1.8, wechsel: [6, 13] },   // Standbein und Spielbein, s zwischen den Wechseln
    kurve: { anteil: 0.75, max: 0.26, rate: 7, becken: 0.32 },          // Neigung in die Kurve; becken: m je rad nach innen
    feder: { kreis: 13, daempfung: 0.72, anteil: 0.85, hoechstens: 4.2, imLauf: 0.55 },   // Nachgeben der Knie beim Aufkommen
    beckenSenkung: 1.1,           // m/s, schneller senkt sich das Becken nur in der Hocke und beim Aufkommen
    federNeigung: 1.5,            // rad je m, der Rumpf neigt sich dabei nach vorn
    luftNeigung: 0.1,
    bremsNeigung: 0.2, bremsTiefe: 0.03,          // beim Abbremsen lehnt sich der Rumpf zurück, das Becken sinkt (Anteil)
    bergauf: 0.42, bergab: 0.2, bergabTiefe: 0.05, // Neigung mit der Steigung des Wegs, tiefere Knie bergab (Anteil)
    gegen: { duck: 0.07, hocke: 0.09, feder: 0.5, bremsen: 0.05 },      // m, das Becken weicht dabei nach hinten aus
    // zurueck: um diesen Anteil holt der Arm im Sprint nach hinten weniger weit aus, ohne und mit Mantel
    arm: { innen: 0.42, hinten: 0.26, ab: 0.07, beuge: 0.3, luftVor: 0.45, luftAb: 0.34, luftBeuge: 0.35, federAb: 1.6, zurueck: [0.2, 0.5] },
    // Beine im Sprung, je [Absprung, Scheitel, Aufkommen]: hoch und vor als Anteil der Körpergröße, fuß: Neigung (rad)
    sprung: {
      tempo: 3.6, rate: 15,
      vorn: { hoch: [0.13, 0.16, 0.0], vor: [0.12, 0.2, 0.13], fuss: [0.1, 0.05, -0.12] },
      hinten: { hoch: [0.05, 0.15, 0.1], vor: [-0.24, -0.2, -0.12], fuss: [0.9, 1.0, 0.7] },
      stand: { hoch: [0.0, 0.1, 0.0], vor: [-0.02, -0.03, 0.03], fuss: [0.75, 0.45, 0.02] },
    },
  },
};
