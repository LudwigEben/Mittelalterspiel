// Schnelle Abstände (wie src/kern/mathe.js im Spiel seit Etappe M2): Math.hypot ist in Safari langsam; für die
// Größen des Gasthauses reicht die Wurzel aus der Quadratsumme. Eigene Datei, damit das Modul auch gegen ältere
// Stände des Spiels ohne src/kern/mathe.js gebaut werden kann.
export const hyp = (a, b) => Math.sqrt(a * a + b * b);
export const hyp3 = (a, b, c) => Math.sqrt(a * a + b * b + c * c);
