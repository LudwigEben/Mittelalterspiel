// Unterwuchs (Etappe E3): Sträucher, Farn, Wiesenblumen, Frühblüher, Pilze und Grasbüschel, alle heimisch.
// feld: u0, v0 und Kantenlänge des Felds im Pflanzenbild (texturen/pflanzen.webp); hoehe: von … bis in Metern;
// breite: Verhältnis zur Höhe; flach: liegt als Fläche am Boden (von oben gesehen);
// saison: 0 Frühblüher (vor dem Laubaustrieb), 1 Wiesenblumen (später Frühling bis Frühherbst),
// 2 Pilze (Herbst), 3 Krautschicht (Frühling bis Herbst), 4 Strauch (ganzjährig, im Winter kahl).
export const PFLANZEN = {
  hasel: { name: 'Hasel', feld: [0, 0.5, 0.5], hoehe: [2.3, 3.5], breite: 1.25, saison: 4, ton: [1.15, 1.2, 0.95] },
  holunder: { name: 'Holunder', feld: [0.5, 0.5, 0.5], hoehe: [2.0, 3.0], breite: 1.3, saison: 4, ton: [1.25, 1.2, 0.82] },
  farn: { name: 'Farn', feld: [0, 0.25, 0.25], hoehe: [0.55, 0.95], breite: 1.5, saison: 3, ton: [1.2, 1.3, 1.0] },
  wiesenblumen: { name: 'Wiesenblumen', feld: [0.5, 0.25, 0.25], hoehe: [0.45, 0.7], breite: 1.0, saison: 1, ton: [1.1, 1.1, 1.1] },
  ziest: { name: 'Ziest', feld: [0.75, 0.25, 0.25], hoehe: [0.4, 0.6], breite: 1.1, saison: 1, ton: [1.3, 1.3, 1.3] },
  buschwindroeschen: { name: 'Buschwindröschen', feld: [0, 0, 0.25], hoehe: [0.9, 1.5], breite: 1.0, flach: true, saison: 0, ton: [1.15, 1.15, 1.15] },
  pilze: { name: 'Pilze', feld: [0.25, 0, 0.25], hoehe: [0.14, 0.24], breite: 1.0, saison: 2, ton: [1.0, 1.0, 1.0] },
  loewenzahn: { name: 'Löwenzahn', feld: [0.5, 0, 0.25], hoehe: [0.28, 0.4], breite: 1.0, saison: 1, ton: [1.2, 1.2, 1.2] },
  grasbueschel: { name: 'Grasbüschel', feld: [0.75, 0, 0.25], hoehe: [0.45, 0.8], breite: 1.0, saison: 3, ton: [1.0, 1.05, 0.9] },
};
export const KAHLER_STRAUCH = [0.25, 0.25, 0.25];
// Was wo wächst: Anteile je Untergrund. „dicht“/„licht“: Verschiebung der Anteile nach einem großflächigen
// Muster (Teppiche von Buschwindröschen und Farnbestände im Wald, Blumeninseln auf der Wiese).
export const STANDORTE = {
  gras: { dicht: [['wiesenblumen', 0.45], ['loewenzahn', 0.15], ['ziest', 0.14], ['grasbueschel', 0.26]], licht: [['wiesenblumen', 0.1], ['loewenzahn', 0.1], ['grasbueschel', 0.8]] },
  waldboden: { dicht: [['buschwindroeschen', 0.62], ['farn', 0.1], ['pilze', 0.12], ['grasbueschel', 0.16]], licht: [['farn', 0.52], ['buschwindroeschen', 0.1], ['pilze', 0.14], ['grasbueschel', 0.24]] },
};
