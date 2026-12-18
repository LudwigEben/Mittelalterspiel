// Flur des Weilers (Etappe E5): lange schmale Ackerstreifen südlich des Dorfs, leicht gewölbt (Wölbäcker),
// dazwischen Grasraine. Quellenstatus: erfunden (wie der Weiler); Streifenflur, Wölbäcker und der Wechsel von
// Winterfrucht, Sommerfrucht und Brache sind für das hohe Mittelalter belegt, hier stark verkleinert.
// Lage in Weltkoordinaten; die Streifen laufen von Nord nach Süd (z) und liegen von West nach Ost nebeneinander.
export const FLUR = {
  x: -30, z: 177, breite: 88, laenge: 56,
  streifen: 11,            // Zahl der Streifen
  rain: 1.0,               // m, Grasstreifen zwischen zwei Äckern
  folge: ['winterung', 'sommerung', 'brache', 'sommerung', 'winterung', 'brache'],
  // Flechtzaun ringsum (Etappe M6), abstand m außerhalb der Streifen; Tore: Seite und Lage der Mitte (Weltkoordinate
  // entlang der Seite), Breite in m. Die Ernte (Garbenhocken auf den Stoppeln) steht zwischen ernte[0] und ernte[1] (Zeit wie unten).
  // (je ein Tor an jeder Seite; Ost- und Westtor liegen auf einer Linie quer über die Flur)
  zaun: { abstand: 1.2, hoehe: 1.0, tore: [{ seite: 'nord', bei: -25, breite: 3.2 }, { seite: 'sued', bei: -30, breite: 3.2 }, { seite: 'ost', bei: 200, breite: 3.2 }, { seite: 'west', bei: 200, breite: 3.2 }] },
  ernte: [3.84, 3.995],
  // Jahreslauf je Art: Stützstellen [Zeit, Halmhöhe in m, Halmfarbe, Farbe der Bodendecke, Deckung 0 … 1]
  // Zeit: 0 = Beginn des Winters, 1 = Frühling, 2 = Sommer, 3 = Herbst (4 = wieder Winter); dazwischen wird
  // gleichmäßig überblendet.
  // (Etappe M6: Jahreslauf nach Vorgabe: im Frühling Keimlinge und etwas Grün, im Sommer hohes grünes, wachsendes
  // Getreide, im Herbst reifes Korn, das kurz vor dem Winter geerntet wird (Stoppeln, Garbenhocken), im Winter kahle
  // Erde. Wintergetreide stünde in Wirklichkeit schon im Herbst grün auf dem Acker; Abweichung im Kodex.)
  arten: {
    // Sommergetreide (Hafer, Gerste)
    sommerung: { name: 'Sommergetreide', schritte: [
      [0.0, 0, 0x7aa23c, 0x7aa23c, 0], [1.02, 0, 0x86b048, 0x7aa23c, 0], [1.25, 0.05, 0x86b048, 0x7aa23c, 0.16], [1.7, 0.15, 0x7caa40, 0x74a23c, 0.38],
      [2.0, 0.36, 0x6f9e3a, 0x6c983a, 0.55], [2.6, 0.86, 0x6a9838, 0x66923a, 0.72], [2.95, 0.95, 0x86a040, 0x80983c, 0.78],
      [3.25, 0.95, 0xd6b24a, 0xc8a444, 0.84], [3.8, 0.95, 0xdcb84c, 0xcaa646, 0.85], [3.86, 0.13, 0xd0b872, 0xc4ac68, 0.55], [3.97, 0.1, 0xc4ac6c, 0xb8a064, 0.4],
    ] },
    // Wintergetreide (Roggen): höher, im Grün etwas bläulicher
    winterung: { name: 'Wintergetreide', schritte: [
      [0.0, 0, 0x5f8a3a, 0x5f8a3a, 0], [1.0, 0, 0x6e9a48, 0x6a9442, 0], [1.2, 0.06, 0x6e9a48, 0x6a9442, 0.2], [1.6, 0.2, 0x6a9646, 0x66903f, 0.42],
      [2.0, 0.5, 0x64904a, 0x608a42, 0.6], [2.6, 1.08, 0x5f8c48, 0x5c8640, 0.74], [2.95, 1.15, 0x84a048, 0x7e9a42, 0.8],
      [3.2, 1.15, 0xd4b048, 0xc4a242, 0.85], [3.8, 1.15, 0xd8b44a, 0xc8a444, 0.86], [3.86, 0.14, 0xd0b872, 0xc4ac68, 0.55], [3.97, 0.11, 0xc4ac6c, 0xb8a064, 0.4],
    ] },
    // Brache: begrünt sich selbst und wird beweidet; im Winter kahl
    brache: { name: 'Brache', schritte: [
      [0.0, 0, 0x7a7a4a, 0x76764a, 0.05], [1.0, 0, 0x6f9440, 0x6c8e40, 0.1], [1.5, 0, 0x6f9440, 0x6c8e40, 0.62], [2.6, 0, 0x7c9444, 0x7a9044, 0.7],
      [3.4, 0, 0x8a8a48, 0x86864a, 0.6], [3.9, 0, 0x7e7a4a, 0x7a764a, 0.25],
    ] },
  },
};
