// Kleidung, Rüstung und Waffen in Grundausführung (Stufe 3). Alle Stücke sind für die Stauferzeit
// (etwa 1150 bis 1250) gedacht; „ab“ nennt das Jahr, ab dem ein Stück im Spiel verfügbar ist.
// kg: Gewicht; waerme: Schutz gegen Kälte (°C gefühlt); regen: Schutz gegen Durchnässen (0 … 1);
// schutz: Schutzwert (0 … 10); handhabung: Tempo (0 … 10) und Reichweite (m). Schutzwert und Handhabung
// werden angezeigt und wirken mit dem Kampf (Stufe 8). Das Gewicht wirkt vorerst nur beim Schwimmen.
//
// Quellenstatus (für den späteren Kodex): gesichert = durch Museumsangaben gestützt (derzeit bei keinem Stück);
// ungeprüft = nach allgemeinem Kenntnisstand angesetzt, nicht eigens nachgeprüft; umstritten = in der Literatur
// uneinheitlich.

// Farben nach den Färbemitteln der Zeit (Pflanzenfarben und ungefärbte Wolle)
export const STOFFFARBEN = {
  natur:     { name: 'ungefärbt (naturweiß)', farbe: 0xcfc4a8 },
  grauwolle: { name: 'ungefärbt (grau)',      farbe: 0x8c877c },
  braun:     { name: 'nussbraun',             farbe: 0x6d4f38 },
  waidblau:  { name: 'waidblau',              farbe: 0x596f8c },
  dunkelblau:{ name: 'dunkles Waidblau',      farbe: 0x34455e },
  krapprot:  { name: 'krapprot',              farbe: 0x9b3f2e },
  waugelb:   { name: 'waugelb',               farbe: 0xb89a3e },
  gruen:     { name: 'grün (Waid und Wau)',   farbe: 0x4f6b3a },
  schwarzbraun: { name: 'schwarzbraun',       farbe: 0x38302a },
};
export const LEDERFARBEN = {
  leder:  { name: 'braunes Leder',  farbe: 0x3b2b21 },
  hell:   { name: 'helles Leder',   farbe: 0x7a5a3a },
  schwarz:{ name: 'dunkles Leder',  farbe: 0x231c18 },
};

// Kleidung. pflicht: immer getragen; farben: Farbtabelle; stoff: Material
export const KLEIDUNG = {
  kotte:     { name: 'Kotte',       stoff: 'Wolle',  kg: 0.9, waerme: 3,   regen: 0.05, pflicht: true,  farben: STOFFFARBEN, standard: 'waidblau', status: 'ungeprüft' },
  beinlinge: { name: 'Beinlinge',   stoff: 'Wolle',  kg: 0.4, waerme: 1.5, regen: 0,    pflicht: true,  farben: STOFFFARBEN, standard: 'braun',    status: 'ungeprüft' },
  schuhe:    { name: 'Wendeschuhe', stoff: 'Leder',  kg: 0.6, waerme: 0.5, regen: 0.05, pflicht: true,  farben: LEDERFARBEN, standard: 'leder',    status: 'ungeprüft' },
  guertel:   { name: 'Gürtel',      stoff: 'Leder',  kg: 0.2, waerme: 0,   regen: 0,    pflicht: true,  farben: LEDERFARBEN, standard: 'leder',    status: 'ungeprüft' },
  ueberrock: { name: 'Überrock',    stoff: 'Wolle',  kg: 0.8, waerme: 2.5, regen: 0.1,  pflicht: false, farben: STOFFFARBEN, standard: null,       status: 'umstritten', statt: 'waffenrock',
    hinweis: 'ärmelloser Überrock über der Kotte; kommt im Lauf des 12. Jahrhunderts auf, die Datierung ist uneinheitlich' },
  waffenrock: { name: 'Waffenrock mit Kreuz', stoff: 'Leinen', kg: 0.9, waerme: 2, regen: 0.1, pflicht: false, standard: null, ab: 1198, status: 'umstritten',
    farben: { weiss: { name: 'weiß mit schwarzem Kreuz', farbe: 0xe9e6dc } }, statt: 'ueberrock',
    hinweis: 'weißer, gegürteter Waffenrock mit schwarzem Kreuz nach der Tracht des Deutschen Ordens (Ritterorden seit 1198, weißer Mantel mit schwarzem Kreuz); als Waffenrock erst für das 13. Jahrhundert genannt (eine Angabe: ab 1244). Im Spiel ohne Rücksicht auf das Spieljahr wählbar.' },
  kapuze:    { name: 'Kapuze mit Schulterkragen', stoff: 'Wolle', kg: 0.4, waerme: 2, regen: 0.3, pflicht: false, farben: STOFFFARBEN, standard: null, status: 'ungeprüft' },
  // (Etappe F4: Weiß nur für den Mantel, nicht in der gemeinsamen Tabelle; auf weißem Mantel ein kleines schwarzes Kreuz)
  mantel:    { name: 'Mantel',      stoff: 'Wolle',  kg: 1.6, waerme: 5,   regen: 0.35, pflicht: false, farben: { ...STOFFFARBEN, weiss: { name: 'weiß mit kleinem schwarzem Kreuz', farbe: 0xe9e6dc } }, standard: null, status: 'ungeprüft',
    hinweis: 'halbkreisförmiger Umhang, an der Schulter geschlossen' },
};

