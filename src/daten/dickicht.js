// Dickichte im Wald (Etappe M9): Stellen mit dichtem, verwachsenem Unterholz (Hasel, Schlehe, Holunder, Brombeere),
// durch die weder die Figur noch das Pferd
// kommt. Mit der Axt lässt sich ein Weg freihacken (Strauch für Strauch); Rotwild und Rehe fliehen hinein.
// Lage: tief im Wald, abseits der Wege, nicht steil (mit einer Suche über das Gelände ausgewählt). Die Orte sind
// erfunden wie das ganze Übungsgelände.
// x, z: Mitte (Welt; x nach Osten, z nach Süden), r: Halbmesser des dichten Kerns (m), streck: Streckung der Ellipse,
// dreh: Drehung (rad). Der Rand ist unregelmäßig; außen liegen niedrige Brombeerranken, die nicht sperren.
export const DICKICHTE = [
  { id: 'hirschdickung', x: -57, z: -64, r: 8, streck: 1.3, dreh: 0.6 },        // nördlich des Hirschreviers
  { id: 'huegeldickicht', x: -151, z: -195, r: 8.5, streck: 1.25, dreh: -0.4 },  // am großen Hügel
  { id: 'nordostdickicht', x: 102, z: -176, r: 9, streck: 1.2, dreh: 1.1 },
  { id: 'ostdickicht', x: -272, z: -122, r: 7.5, streck: 1.35, dreh: 0.2 },   // (Mega-Auftrag S1: vorher 212/−181, dort steht die Stadt; Kennung bleibt wegen alter Spielstände)
  { id: 'suedostdickicht', x: 236, z: 203, r: 9, streck: 1.2, dreh: -0.9 },
  { id: 'suedwestdickicht', x: -120, z: 183, r: 8, streck: 1.3, dreh: 0.3 },     // beim Revier der Rehe
];

// Sträucher (Anteil im Kern; Farben je Jahreszeit als RGB 0–1). Brombeere wächst vor allem am Rand.
// bluete: Farbe im frühen Frühling (die Schlehe blüht vor dem Laub weiß), herbst: Laubfarbe, kahl: Zweige im Winter
// (diese Farben gelten ohne Bilder, Stufe „einfach“); ton: Tönung des Strauchbilds (mit Bildern).
export const STRAEUCHER = {
  hasel:     { ton: [1.0, 1.04, 0.95], anteil: 0.35, hoehe: [1.9, 2.6], breite: 1.0, gruen: [0.30, 0.45, 0.17], herbst: [0.78, 0.62, 0.20], kahl: [0.36, 0.29, 0.22] },
  schlehe:   { ton: [0.72, 0.8, 0.72], anteil: 0.3,  hoehe: [1.5, 2.1], breite: 0.95, gruen: [0.20, 0.33, 0.14], herbst: [0.45, 0.24, 0.20], kahl: [0.22, 0.19, 0.18], bluete: [0.86, 0.86, 0.80] },
  holunder:  { ton: [0.9, 0.98, 0.86], anteil: 0.2,  hoehe: [1.8, 2.6], breite: 1.05, gruen: [0.24, 0.38, 0.15], herbst: [0.50, 0.36, 0.16], kahl: [0.34, 0.30, 0.25] },
  brombeere: { ton: [0.7, 0.74, 0.66], anteil: 0.15, hoehe: [1.3, 1.7], breite: 1.25, gruen: [0.19, 0.30, 0.13], herbst: [0.48, 0.20, 0.17], kahl: [0.33, 0.20, 0.20] },
};
