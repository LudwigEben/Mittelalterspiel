// Feiern im Gasthaus (Etappe M6): wann gefeiert wird, wie laut, und was eine Runde kostet (Texte: src/daten/feier.js)
export default {
  feier: {
    jedenTag: 2,            // an jedem zweiten Tag (gerade Tageszahl) wird abends gefeiert, dazu zum Erntefest
    von: 19, bis: 23.5,     // Spielstunden
    ansage: 70,             // m um das Gasthaus: In diesem Umkreis hört man einmal je Feier, was gefeiert wird
    murmeln: 1.8,           // so viel lauter ist das Gemurmel
    lachenSek: [3.5, 8],    // s zwischen zwei Lachern
    anstossenSek: [6, 13],  // s zwischen zweimal Anstoßen
    runde: { preis: 4, ruf: 0.5 },   // eine Runde für alle Gäste: Pfennige, Ruf im Dorf (einmal je Feier; Skala −10 … +10)
  },
};
