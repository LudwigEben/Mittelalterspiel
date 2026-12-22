// Preise und Händler (Etappe M7). Alle Preise in Pfennigen; es sind Spielwerte.
// Zur Zeit: Um 1200 war der Pfennig (Denar) die einzige deutsche Silbermünze; in Hessen und Thüringen liefen dünne,
// einseitig geprägte Brakteaten mit regional begrenztem Umlauf. Ein Pfennig war viel wert (um das Jahr 1000 bekam man
// dafür zwei Hühner oder dreißig Pfund Roggenbrot); kleine Käufe liefen über Naturalien, Hälblinge oder Anschreiben.
// Hier kosten Brot und Bier einen oder zwei Pfennige, damit es etwas zu kaufen gibt (Kodex „Der Pfennig“).
//
// kauf: was die Figur beim Händler zahlt; verkauf: was sie beim Verkauf erhält (meist gut die Hälfte).
export const PREISE = {
  brot:       { kauf: 2,  verkauf: 1 },
  apfel:      { kauf: 1,  verkauf: 1 },
  fisch:      { kauf: 4,  verkauf: 3 },
  bratfisch:  { kauf: 4,  verkauf: 3 },
  holzscheit: { kauf: 1,  verkauf: 1 },
  seil:       { kauf: 5,  verkauf: 2 },
  messer:     { kauf: 8,  verkauf: 4 },
  axt:        { kauf: 12, verkauf: 6 },
  krug:       { kauf: 3,  verkauf: 1 },
  beutel:     { kauf: 4,  verkauf: 2 },
  angel:      { kauf: 3,  verkauf: 1 },
  silberring: { kauf: 30, verkauf: 14 },
  wachs:      { kauf: 3,  verkauf: 1 },
};
const kauf = (...arten) => Object.fromEntries(arten.map((a) => [a, PREISE[a].kauf]));
const verkauf = (...arten) => Object.fromEntries(arten.map((a) => [a, PREISE[a].verkauf]));
// beim Hehler: alles, aber für ein Drittel bis die Hälfte des üblichen Erlöses
const hehler = (...arten) => Object.fromEntries(arten.map((a) => [a, Math.max(1, Math.floor(PREISE[a].verkauf * 0.6))]));

// Händler (Kennung der Person): frage (Antwort des Spielers, die den Handel öffnet), gruss, kauf (was der Händler
// anbietet), verkauf (was er annimmt), seite 'raeuber' (handelt nur mit Verrufenen)
export const HANDEL = {
  // (Mega-Auftrag N3: Mechthild hält Bienen und verkauft auch Wachs)
  alte: { frage: 'Habt Ihr etwas zu verkaufen?', gruss: 'Brot von heute, Äpfel aus dem Keller und Wachs von meinen Bienen. Fisch nehme ich auch.', kauf: kauf('brot', 'apfel', 'wachs'), verkauf: verkauf('fisch', 'bratfisch', 'apfel') },
  schmied: { frage: 'Ich möchte handeln.', gruss: 'Messer und Äxte mache ich selbst, das Seil ist vom letzten Markt. Holz nehme ich immer, Silber nach Gewicht.',
    kauf: kauf('seil', 'messer', 'axt'), verkauf: verkauf('holzscheit', 'messer', 'axt', 'silberring') },
  ruprecht: { frage: 'Habt Ihr etwas, das ich brauchen kann?', gruss: 'Woher es kommt, frage ich nicht. Viel zahle ich nicht.', seite: 'raeuber',
    kauf: { seil: 4, messer: 6 }, verkauf: hehler('messer', 'seil', 'axt', 'beutel', 'krug', 'silberring', 'angel', 'brot', 'fisch') },
  wolfhart: { frage: 'Was habt Ihr zu bieten?', gruss: 'Zeigt her. Für Gestohlenes gibt es hier keine Fragen.', seite: 'raeuber',
    kauf: { brot: 1, apfel: 1 }, verkauf: hehler('messer', 'seil', 'axt', 'beutel', 'krug', 'silberring', 'angel') },
};
