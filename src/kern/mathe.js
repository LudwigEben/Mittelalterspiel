// Schnelle Abstände (Etappe M2): Math.hypot ist in Safari ein langsamer Aufruf ohne Sonderbehandlung durch den
// Übersetzer; in den Bild- und Aufbauschleifen reicht die Wurzel aus der Quadratsumme (keine Gefahr eines Überlaufs
// bei Spielgrößen).
export const hyp = (a, b) => Math.sqrt(a * a + b * b);
export const hyp3 = (a, b, c) => Math.sqrt(a * a + b * b + c * c);