// Rüstung
export const RUESTUNG = {
  gambeson:    { name: 'Gambeson',    kg: 3.5, schutz: 2,   waerme: 4, ab: 1150, status: 'ungeprüft', hinweis: 'gestepptes Polstergewand, auch unter dem Kettenhemd' },
  kettenhemd:  { name: 'Kettenhemd',  kg: 11,  schutz: 5,   waerme: 0.5, ab: 1150, status: 'ungeprüft', hinweis: 'knielang mit langen Ärmeln (Gewicht ungeprüft)' },
  kettenhaube: { name: 'Kettenhaube', kg: 1.8, schutz: 1.5, waerme: 0.5, ab: 1150, status: 'ungeprüft' },
  helm:        { name: 'Nasalhelm',   kg: 1.3, schutz: 2,   waerme: 0, ab: 1150, status: 'umstritten', hinweis: 'bis etwa 1250 gebräuchlich; geschlossene Helmformen erst gegen Ende des 12. Jahrhunderts (Datierung uneinheitlich)' },
  schild:      { name: 'Schild',      kg: 4.5, schutz: 3,   waerme: 0, ab: 1150, status: 'ungeprüft', hinweis: 'großer mandelförmiger Schild (Gewicht ungeprüft)' },
};

// Waffen. hand: 1 = einhändig, 2 = beidhändig
export const WAFFEN = {
  uebungsschwert: { name: 'Übungsschwert (Holz)', kg: 0.9, tempo: 6, reichweite: 0.9, hand: 1, ab: 1150, status: 'ungeprüft', knappe: true },
  schwert:  { name: 'Schwert',  kg: 1.2, tempo: 6, reichweite: 0.95, hand: 1, ab: 1150, status: 'ungeprüft' },
  axt:      { name: 'Axt',      kg: 1.3, tempo: 5, reichweite: 0.8,  hand: 1, ab: 1150, status: 'ungeprüft' },
  speer:    { name: 'Speer',    kg: 1.8, tempo: 5, reichweite: 2.1,  hand: 2, ab: 1150, status: 'ungeprüft' },
  kolben:   { name: 'Kolben',   kg: 1.4, tempo: 4, reichweite: 0.7,  hand: 1, ab: 1150, status: 'ungeprüft' },
  dolch:    { name: 'Dolch',    kg: 0.3, tempo: 9, reichweite: 0.35, hand: 1, ab: 1150, status: 'ungeprüft' },
  bogen:    { name: 'Bogen mit Pfeilen',      kg: 1.3, tempo: 5, reichweite: 60, hand: 2, ab: 1150, status: 'ungeprüft' },
  armbrust: { name: 'Armbrust mit Bolzen',    kg: 3.2, tempo: 2, reichweite: 70, hand: 2, ab: 1150, status: 'ungeprüft' },
};

