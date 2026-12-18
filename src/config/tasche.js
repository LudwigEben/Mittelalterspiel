// Tasche und Gegenstände in der Hand (Etappe M1)
export default {
  tasche: {
    essen: { dauer: 2.1 },                 // s, drei Bissen aus der Hand
    trinken: {
      // s je Abschnitt (Etappe M5): knien, schöpfen, zum Mund, trinken, absetzen, aufstehen
      phasen: { knien: 0.7, schoepfen: 1.1, heben: 0.6, trinken: 1.5, senken: 0.5, auf: 0.7 },
      weiten: [0.7, 1.1, 1.5],             // m vor der Figur wird nach Wasser gesucht
      tiefeMin: 0.08,                      // m, so tief muss das Wasser dort sein
      ausdauer: 35,                        // Erfrischung: so viel Ausdauer kommt sofort zurück
    },
  },
};
