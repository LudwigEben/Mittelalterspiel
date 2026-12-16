// Boden mit Fototexturen (Experiment, Etappe E2): Mischung im Shader (src/welt/boden.js)
export default {
  boden: {
    // höchstens so viele Bodentexturen je Bildpunkt (Schnee zählt mit); dazu kommt ein Abruf für die
    // Großabweichung und auf „hoch“ zwei für die Normalen: niedrig 4, mittel 6, hoch 9 Abrufe
    lagen: { einfach: 0, niedrig: 3, mittel: 5, hoch: 6 },
    makro: { einfach: 0, niedrig: 1, mittel: 1, hoch: 1 },
    normalen: { einfach: 0, niedrig: 0, mittel: 0, hoch: 1 },
    // Anisotrope Filterung der Bodentexturen (kostet bei flachem Blick deutlich Füllrate): bewusst sparsam
    anisotropie: { einfach: 1, niedrig: 1, mittel: 2, hoch: 4 },
    lageAb: 0.03,           // Lagen mit kleinerem Anteil entfallen (weich)
    lageAbKnapp: 0.08,      // dasselbe bei höchstens drei Lagen
    makroMeter: 41,         // Kantenlänge der groß aufgelegten Wiesentextur (Helligkeit gegen die Kachelung)
    makroStaerke: 0.42,
    flecken: 0.22,          // großflächige Helligkeitsabweichung (Anteil)
    farbstich: 0.7,         // großflächige Abweichung im Farbton
    normalStaerke: 0.7,
    felsAb: 0.12,           // 1 − Normale.y, ab der Fels durchkommt (Gefälle etwa 55 %) …
    felsVoll: 0.27,         // … und ab der nur noch Fels zu sehen ist (etwa 95 %)
    schneeHang: 0.3,        // an Felshängen bleibt der Schnee später liegen
    nassDunkel: [0.12, 0.34], // Abdunklung bei voller Nässe: Bewuchs, Erde
    pfuetzeNass: [0.4, 0.85], // Bodennässe, ab der Pfützen entstehen, und bei der sie voll sind
    streiflicht: 0.8,       // tief stehende Sonne: so viel Licht fangen Gras und rauer Boden zusätzlich (0 = keins)
    spurweite: 1.4,         // m, Abstand der Fahrspuren auf breiten Wegen
    spurDunkel: 0.24,
    wegGras: 0.8,           // Bewuchs zwischen den Spuren und am Rand (0 … 1)
    wegUnterSchnee: 0.88,   // so weit verschwindet der Weg unter geschlossener Schneedecke
  },
};