// Gegenstände zum Aufheben und Mitführen (Stufe 4a). Das Gewicht ist vorerst nur eine Angabe ohne Wirkung
// (nicht auf Tempo, Ausdauer oder Schwimmen). reichbar: lässt sich einem Dorfbewohner reichen.
export const SACHEN = {
  brot:       { name: 'Brot',       kg: 0.5,  reichbar: true, essbar: true },
  krug:       { name: 'Krug',       kg: 0.9,  reichbar: true },
  apfel:      { name: 'Apfel',      kg: 0.15, reichbar: true, essbar: true },
  holzscheit: { name: 'Holzscheit', kg: 1.2,  reichbar: true, nutzen: ['feuerAnlegen', 'Feuer anlegen'] },   // (nutzen: eigener Knopf im Inventar, Etappe E9)
  messer:     { name: 'Messer',     kg: 0.2 },
  seil:       { name: 'Seil',       kg: 1.1 },
  beutel:     { name: 'Beutel',     kg: 0.3 },
  // Experiment (Etappe E8, Aufträge): essbar = lässt sich im Inventar essen; die drei folgenden gehören zu Aufträgen
  // (fest: lässt sich nicht ablegen). Mega-Auftrag 6.2: Die Eimer lassen sich ablegen (der volle bleibt voll);
  // auftrag: Ein abgelegter Eimer verschwindet nie durch die Obergrenze der abgelegten Gegenstände
  eimer:       { name: 'Eimer (leer)',         kg: 1.4, auftrag: true },
  wassereimer: { name: 'Eimer voll Wasser',    kg: 9.5, auftrag: true },
  fundbeutel:  { name: 'Beutel der Mechthild', kg: 0.4, fest: true },
  // Experiment (Etappe E9, Tätigkeiten): Angel und Fang. Der Fisch lässt sich an jedem Feuer braten.
  angel:     { name: 'Angel',            kg: 0.6 },
  fisch:     { name: 'Fisch (roh)',      kg: 0.5, reichbar: true },
  bratfisch: { name: 'Gebratener Fisch', kg: 0.4, reichbar: true, essbar: true },
  // Etappe M1: Trinkbecher (Grundausstattung der Figur; bleibt am Gürtel, lässt sich nicht ablegen)
  becher:    { name: 'Becher',           kg: 0.25, fest: true },
  // Etappe M7: Axt (beim Schmied zu kaufen, für das Holzfällen im dichten Wald) und ein Silberring (wertvoll, verkäuflich)
  axt:        { name: 'Axt',        kg: 1.6 },
  silberring: { name: 'Silberring', kg: 0.01, wertvoll: true },
  // Mega-Auftrag N3: Bienenwachs (für die Altarkerzen; Auftrag des Pfarrers, bei Mechthild zu haben)
  wachs:      { name: 'Bienenwachs', kg: 0.3, reichbar: true },
};
// Symbol je Gegenstand in der Tasche (Namen aus src/oberflaeche/symbole.js; Etappe M1)
export const SACHEN_SYMBOL = {
  brot: 'essen', krug: 'krug', apfel: 'apfel', holzscheit: 'holz', messer: 'messer', seil: 'zuegel', beutel: 'tasche',
  eimer: 'eimer', wassereimer: 'eimer', fundbeutel: 'tasche', angel: 'angel', fisch: 'fisch', bratfisch: 'fisch', becher: 'becher',
  axt: 'axt', silberring: 'ruf', wachs: 'essen',
};

// Ausstattung des Knappen zu Spielbeginn: einfache Kleidung und Übungswaffe; dazu der Becher (Etappe M1: wird von der
// Erweiterung „tasche“ ergänzt, auch in älteren Spielständen)
export const AUSSTATTUNG_KNAPPE = {
  kleidung: { kotte: 'waidblau', beinlinge: 'braun', schuhe: 'leder', guertel: 'leder', ueberrock: null, waffenrock: null, kapuze: null, mantel: null },
  ausruestung: ['uebungsschwert'],
  sachen: { becher: 1 },
};
// Standardausstattung eines neuen Spiels (Etappe F4, Aussehen eines Kreuzritters): Kotte unter dem Kettenhemd, weißer
// Waffenrock mit schwarzem Kreuz, weißer Mantel mit kleinem schwarzem Kreuz, Schwert (Entscheidung nach Etappe F statt
// des Übungsschwerts). Ein neues Spiel (auch über den Figurenbaukasten) beginnt damit; geladene Stände behalten ihre
// Ausstattung (fehlt sie: die des Knappen). Das ist ein Teststart, solange es keine Geschichte gibt: Mit dem Prolog
// (Stufe 7 der CLAUDE.md) beginnt die Figur wieder als Knappe in einfacher Kleidung mit Übungswaffe und erhält das
// Schwert bei der Schwertleite.
export const AUSSTATTUNG_STANDARD = {
  kleidung: { kotte: 'waidblau', beinlinge: 'braun', schuhe: 'leder', guertel: 'leder', ueberrock: null, waffenrock: 'weiss', kapuze: null, mantel: 'weiss' },
  ausruestung: ['kettenhemd', 'schwert'],
  sachen: { becher: 1 },
};
