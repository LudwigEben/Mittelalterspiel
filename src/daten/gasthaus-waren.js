// Waren und Preise des Gasthauses (Nebenzweig gasthaus). Aufbau wie ein Eintrag in HANDEL (src/daten/auftraege.js):
// frage, gruss, kauf { art: Preis in Pfennigen }, verkauf { }. Die Preise sind Spielwerte, keine Angaben nach Quellen;
// sie richten sich nach den Preisen im Dorf (ein Brot kostet dort 2 Pfennige, zu Beginn hat man 2 Pfennige).
// Wein ist bewusst teuer. Quellenstatus der Preise: erfunden (Kodex-Eintrag „Preise im Gasthaus“).
export const WIRT_HANDEL = {
  frage: 'Ich möchte etwas bestellen.',
  gruss: 'Was darf es sein?',
  kauf: { bier: 1, met: 2, wein: 3, brot: 1, eintopf: 1, kaese: 1, fisch: 2 },
  verkauf: {},
};

// Je Ware: Name, Art (trank | speise), worin sie kommt, wer sie bringt und woher, Wirkung (satt: Sekunden, in denen
// die Ausdauer schneller zurückkehrt, wie beim Essen im Dorf; nur im Spiel mit der Erweiterung „auftraege“)
// gefaess: becher (Irdenware) | daube (Daubenbecher aus Holz) | glas (Rippenbecher aus Waldglas) | brett | schale
// quelle: fass (Zapfhahn) | krug (aus dem Krug gießen) | brett (vom Brett hinter dem Schanktisch) | kessel (Herd)
export const WAREN = {
  bier: { name: 'Bier', art: 'trank', gefaess: 'becher', quelle: 'fass', farbe: 0x9a6a24, satz: 'Ein Bier, kommt sofort.' },
  met: { name: 'Met', art: 'trank', gefaess: 'daube', quelle: 'krug', farbe: 0xc08a2c, satz: 'Met, gern. Einen Augenblick.' },
  wein: { name: 'Wein', art: 'trank', gefaess: 'glas', quelle: 'krug', farbe: 0x5a1420, satz: 'Wein? Den gibt es im guten Glas.' },
  brot: { name: 'Brot', art: 'speise', gefaess: 'brett', quelle: 'brett', bissen: 2, satt: 300, satz: 'Brot von heute früh.' },
  kaese: { name: 'Käse', art: 'speise', gefaess: 'brett', quelle: 'brett', bissen: 2, satt: 240, satz: 'Ein Stück vom Laib.' },
  fisch: { name: 'Fisch', art: 'speise', gefaess: 'brett', quelle: 'brett', bissen: 3, satt: 420, satz: 'Geräuchert, aus dem Teich.' },
  eintopf: { name: 'Eintopf', art: 'speise', gefaess: 'schale', quelle: 'kessel', loeffel: 3, satt: 480, satz: 'Die Magd bringt Euch eine Schale vom Herd.' },
};
