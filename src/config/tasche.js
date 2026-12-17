// Tasche und Gegenstände in der Hand (Etappe M1)
export default {
  tasche: {
    essen: { dauer: 2.1 },                 // s, drei Bissen aus der Hand
    trinken: {
      dauer: 3.2,                          // s: knien, schöpfen, trinken, aufstehen
      weiten: [0.7, 1.1, 1.5],             // m vor der Figur wird nach Wasser gesucht
      tiefeMin: 0.08,                      // m, so tief muss das Wasser dort sein
      ausdauer: 35,                        // Erfrischung: so viel Ausdauer kommt sofort zurück
    },
  },
};
