// Tätigkeiten (Experiment, Etappe E9): Texte und Inhalte. Stellschrauben: src/config/taetigkeiten.js
// Quellenstatus der Sachangaben: siehe experiment/etappen/E9-taetigkeiten.md

export const FEUERTEXTE = {
  zuFuss: 'Ein Feuer lässt sich nur zu Fuß anlegen.',
  drinnen: 'Im Haus brennt das Feuer in der Feuerstelle.',
  nass: 'Hier ist der Boden zu nass für ein Feuer.',
  eng: 'Hier ist kein Platz: zu nah an Wänden, Zäunen oder Bäumen.',
  steil: 'Der Hang ist zu steil für ein Feuer.',
  keinHolz: 'Dazu fehlt ein Holzscheit.',
  brennt: 'Das Feuer brennt. Mit weiteren Scheiten hält es länger.',
  zunderNicht: 'Der Zunder fängt nicht. Noch einmal.',
  zunderGlimmt: 'Der Zunder glimmt. Jetzt behutsam anblasen.',
  erstickt: 'Die Flamme duckt sich und erstickt fast. Weiter anblasen.',
  nachgelegt: 'Holz nachgelegt.',
  voll: 'Mehr Holz fasst das Feuer nicht.',
  erloschen: 'Ein Lagerfeuer ist niedergebrannt.',
  gerastet: 'Sie haben am Feuer gerastet.',
};

export const PFERDETEXTE = {
  kommt: 'Das Pferd hebt den Kopf und kommt.',
  fern: 'Das Pferd ist zu weit weg, es hört den Pfiff nicht.',
  weg: 'Das Pferd hört Sie, findet aber keinen freien Weg.',
  angebunden: 'Das Pferd ist angebunden.',
  nah: 'Das Pferd steht schon bei Ihnen.',
  gebunden: 'Das Pferd ist angebunden. Es bleibt am Balken stehen.',
  geloest: 'Das Pferd ist losgebunden.',
};

// Fische. wo: Gewässer; haeufig: Gewicht bei der Auswahl am Tag; nacht, regen: Faktor darauf bei Nacht bzw. Regen;
// fenster: s, so lange hängt der Fisch nach dem Biss am Haken (danach ist der Köder weg).
// Quellenstatus: Hecht, Flussbarsch, Rotauge und Aal sind heimische Arten und in Fischknochenfunden des Mittelalters
// genannt; Schleie, Gründling, Döbel und Bachforelle sind heimisch, für die Zeit hier nicht eigens geprüft. Der Karpfen
// fehlt mit Absicht (seine Verbreitung als Teichfisch um 1200 ist hier nicht geprüft).
export const FISCHE = [
  { id: 'rotauge',    name: 'Rotauge',     ein: 'Ein Rotauge',     wo: ['teich'],         haeufig: 5,   nacht: 0.3, regen: 1.4, fenster: 1.6 },
  { id: 'barsch',     name: 'Flussbarsch', ein: 'Ein Flussbarsch', wo: ['teich', 'bach'], haeufig: 4,   nacht: 0.2, regen: 1.6, fenster: 1.4 },
  { id: 'schleie',    name: 'Schleie',     ein: 'Eine Schleie',    wo: ['teich'],         haeufig: 2,   nacht: 2,   regen: 1,   fenster: 1.7 },
  { id: 'hecht',      name: 'Hecht',       ein: 'Ein Hecht',       wo: ['teich'],         haeufig: 1.2, nacht: 0.5, regen: 1,   fenster: 1.0 },
  { id: 'aal',        name: 'Aal',         ein: 'Ein Aal',         wo: ['teich', 'bach'], haeufig: 0.3, nacht: 30,  regen: 2,   fenster: 1.3 },
  { id: 'forelle',    name: 'Bachforelle', ein: 'Eine Bachforelle', wo: ['bach'],         haeufig: 5,   nacht: 0.3, regen: 1.3, fenster: 1.1 },
  { id: 'gruendling', name: 'Gründling',   ein: 'Ein Gründling',   wo: ['bach'],          haeufig: 4,   nacht: 0.6, regen: 1,   fenster: 1.6 },
  { id: 'doebel',     name: 'Döbel',       ein: 'Ein Döbel',       wo: ['bach'],          haeufig: 2,   nacht: 0.5, regen: 1.2, fenster: 1.3 },
];
export const ANGELTEXTE = {
  weg: 'Zu spät: Der Köder ist weg.',
  leer: 'Nichts am Haken.',
  gefangen: (f) => `${f.ein} hängt am Haken.`,
  gar: 'Der Fisch ist gar.',
  roh: 'Der Fisch ist noch nicht gar.',
};

// Mühlespiel: Sätze des Gegners (frei erfunden, schlicht) und Meldungen
export const MUEHLETEXTE = {
  setzt: 'Setzt Euch. Neun Steine jeder.',
  verrufen: 'Mit Euch spiele ich nicht.',
  beginntSpieler: 'Ihr fangt an.',
  beginntGegner: 'Diesmal fange ich an.',
  muehle: ['Mühle.', 'Das ist eine Mühle.', 'Den nehme ich.'],
  verloren: ['Gut gespielt. Das war Eure Partie.', 'Ihr habt mich erwischt.'],
  gewonnen: ['Das war meine Partie.', 'Noch einmal?'],
  remis: 'So kommen wir nicht weiter. Unentschieden.',
  aufgegeben: 'Wie Ihr wollt.',
  ohnePfennig: 'Dazu fehlt Ihnen ein Pfennig.',
};
