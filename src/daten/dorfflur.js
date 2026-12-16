// Flur des Weilers (Etappe E5): lange schmale Ackerstreifen südlich des Dorfs, leicht gewölbt (Wölbäcker),
// dazwischen Grasraine. Quellenstatus: erfunden (wie der Weiler); Streifenflur, Wölbäcker und der Wechsel von
// Winterfrucht, Sommerfrucht und Brache sind für das hohe Mittelalter belegt, hier stark verkleinert.
// Lage in Weltkoordinaten; die Streifen laufen von Nord nach Süd (z) und liegen von West nach Ost nebeneinander.
export const FLUR = {
  x: -30, z: 177, breite: 88, laenge: 56,
  streifen: 11,            // Zahl der Streifen
  rain: 1.0,               // m, Grasstreifen zwischen zwei Äckern
  folge: ['winterung', 'sommerung', 'brache', 'sommerung', 'winterung', 'brache'],
  // Jahreslauf je Art: Stützstellen [Zeit, Halmhöhe in m, Halmfarbe, Farbe der Bodendecke, Deckung 0 … 1]
  // Zeit: 0 = Beginn des Winters, 1 = Frühling, 2 = Sommer, 3 = Herbst (4 = wieder Winter); dazwischen wird
  // gleichmäßig überblendet.
  arten: {
    // Sommergetreide (Hafer, Gerste): Saat im Frühjahr, gelb im Sommer, Stoppeln im Herbst, dann gepflügt
    sommerung: { name: 'Sommergetreide', schritte: [
      [0.0, 0, 0x7aa23c, 0x7aa23c, 0], [1.05, 0, 0x7aa23c, 0x7aa23c, 0], [1.3, 0.1, 0x7aa23c, 0x6f9a3a, 0.3], [2.0, 0.62, 0x86a444, 0x789c3e, 0.6],
      [2.4, 0.9, 0xd8b44a, 0xc8a444, 0.82], [2.93, 0.9, 0xdcb84c, 0xcaa646, 0.85], [3.0, 0.13, 0xd0b872, 0xc4ac68, 0.6], [3.6, 0.13, 0xc4ac6c, 0xb8a064, 0.5], [3.75, 0, 0xc4ac6c, 0xb8a064, 0],
    ] },
    // Wintergetreide (Roggen): Saat im Herbst, grün über den Winter, im Sommer hoch und gelb
    winterung: { name: 'Wintergetreide', schritte: [
      [0.0, 0.07, 0x5f8a3a, 0x5f8a3a, 0.3], [1.0, 0.1, 0x66923a, 0x66923a, 0.38], [2.0, 0.8, 0x80a040, 0x74983c, 0.62],
      [2.3, 1.05, 0xd4b048, 0xc4a242, 0.84], [2.88, 1.05, 0xd8b44a, 0xc8a444, 0.86], [2.95, 0.14, 0xd0b872, 0xc4ac68, 0.6], [3.2, 0.14, 0xc4ac6c, 0xb8a064, 0.5],
      [3.3, 0, 0x5f8a3a, 0x5f8a3a, 0], [3.45, 0.02, 0x5f8a3a, 0x5f8a3a, 0.1], [3.8, 0.06, 0x5f8a3a, 0x5f8a3a, 0.28],
    ] },
    // Brache: begrünt sich selbst und wird beweidet
    brache: { name: 'Brache', schritte: [
      [0.0, 0, 0x7a7a4a, 0x76764a, 0.5], [1.5, 0, 0x6f9440, 0x6c8e40, 0.72], [2.6, 0, 0x7c9444, 0x7a9044, 0.7], [3.4, 0, 0x8a8a48, 0x86864a, 0.62],
    ] },
  },
};
